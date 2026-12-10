import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart2,
  Calendar,
  Link2,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { DISTRITOS_POLIGONOS_REF } from './dataTerritorio360';
import { Map360Canvas } from './Map360Canvas';
import {
  calcularDeltaValores,
  type Capas360State,
  type ExpedienteGeo,
} from './types360';

interface Props {
  expedientesBase: ExpedienteGeo[]; // Ya filtrados por filtros universales (sin filtro de año único)
  capas: Capas360State;
  onSelectExpediente: (exp: ExpedienteGeo) => void;
  onSelectGrupo: (exps: ExpedienteGeo[], titulo: string) => void;
}

const ANIOS_DISPONIBLES = Array.from({ length: 2026 - 2008 + 1 }, (_, i) => 2008 + i);

export const Mapa04Comparador: React.FC<Props> = ({
  expedientesBase,
  capas,
  onSelectExpediente,
  onSelectGrupo,
}) => {
  const currentYear = new Date().getFullYear();
  const [anioA, setAnioA] = useState<number>(2025);
  const [anioB, setAnioB] = useState<number>(currentYear);
  const [criterioFecha, setCriterioFecha] = useState<'registro' | 'hecho'>('registro');
  const [territorioA, setTerritorioA] = useState<string>('TODOS');
  const [territorioB, setTerritorioB] = useState<string>('TODOS');
  const [vista, setVista] = useState<'normal' | 'diferencia' | 'solo_cambios' | 'emergentes'>('normal');

  const [syncZoom, setSyncZoom] = useState(true);
  const [syncState, setSyncState] = useState<{ center: [number, number]; zoom: number; sourceId: string } | null>(null);

  const filtrarLado = (anio: number, terr: string) =>
    expedientesBase.filter((e) => {
      const y = criterioFecha === 'registro' ? e.anioRegistro : e.anioHecho;
      if (y !== anio) return false;
      if (terr !== 'TODOS' && e.distritoNorm !== terr && e.comunidadNorm !== terr) return false;
      return true;
    });

  const expsA = useMemo(() => filtrarLado(anioA, territorioA), [expedientesBase, anioA, territorioA, criterioFecha]);
  const expsB = useMemo(() => filtrarLado(anioB, territorioB), [expedientesBase, anioB, territorioB, criterioFecha]);

  const kpiReg = calcularDeltaValores(expsA.length, expsB.length);
  const casosUnicosA = expsA.filter((e) => (e.conteoCaso ?? 1) === 1).length;
  const casosUnicosB = expsB.filter((e) => (e.conteoCaso ?? 1) === 1).length;
  const critA = expsA.filter((e) => e.criticidad === 'N1').length;
  const critB = expsB.filter((e) => e.criticidad === 'N1').length;
  const propCritA = expsA.length > 0 ? (critA / expsA.length) * 100 : 0;
  const propCritB = expsB.length > 0 ? (critB / expsB.length) * 100 : 0;
  const deltaPropCritPp = propCritB - propCritA;

  const respA = expsA.filter((e) => e.tieneRespuesta).length;
  const respB = expsB.filter((e) => e.tieneRespuesta).length;
  const propRespA = expsA.length > 0 ? (respA / expsA.length) * 100 : 0;
  const propRespB = expsB.length > 0 ? (respB / expsB.length) * 100 : 0;

  // Mapa de deltas por distrito para colorear e identificar emergentes
  const deltaPorDistrito = useMemo(() => {
    const map = new Map<string, { a: number; b: number; delta: number }>();
    DISTRITOS_POLIGONOS_REF.forEach((d) => {
      const a = expsA.filter((e) => e.distritoNorm.toLowerCase() === d.nombre.toLowerCase()).length;
      const b = expsB.filter((e) => e.distritoNorm.toLowerCase() === d.nombre.toLowerCase()).length;
      map.set(d.nombre, { a, b, delta: b - a });
    });
    return map;
  }, [expsA, expsB]);

  // Ranking por comunidad/lugar
  const rankingComunidades = useMemo(() => {
    const nombres = new Set<string>();
    expsA.forEach((e) => nombres.add(e.comunidadNorm));
    expsB.forEach((e) => nombres.add(e.comunidadNorm));

    return Array.from(nombres)
      .map((nombre) => {
        const aList = expsA.filter((e) => e.comunidadNorm === nombre);
        const bList = expsB.filter((e) => e.comunidadNorm === nombre);
        const calc = calcularDeltaValores(aList.length, bList.length);
        return {
          nombre,
          a: aList.length,
          b: bList.length,
          delta: calc.delta,
          textoPct: calc.textoPct,
          emergente: aList.length === 0 && bList.length > 0,
          itemsCombinados: [...bList, ...aList],
        };
      })
      .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta) || y.b - x.b);
  }, [expsA, expsB]);

  const territoriosEmergentes = rankingComunidades.filter((r) => r.emergente);

  // Serie histórica 2008 - 2026
  const serieAnual = useMemo(() => {
    return ANIOS_DISPONIBLES.map((y) => {
      const count = expedientesBase.filter((e) =>
        (criterioFecha === 'registro' ? e.anioRegistro : e.anioHecho) === y
      ).length;
      return { anio: y, count };
    });
  }, [expedientesBase, criterioFecha]);

  const maxSerie = Math.max(1, ...serieAnual.map((s) => s.count));
  const maxAbsDelta = Math.max(1, ...rankingComunidades.map((r) => Math.abs(r.delta)));

  const ventanaDesigual =
    (anioA === currentYear && anioB !== currentYear) || (anioB === currentYear && anioA !== currentYear);

  return (
    <div className="space-y-4">
      {/* Barra de configuración A vs B */}
      <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs text-teal-100">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-teal-300">
                Año A (Referencia)
              </label>
              <select
                value={anioA}
                onChange={(e) => setAnioA(Number(e.target.value))}
                className="w-full rounded-lg border border-teal-700 bg-[#06181c] px-2.5 py-2 text-xs font-semibold text-white"
              >
                {ANIOS_DISPONIBLES.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const tmpY = anioA;
                  const tmpT = territorioA;
                  setAnioA(anioB);
                  setAnioB(tmpY);
                  setTerritorioA(territorioB);
                  setTerritorioB(tmpT);
                }}
                title="Intercambiar A ↔ B"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 font-bold text-amber-300 hover:bg-amber-500/25"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                A↔B
              </button>
              <div className="flex-1">
                <label className="mb-1 block text-[10px] font-bold uppercase text-amber-300">
                  Año B (Comparación)
                </label>
                <select
                  value={anioB}
                  onChange={(e) => setAnioB(Number(e.target.value))}
                  className="w-full rounded-lg border border-teal-700 bg-[#06181c] px-2.5 py-2 text-xs font-semibold text-white"
                >
                  {ANIOS_DISPONIBLES.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-teal-300">Territorio A</label>
              <select
                value={territorioA}
                onChange={(e) => setTerritorioA(e.target.value)}
                className="w-full rounded-lg border border-teal-700 bg-[#06181c] px-2.5 py-2 text-xs text-white"
              >
                <option value="TODOS">Todos los territorios</option>
                {DISTRITOS_POLIGONOS_REF.map((d) => (
                  <option key={d.ubigeo} value={d.nombre}>
                    Distrito {d.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-amber-300">Territorio B</label>
              <select
                value={territorioB}
                onChange={(e) => setTerritorioB(e.target.value)}
                className="w-full rounded-lg border border-teal-700 bg-[#06181c] px-2.5 py-2 text-xs text-white"
              >
                <option value="TODOS">Todos los territorios</option>
                {DISTRITOS_POLIGONOS_REF.map((d) => (
                  <option key={d.ubigeo} value={d.nombre}>
                    Distrito {d.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[10px] font-bold uppercase text-teal-300">Fecha base</label>
              <select
                value={criterioFecha}
                onChange={(e) => setCriterioFecha(e.target.value as 'registro' | 'hecho')}
                className="w-full rounded-lg border border-teal-700 bg-[#06181c] px-2.5 py-2 text-xs text-white"
              >
                <option value="registro">Fecha de recepción</option>
                <option value="hecho">Fecha del hecho</option>
              </select>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-teal-700 bg-[#06181c] px-3 py-2 font-semibold text-teal-200">
            <Link2 className="h-3.5 w-3.5 text-amber-400" />
            <input
              type="checkbox"
              checked={syncZoom}
              onChange={(e) => setSyncZoom(e.target.checked)}
            />
            Sincronizar zoom A/B
          </label>
        </div>

        {/* Presets rápidos de series históricas 2008–2026 */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-teal-800/40 pt-2.5 text-[11px]">
          <span className="font-bold text-teal-300">Comparativas rápidas:</span>
          {[
            { label: '2008 vs 2025', a: 2008, b: 2025 },
            { label: '2016 (pico) vs 2025', a: 2016, b: 2025 },
            { label: '2017 (pico) vs 2026', a: 2017, b: 2026 },
            { label: '2020 vs 2024', a: 2020, b: 2024 },
            { label: '2025 vs 2026', a: 2025, b: 2026 },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setAnioA(preset.a);
                setAnioB(preset.b);
              }}
              className={`rounded-full border px-2.5 py-0.5 font-semibold transition ${
                anioA === preset.a && anioB === preset.b
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-teal-800 bg-[#06181c] text-teal-200 hover:bg-teal-900/50'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {ventanaDesigual && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Advertencia de comparabilidad temporal (RF07-05.02): estás comparando un año en curso/parcial ({currentYear}) frente a un año cerrado completo. Interpreta los deltas considerando la fecha de corte actual.
            </span>
          </div>
        )}
      </div>

      {/* Tarjetas KPI Delta (B − A) */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-teal-800/60 bg-[#0a262c] p-4 text-white">
          <p className="text-[11px] font-semibold text-teal-300">Variación de registros (B − A)</p>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-amber-300">
              {kpiReg.delta > 0 ? `+${kpiReg.delta}` : kpiReg.delta}
            </span>
            <span className="rounded bg-teal-900/70 px-2 py-0.5 text-xs font-bold text-teal-200">
              {kpiReg.textoPct}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-teal-300/80">
            A ({anioA}): {expsA.length} ({casosUnicosA} caso/s base) → B ({anioB}): {expsB.length} ({casosUnicosB} caso/s base)
          </p>
        </div>

        <div className="rounded-2xl border border-teal-800/60 bg-[#0a262c] p-4 text-white">
          <p className="text-[11px] font-semibold text-teal-300">Proporción Alta Criticidad (N1)</p>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-rose-400">
              {deltaPropCritPp >= 0 ? `+${deltaPropCritPp.toFixed(1)}` : deltaPropCritPp.toFixed(1)} p.p.
            </span>
            <span className="text-xs text-teal-200">
              {critA} → {critB} casos
            </span>
          </div>
          <p className="mt-1 text-[11px] text-teal-300/80">
            {propCritA.toFixed(1)}% (A) → {propCritB.toFixed(1)}% (B)
          </p>
        </div>

        <div className="rounded-2xl border border-teal-800/60 bg-[#0a262c] p-4 text-white">
          <p className="text-[11px] font-semibold text-teal-300">Cobertura con Respuesta</p>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-emerald-400">
              {(propRespB - propRespA) >= 0 ? `+${(propRespB - propRespA).toFixed(1)}` : (propRespB - propRespA).toFixed(1)} p.p.
            </span>
            <span className="text-xs text-teal-200">
              {respA} → {respB} resp.
            </span>
          </div>
          <p className="mt-1 text-[11px] text-teal-300/80">
            {propRespA.toFixed(1)}% (A) → {propRespB.toFixed(1)}% (B)
          </p>
        </div>

        <div className="rounded-2xl border border-teal-800/60 bg-[#0a262c] p-4 text-white">
          <p className="text-[11px] font-semibold text-teal-300">Territorios emergentes (A=0, B&gt;0)</p>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-violet-300">{territoriosEmergentes.length}</span>
            <Sparkles className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-1 text-[11px] text-teal-300/80">
            Con registros en B y cero observado en A
          </p>
        </div>
      </div>

      {/* Selector de vista comparativa */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-teal-800/60 bg-[#09242a] p-2.5 text-xs">
        <span className="px-2 font-bold text-teal-300">Vista comparativa:</span>
        {[
          { id: 'normal', label: 'Lado a lado (A y B)' },
          { id: 'diferencia', label: 'Diferencia (B − A)' },
          { id: 'solo_cambios', label: 'Solo cambios' },
          { id: 'emergentes', label: 'Zonas emergentes' },
        ].map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setVista(v.id as typeof vista)}
            className={`rounded-lg px-3 py-1.5 font-semibold transition ${
              vista === v.id
                ? 'bg-amber-500 text-slate-950'
                : 'border border-teal-800 bg-[#06181c] text-teal-200 hover:bg-teal-900/50'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Mapas A y B sincronizables */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Map360Canvas
          modo="mapa04"
          mapId="mapa-a"
          titulo={`A · ${anioA}${territorioA !== 'TODOS' ? ` (${territorioA})` : ''}`}
          subtitulo={`${expsA.length} registro(s)`}
          expedientes={expsA}
          capas={capas}
          heightClass="h-[370px]"
          onSelectExpediente={onSelectExpediente}
          onSelectGrupo={onSelectGrupo}
          syncState={syncZoom ? syncState : null}
          onMapMove={(c, z, src) => syncZoom && setSyncState({ center: c, zoom: z, sourceId: src })}
          deltaComparacion={deltaPorDistrito}
          vistaDelta={vista}
        />

        <Map360Canvas
          modo="mapa04"
          mapId="mapa-b"
          titulo={`B · ${anioB}${territorioB !== 'TODOS' ? ` (${territorioB})` : ''}`}
          subtitulo={`${expsB.length} registro(s)`}
          expedientes={expsB}
          capas={capas}
          heightClass="h-[370px]"
          onSelectExpediente={onSelectExpediente}
          onSelectGrupo={onSelectGrupo}
          syncState={syncZoom ? syncState : null}
          onMapMove={(c, z, src) => syncZoom && setSyncState({ center: c, zoom: z, sourceId: src })}
          deltaComparacion={deltaPorDistrito}
          vistaDelta={vista}
        />
      </div>

      {/* Analítica inferior: Resumen, Ranking de cambios, Gráfico Delta y Serie Histórica */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Resumen calculado + Ranking */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs text-teal-100">
            <p className="font-bold text-amber-300">Resumen calculado de diferencias ({anioA} vs {anioB})</p>
            <p className="mt-1.5 leading-relaxed">
              Se compararon <strong>{expsA.length}</strong> registro(s) en <strong>{anioA}</strong> frente a{' '}
              <strong>{expsB.length}</strong> en <strong>{anioB}</strong> (Δ ={' '}
              <strong>{kpiReg.delta >= 0 ? `+${kpiReg.delta}` : kpiReg.delta}</strong>, variación:{' '}
              <strong>{kpiReg.textoPct}</strong>).{' '}
              {territoriosEmergentes.length > 0
                ? `Se identificaron ${territoriosEmergentes.length} localidad(es) con registros nuevos en ${anioB} sin registros observados en ${anioA}: ${territoriosEmergentes
                    .slice(0, 3)
                    .map((t) => t.nombre)
                    .join(', ')}.`
                : 'No hay localidades emergentes nuevas en esta comparación.'}
            </p>
          </div>

          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs text-teal-100">
            <h4 className="mb-3 font-bold text-white">Ranking de cambios por comunidad / sector</h4>
            {rankingComunidades.length === 0 ? (
              <p className="text-teal-300/70">Sin registros en ambos periodos seleccionados.</p>
            ) : (
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-teal-800 text-teal-300">
                    <tr>
                      <th className="py-1.5">Comunidad / Lugar</th>
                      <th className="py-1.5 text-right">A</th>
                      <th className="py-1.5 text-right">B</th>
                      <th className="py-1.5 text-right">Δ (B−A)</th>
                      <th className="py-1.5 text-right">Var %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-teal-900/60">
                    {rankingComunidades.map((r) => (
                      <tr
                        key={r.nombre}
                        onClick={() => onSelectGrupo(r.itemsCombinados, `${r.nombre} (${anioA} y ${anioB})`)}
                        className="cursor-pointer hover:bg-teal-900/40"
                      >
                        <td className="py-2 font-semibold text-white">
                          {r.nombre}
                          {r.emergente && (
                            <span className="ml-1.5 rounded bg-violet-500/30 px-1.5 py-0.5 text-[9px] text-violet-200">
                              Nuevo
                            </span>
                          )}
                        </td>
                        <td className="py-2 text-right">{r.a}</td>
                        <td className="py-2 text-right">{r.b}</td>
                        <td
                          className={`py-2 text-right font-bold ${
                            r.delta > 0 ? 'text-rose-400' : r.delta < 0 ? 'text-emerald-400' : 'text-slate-300'
                          }`}
                        >
                          {r.delta > 0 ? `+${r.delta}` : r.delta}
                        </td>
                        <td className="py-2 text-right text-teal-300">{r.textoPct}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Gráfico Delta divergente + Serie histórica 2008-2026 */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs text-teal-100">
            <div className="mb-3 flex items-center gap-2">
              <BarChart2 className="h-4 w-4 text-amber-400" />
              <h4 className="font-bold text-white">Gráfico Delta Divergente (B − A)</h4>
            </div>
            {rankingComunidades.length === 0 ? (
              <p className="text-teal-300/70">Sin diferencias que graficar.</p>
            ) : (
              <div className="space-y-2">
                {rankingComunidades.slice(0, 6).map((r) => {
                  const pctWidth = Math.min(100, (Math.abs(r.delta) / maxAbsDelta) * 100);
                  return (
                    <button
                      key={r.nombre}
                      type="button"
                      onClick={() => onSelectGrupo(r.itemsCombinados, `${r.nombre}: ${r.a} en A, ${r.b} en B`)}
                      className="flex w-full items-center gap-2 text-left hover:opacity-90"
                    >
                      <span className="w-32 truncate text-[11px] font-medium text-teal-100">{r.nombre}</span>
                      <div className="flex-1 rounded bg-[#06181c] p-1">
                        <div
                          className={`h-3 rounded ${
                            r.delta > 0 ? 'bg-rose-500' : r.delta < 0 ? 'bg-emerald-500' : 'bg-slate-500'
                          }`}
                          style={{ width: `${Math.max(4, pctWidth)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-[11px] font-bold text-amber-300">
                        {r.delta > 0 ? `+${r.delta}` : r.delta}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs text-teal-100">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-teal-400" />
                <h4 className="font-bold text-white">Serie histórica de registros (2008–2026)</h4>
              </div>
              <span className="inline-flex items-center gap-1 text-[10px] text-teal-300">
                <Calendar className="h-3 w-3" /> Clic en año para inspeccionar
              </span>
            </div>
            <div className="flex h-32 items-end gap-1 pt-2">
              {serieAnual.map((s) => {
                const hPct = s.count > 0 ? Math.max(10, (s.count / maxSerie) * 100) : 4;
                const isA = s.anio === anioA;
                const isB = s.anio === anioB;
                return (
                  <button
                    key={s.anio}
                    type="button"
                    onClick={() => {
                      const expsYear = expedientesBase.filter((e) =>
                        (criterioFecha === 'registro' ? e.anioRegistro : e.anioHecho) === s.anio
                      );
                      onSelectGrupo(expsYear, `Año ${s.anio} (${expsYear.length} expedientes)`);
                    }}
                    title={`${s.anio}: ${s.count} expediente(s)`}
                    className="group flex flex-1 flex-col items-center justify-end h-full"
                  >
                    <span className="mb-1 text-[9px] font-bold text-teal-200">
                      {s.count > 0 ? s.count : ''}
                    </span>
                    <div
                      className={`w-full rounded-t transition ${
                        isB
                          ? 'bg-amber-400'
                          : isA
                            ? 'bg-cyan-400'
                            : s.count > 0
                              ? 'bg-teal-500/80 group-hover:bg-teal-400'
                              : 'bg-teal-950'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                    <span className="mt-1 text-[8px] text-teal-300/80">
                      {String(s.anio).slice(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
