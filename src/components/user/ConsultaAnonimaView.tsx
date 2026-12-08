import React, { useState } from 'react';
import { Lock, Search, ShieldCheck, ArrowLeft } from 'lucide-react';
import { getGrupoMeta } from '../../data/catalogs';
import { useAppStore } from '../../store/useAppStore';
import type { Expediente } from '../../types/domain';
import { formatearFechaHora } from '../../utils/deadlines';
import { CriticidadBadge, EstadoBadge, FlujogramaResumen } from '../common/StatusBadges';

interface Props {
  onBack?: () => void;
}

export const ConsultaAnonimaView: React.FC<Props> = ({ onBack }) => {
  const { consultarAnonimo, registrarConformidad, solicitarApelacion } = useAppStore();
  const [codigo, setCodigo] = useState('CC-2026-A9D2Z8');
  const [credencial, setCredencial] = useState('KEY-4920-X7P');
  const [resultado, setResultado] = useState<Expediente | null>(null);
  const [buscado, setBuscado] = useState(false);
  const [apelacionTexto, setApelacionTexto] = useState('');
  const [mostrarApelacion, setMostrarApelacion] = useState(false);

  const handleBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = await consultarAnonimo(codigo, credencial);
    setResultado(found);
    setBuscado(true);
  };

  // Refrescar datos si se actualiza el expediente en el store
  const { expedientes } = useAppStore();
  const expedienteVivo = resultado
    ? expedientes.find((item) => item.id === resultado.id) ?? resultado
    : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Seguimiento Seguro de Caso Anónimo</h2>
              <p className="text-xs text-slate-500">
                Ingrese su código de expediente y credencial privada. No se expone información personal ni interna.
              </p>
            </div>
          </div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </button>
          )}
        </div>

        <form onSubmit={handleBuscar} className="mt-5 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Código de Expediente</label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="CC-2026-XXXXXX"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Credencial Privada</label>
            <input
              type="text"
              value={credencial}
              onChange={(e) => setCredencial(e.target.value)}
              placeholder="KEY-XXXX-XXX"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Search className="h-4 w-4" />
              Consultar Expediente
            </button>
          </div>
        </form>

        <p className="mt-3 text-[11px] text-slate-400">
          Ejemplo precargado para prueba rápida: <code className="text-slate-600">CC-2026-A9D2Z8</code> /{' '}
          <code className="text-slate-600">KEY-4920-X7P</code>
        </p>
      </div>

      {buscado && !expedienteVivo && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          No se encontró ningún expediente anónimo que coincida con el código y la credencial ingresados.
        </div>
      )}

      {expedienteVivo && (
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-bold text-slate-900">
                  {expedienteVivo.codigoExpediente}
                </span>
                <EstadoBadge estado={expedienteVivo.estado} />
                {expedienteVivo.criticidad && <CriticidadBadge criticidad={expedienteVivo.criticidad} />}
              </div>
              <h3 className="mt-2 text-lg font-bold text-slate-900">{expedienteVivo.asunto}</h3>
              <p className="mt-1 text-xs text-slate-500">
                Grupo: {getGrupoMeta(expedienteVivo.grupoCodigo).nombre} · Tipo: {expedienteVivo.tipoCaso} ·
                Presentado el {formatearFechaHora(expedienteVivo.fechaRegistro)}
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              Consulta anónima protegida
            </div>
          </div>

          <FlujogramaResumen
            etapaActual={expedienteVivo.etapaActual}
            estado={expedienteVivo.estado}
          />

          {/* Respuestas públicas para el reclamante */}
          <div>
            <h4 className="text-sm font-bold text-slate-900">Respuestas y Comunicaciones Disponibles</h4>
            {expedienteVivo.respuestas.length === 0 ? (
              <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                Su expediente se encuentra en revisión inicial. Las respuestas oficiales aparecerán aquí.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {expedienteVivo.respuestas.map((r) => (
                  <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{r.asunto}</span>
                      <span className="text-[11px] text-slate-500">{formatearFechaHora(r.fechaEmision)}</span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">{r.contenido}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Conformidad / Apelación */}
          {expedienteVivo.estado === 'PENDIENTE_CONFORMIDAD' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-950">Evaluación de conformidad</p>
              <p className="mt-1 text-xs text-amber-900">
                Indique si está conforme con la respuesta emitida o si desea presentar una solicitud de apelación.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => registrarConformidad(expedienteVivo.id, true)}
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Estoy conforme (Cerrar caso)
                </button>
                <button
                  type="button"
                  onClick={() => setMostrarApelacion(true)}
                  className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  No estoy conforme (Apelar)
                </button>
              </div>
              {mostrarApelacion && (
                <div className="mt-3 space-y-2">
                  <textarea
                    rows={3}
                    value={apelacionTexto}
                    onChange={(e) => setApelacionTexto(e.target.value)}
                    placeholder="Indique los fundamentos de su apelación..."
                    className="w-full rounded-lg border border-amber-300 bg-white p-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!apelacionTexto.trim()) return;
                      solicitarApelacion(expedienteVivo.id, apelacionTexto.trim(), []);
                      setMostrarApelacion(false);
                      setApelacionTexto('');
                    }}
                    className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Enviar solicitud de apelación
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
