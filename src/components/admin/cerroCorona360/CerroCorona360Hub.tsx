import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Flame,
  GitCompare,
  Globe2,
  Layers,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelRightClose,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { GRUPOS_INTERES, TIPOS_CASO, getEstadoMeta, getGrupoMeta } from '../../../data/catalogs';
import { REGIONES_PERU } from '../../../data/territorioPeru';
import { useAppStore } from '../../../store/useAppStore';
import { formatearFecha } from '../../../utils/deadlines';
import { CriticidadBadge, EstadoBadge } from '../../common/StatusBadges';
import {
  CATALOGO_INDICADORES_SOCIO,
  DISTRITOS_POLIGONOS_REF,
  MUESTRA_REFERENCIAL_ILUSTRATIVA,
  parseCsvSocioeconomico,
} from './dataTerritorio360';
import { Map360Canvas, type HeatParams } from './Map360Canvas';
import { Mapa04Comparador } from './Mapa04Comparador';
import {
  HISTORICO_CERRO_CORONA_2008_2026,
  parseCsvHistoricoCerroCorona,
} from './datosHistoricos2008_2026';
import {
  INITIAL_CAPAS_360,
  INITIAL_FILTROS_360,
  enriquecerExpedienteGeo,
  filtrarExpedientes360,
  haversineKm,
  type Capas360State,
  type ExpedienteGeo,
  type Filtro360State,
  type Mapa360Tab,
  type SavedQuery360,
  type SocioObservacion,
} from './types360';
import { CERRO_CORONA_CENTER } from '../../../data/territorioPeru';

interface Props {
  onAbrirExpedienteEnGestion: (expedienteId: string) => void;
}

const SAVED_KEY = 'cc360_saved_queries_v1';

function loadSavedQueries(): SavedQuery360[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (raw) return JSON.parse(raw) as SavedQuery360[];
  } catch {
    // ignore
  }
  return [];
}

export const CerroCorona360Hub: React.FC<Props> = ({ onAbrirExpedienteEnGestion }) => {
  const { expedientes, notificaciones } = useAppStore();

  const [mapaActivo, setMapaActivo] = useState<Mapa360Tab>('mapa01');
  const [filtros, setFiltros] = useState<Filtro360State>(INITIAL_FILTROS_360);
  const [capas, setCapas] = useState<Capas360State>(INITIAL_CAPAS_360);
  const [masFiltrosOpen, setMasFiltrosOpen] = useState(false);

  // Paneles colapsables y presentación
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [modoPresentacion, setModoPresentacion] = useState(false);

  // Parámetros de Calor (Mapa 02)
  const [heatDraft, setHeatDraft] = useState<HeatParams>({
    metodo: 'kde',
    peso: 'criticidad',
    radioKm: 3,
    intensidad: 0.85,
    opacidad: 0.8,
  });
  const [heatApplied, setHeatApplied] = useState<HeatParams>(heatDraft);

  // Observatorio Socioeconómico (Mapa 03)
  const [indicadorSel, setIndicadorSel] = useState<string>('AGUA_RED');
  const [observacionesSocio, setObservacionesSocio] = useState<SocioObservacion[]>([]);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  // Selección activa en panel derecho
  const [selectedExp, setSelectedExp] = useState<ExpedienteGeo | null>(null);
  const [selectedDistrito, setSelectedDistrito] = useState<string>('Hualgayoc');
  const [clusterList, setClusterList] = useState<{ titulo: string; items: ExpedienteGeo[] } | null>(null);
  const [visiblesEncuadre, setVisiblesEncuadre] = useState<ExpedienteGeo[]>([]);
  const [rightTab, setRightTab] = useState<'ficha' | 'listado' | 'nomapeables'>('ficha');

  // Consultas guardadas y alertas
  const [savedQueries, setSavedQueries] = useState<SavedQuery360[]>(loadSavedQueries);
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [showAlertsDrawer, setShowAlertsDrawer] = useState(false);
  const [queryName, setQueryName] = useState('');

  // Base histórica 2008–2026 (190 registros del archivo Excel institucional + CSV extra)
  const [incluirHistorico, setIncluirHistorico] = useState(true);
  const [historicosExtra, setHistoricosExtra] = useState<ExpedienteGeo[]>([]);
  const [histImportMsg, setHistImportMsg] = useState<string | null>(null);

  // Enriquecer expedientes desde la única fuente central + base histórica 2008–2026 (deduplicando por código)
  const expedientesGeo = useMemo(() => {
    const centrales = expedientes.map(enriquecerExpedienteGeo);
    if (!incluirHistorico) return centrales;
    const seenCodes = new Set(centrales.map((e) => e.codigoExpediente.toUpperCase()));
    const combined: ExpedienteGeo[] = [...centrales];
    [...historicosExtra, ...HISTORICO_CERRO_CORONA_2008_2026].forEach((h) => {
      const code = h.codigoExpediente.toUpperCase();
      if (!seenCodes.has(code)) {
        seenCodes.add(code);
        combined.push(h);
      }
    });
    return combined;
  }, [expedientes, incluirHistorico, historicosExtra]);

  // Para Mapa 04, omitimos el filtro de año único para permitir comparar A vs B
  const expedientesSinFiltroAnio = useMemo(
    () => filtrarExpedientes360(expedientesGeo, { ...filtros, anio: 'TODOS' }),
    [expedientesGeo, filtros]
  );

  const expedientesFiltrados = useMemo(
    () => filtrarExpedientes360(expedientesGeo, filtros),
    [expedientesGeo, filtros]
  );

  const mapeables = useMemo(
    () => expedientesFiltrados.filter((e) => e.precisionGeo !== 'no_mapeable'),
    [expedientesFiltrados]
  );
  const noMapeables = useMemo(
    () => expedientesFiltrados.filter((e) => e.precisionGeo === 'no_mapeable'),
    [expedientesFiltrados]
  );

  const kpis = useMemo(() => {
    const total = expedientesFiltrados.length;
    const qr = expedientesFiltrados.filter((e) => e.tipoCaso === 'QUEJA' || e.tipoCaso === 'RECLAMO').length;
    const alta = expedientesFiltrados.filter((e) => e.criticidad === 'N1').length;
    const conResp = expedientesFiltrados.filter((e) => e.tieneRespuesta).length;
    const conComp = expedientesFiltrados.filter((e) => e.tieneCompromiso).length;
    const vencidos = expedientesFiltrados.filter((e) => e.esVencido).length;
    return { total, qr, alta, conResp, conComp, vencidos };
  }, [expedientesFiltrados]);

  const aniosDisponibles = useMemo(() => {
    const set = new Set<number>();
    expedientesGeo.forEach((e) => {
      set.add(e.anioRegistro);
      set.add(e.anioHecho);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [expedientesGeo]);

  // Georradar anillos exclusivos desde Mina Cerro Corona
  const anillosGeorradar = useMemo(() => {
    const r1 = mapeables.filter((e) => haversineKm(CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng, e.lat!, e.lng!) <= 1);
    const r3 = mapeables.filter((e) => {
      const d = haversineKm(CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng, e.lat!, e.lng!);
      return d > 1 && d <= 3;
    });
    const r5 = mapeables.filter((e) => {
      const d = haversineKm(CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng, e.lat!, e.lng!);
      return d > 3 && d <= 5;
    });
    const r10 = mapeables.filter((e) => {
      const d = haversineKm(CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng, e.lat!, e.lng!);
      return d > 5 && d <= 10;
    });
    return [
      { label: '0 – 1 km', items: r1 },
      { label: '1 – 3 km', items: r3 },
      { label: '3 – 5 km', items: r5 },
      { label: '5 – 10 km', items: r10 },
    ];
  }, [mapeables]);

  // Indicador socioeconómico seleccionado (Mapa 03)
  const indicadorMeta = CATALOGO_INDICADORES_SOCIO.find((i) => i.codigo === indicadorSel) ?? CATALOGO_INDICADORES_SOCIO[0];
  const obsDistritoActual = useMemo(() => {
    return observacionesSocio.find(
      (o) =>
        o.indicadorCodigo === indicadorSel &&
        o.territorioNombre.toLowerCase() === selectedDistrito.toLowerCase()
    );
  }, [observacionesSocio, indicadorSel, selectedDistrito]);

  const expedientesDistritoActual = useMemo(
    () =>
      expedientesFiltrados.filter(
        (e) => e.distritoNorm.toLowerCase() === selectedDistrito.toLowerCase()
      ),
    [expedientesFiltrados, selectedDistrito]
  );

  // Guardar / Restaurar consulta
  const persistQueries = (next: SavedQuery360[]) => {
    setSavedQueries(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleGuardarConsulta = () => {
    if (!queryName.trim()) return;
    const item: SavedQuery360 = {
      id: `q-${Date.now()}`,
      nombre: queryName.trim(),
      mapa: mapaActivo,
      filtros,
      favorito: true,
      fechaGuardado: new Date().toISOString(),
    };
    persistQueries([item, ...savedQueries]);
    setQueryName('');
  };

  // Exportaciones reales
  const exportarGeoJSON = () => {
    const fc = {
      type: 'FeatureCollection',
      metadata: {
        sistema: 'Cerro Corona 360°',
        fecha_corte: new Date().toISOString(),
        total_filtrado: expedientesFiltrados.length,
        mapeables_exportados: mapeables.length,
        excluidos_sin_geometria: noMapeables.length,
      },
      features: mapeables.map((e) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [e.lng!, e.lat!] },
        properties: {
          codigo_expediente: e.codigoExpediente,
          tipo_caso: e.tipoCaso,
          grupo_interes: getGrupoMeta(e.grupoCodigo).nombre,
          criticidad: e.criticidad ?? 'Sin asignar',
          estado: getEstadoMeta(e.estado).nombre,
          comunidad: e.comunidadNorm,
          distrito: e.distritoNorm,
          precision_geo: e.precisionGeo,
          asunto: e.asunto,
          fecha_registro: e.fechaRegistro,
        },
      })),
    };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cerro_corona_360_${new Date().toISOString().slice(0, 10)}.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportarKML = () => {
    const placemarks = mapeables
      .map(
        (e) => `<Placemark>
  <name>${e.codigoExpediente} (${e.tipoCaso})</name>
  <description><![CDATA[${e.asunto} | Estado: ${getEstadoMeta(e.estado).nombre} | Precisión: ${e.precisionGeo}]]></description>
  <Point><coordinates>${e.lng},${e.lat},0</coordinates></Point>
</Placemark>`
      )
      .join('\n');
    const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<Document>
  <name>Cerro Corona 360° - Exportación (${mapeables.length} mapeables, ${noMapeables.length} sin geometría)</name>
  ${placemarks}
</Document>
</kml>`;
    const blob = new Blob([kml], { type: 'application/vnd.google-earth.kml+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cerro_corona_360_${new Date().toISOString().slice(0, 10)}.kml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportarCsv360 = () => {
    const headers = [
      'Codigo_Expediente',
      'Tipo',
      'Grupo',
      'Asunto',
      'Region',
      'Provincia',
      'Distrito',
      'Comunidad_Lugar',
      'Criticidad',
      'Estado',
      'Latitud',
      'Longitud',
      'Precision_Geo',
    ];
    const rows = expedientesFiltrados.map((e) => [
      e.codigoExpediente,
      e.tipoCaso,
      getGrupoMeta(e.grupoCodigo).nombre,
      `"${e.asunto.replace(/"/g, '""')}"`,
      e.regionNorm,
      e.provinciaNorm,
      e.distritoNorm,
      `"${e.comunidadNorm.replace(/"/g, '""')}"`,
      e.criticidad ?? 'Sin asignar',
      getEstadoMeta(e.estado).nombre,
      e.lat ?? 'N/D',
      e.lng ?? 'N/D',
      e.precisionGeo,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cerro_corona_360_consulta_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const descargarPlantillaCsv = () => {
    const plantilla = [
      'indicador_codigo,territorio,anio,valor,fuente,numerador,denominador',
      'AGUA_RED,Hualgayoc,2017,72.6,INEI Censo 2017,3010,4146',
      'AGUA_RED,Bambamarca,2017,78.4,INEI Censo 2017,14120,18010',
      'IDH,Hualgayoc,2019,0.412,PNUD Peru,,',
    ].join('\n');
    const blob = new Blob([plantilla], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_observatorio_socioeconomico.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeFiltersCount = [
    filtros.region !== 'TODOS',
    filtros.provincia !== 'TODOS',
    filtros.distrito !== 'TODOS',
    filtros.tipoCaso !== 'TODOS',
    filtros.criticidad !== 'TODOS',
    filtros.estado !== 'TODOS',
    filtros.grupo !== 'TODOS',
    filtros.anio !== 'TODOS',
    filtros.soloConRespuesta,
    filtros.soloConCompromiso,
    filtros.soloVencidos,
    filtros.soloMapeables,
  ].filter(Boolean).length;

  const alertasCount = kpis.vencidos + notificaciones.filter((n) => !n.leida).length;

  const MAP_TABS: Array<{ id: Mapa360Tab; short: string; titulo: string; icon: React.ReactNode }> = [
    {
      id: 'mapa01',
      short: 'Mapa 01',
      titulo: 'Maestro territorial',
      icon: <MapIcon className="h-4 w-4" />,
    },
    {
      id: 'mapa02',
      short: 'Mapa 02',
      titulo: 'Calor social y concentración',
      icon: <Flame className="h-4 w-4" />,
    },
    {
      id: 'mapa03',
      short: 'Mapa 03',
      titulo: 'Observatorio socioeconómico y brechas',
      icon: <BarChart3 className="h-4 w-4" />,
    },
    {
      id: 'mapa04',
      short: 'Mapa 04',
      titulo: 'Comparador integral histórico',
      icon: <GitCompare className="h-4 w-4" />,
    },
  ];

  return (
    <div
      className={`space-y-4 rounded-3xl border border-teal-900/60 bg-[#05181c] p-4 text-slate-100 shadow-xl sm:p-5 ${
        modoPresentacion ? 'fixed inset-2 z-50 overflow-y-auto' : ''
      }`}
    >
      {/* Cabecera Cerro Corona 360° */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-800/50 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-400/40 bg-[#0a2c33] shadow-inner">
            <Globe2 className="h-6 w-6 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                CERRO CORONA <span className="text-amber-400">360°</span>
              </h1>
              <span className="rounded-full border border-teal-500/40 bg-teal-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-200">
                Inteligencia territorial integral
              </span>
            </div>
            <p className="text-[11px] text-teal-300/80">
              Fuente única central · {expedientes.length} expediente(s) en sistema · Última consulta en vivo
            </p>
          </div>
        </div>

        {/* Buscador universal + controles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64 sm:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-teal-400" />
            <input
              type="text"
              value={filtros.busqueda}
              onChange={(e) => setFiltros((p) => ({ ...p, busqueda: e.target.value }))}
              placeholder="Buscar expediente, comunidad, WGS84..."
              className="w-full rounded-xl border border-teal-700/80 bg-[#082228] py-2 pl-8 pr-3 text-xs text-white placeholder:text-teal-400/70 focus:border-amber-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowSavedDrawer((v) => !v)}
            title="Consultas guardadas y favoritos"
            className="inline-flex items-center gap-1 rounded-xl border border-teal-700/80 bg-[#082228] px-2.5 py-2 text-xs font-semibold text-amber-300 hover:bg-teal-900/60"
          >
            <Star className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{savedQueries.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAlertsDrawer((v) => !v)}
            title="Alertas de vencimiento y eventos"
            className="relative inline-flex items-center gap-1 rounded-xl border border-teal-700/80 bg-[#082228] px-2.5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-900/60"
          >
            <Bell className="h-3.5 w-3.5" />
            {alertasCount > 0 && (
              <span className="rounded-full bg-rose-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
                {alertasCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-1 rounded-xl border border-teal-700/80 bg-[#082228] p-1 text-[11px]">
            <button type="button" onClick={exportarCsv360} className="rounded-lg px-2 py-1 font-semibold text-teal-100 hover:bg-teal-900">
              CSV
            </button>
            <button type="button" onClick={exportarGeoJSON} className="rounded-lg px-2 py-1 font-semibold text-teal-100 hover:bg-teal-900">
              GeoJSON
            </button>
            <button type="button" onClick={exportarKML} className="rounded-lg px-2 py-1 font-semibold text-amber-300 hover:bg-teal-900">
              KML
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModoPresentacion((m) => !m)}
            title="Modo presentación gerencial"
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
          >
            {modoPresentacion ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">{modoPresentacion ? 'Salir' : 'Presentación'}</span>
          </button>
        </div>
      </div>

      {/* Selector de los 4 Mapas dentro del mismo apartado */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {MAP_TABS.map((tab) => {
          const active = mapaActivo === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMapaActivo(tab.id)}
              className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                active
                  ? 'border-amber-400 bg-gradient-to-r from-[#0d343d] to-[#0a272e] text-white shadow-md ring-1 ring-amber-400/50'
                  : 'border-teal-800/60 bg-[#082126] text-teal-200 hover:border-teal-600 hover:bg-[#0b2a30]'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  active ? 'bg-amber-500 text-slate-950' : 'bg-teal-900/70 text-teal-300'
                }`}
              >
                {tab.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  {tab.short}
                </p>
                <p className="truncate text-xs font-bold text-white">{tab.titulo}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Drawers rápidos: Consultas guardadas / Alertas */}
      {showSavedDrawer && (
        <div className="rounded-2xl border border-amber-500/40 bg-[#09242a] p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
              <Bookmark className="h-4 w-4" />
              Consultas guardadas (conserva mapa y filtros actuales)
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={queryName}
                onChange={(e) => setQueryName(e.target.value)}
                placeholder="Nombre de consulta..."
                className="rounded-lg border border-teal-700 bg-[#06181c] px-2.5 py-1 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleGuardarConsulta}
                className="rounded-lg bg-amber-500 px-3 py-1 font-bold text-slate-950 hover:bg-amber-400"
              >
                Guardar actual
              </button>
            </div>
          </div>
          {savedQueries.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {savedQueries.map((q) => (
                <div
                  key={q.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-teal-700 bg-[#06181c] px-3 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMapaActivo(q.mapa);
                      setFiltros(q.filtros);
                      setShowSavedDrawer(false);
                    }}
                    className="font-semibold text-teal-100 hover:text-amber-300"
                  >
                    ★ {q.nombre} ({q.mapa.toUpperCase()})
                  </button>
                  <button
                    type="button"
                    onClick={() => persistQueries(savedQueries.filter((x) => x.id !== q.id))}
                    className="text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showAlertsDrawer && (
        <div className="rounded-2xl border border-rose-500/40 bg-[#09242a] p-4 text-xs">
          <p className="font-bold text-rose-300">
            Alertas operativas ({kpis.vencidos} expediente(s) vencido(s) dentro del filtro actual)
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {expedientesFiltrados
              .filter((e) => e.esVencido || e.estado === 'RECIBIDO')
              .slice(0, 6)
              .map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => {
                    setSelectedExp(e);
                    setRightTab('ficha');
                    setRightOpen(true);
                    setShowAlertsDrawer(false);
                  }}
                  className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-2.5 py-1.5 text-left hover:bg-rose-900/50"
                >
                  <span className="font-mono font-bold text-white">{e.codigoExpediente}</span> ·{' '}
                  <span className="text-rose-200">{e.esVencido ? 'Vencido' : 'Nuevo Recibido'}</span>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Barra compartida de Filtros Universales */}
      <div className="rounded-2xl border border-teal-800/60 bg-[#082228] p-3.5 text-xs">
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-7">
          <select
            value={filtros.region}
            onChange={(e) => setFiltros((p) => ({ ...p, region: e.target.value }))}
            className="rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-2 text-white"
          >
            <option value="TODOS">Región: Todas</option>
            {REGIONES_PERU.map((r) => (
              <option key={r.nombre} value={r.nombre}>
                {r.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtros.distrito}
            onChange={(e) => setFiltros((p) => ({ ...p, distrito: e.target.value }))}
            className="rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-2 text-white"
          >
            <option value="TODOS">Distrito: Todos</option>
            {DISTRITOS_POLIGONOS_REF.map((d) => (
              <option key={d.ubigeo} value={d.nombre}>
                {d.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtros.tipoCaso}
            onChange={(e) => setFiltros((p) => ({ ...p, tipoCaso: e.target.value as Filtro360State['tipoCaso'] }))}
            className="rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-2 text-white"
          >
            <option value="TODOS">Tipo: Todos</option>
            {TIPOS_CASO.map((t) => (
              <option key={t.codigo} value={t.codigo}>
                {t.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtros.criticidad}
            onChange={(e) => setFiltros((p) => ({ ...p, criticidad: e.target.value as Filtro360State['criticidad'] }))}
            className="rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-2 text-white"
          >
            <option value="TODOS">Criticidad: Todas</option>
            <option value="N1">N1 · Crítico</option>
            <option value="N2">N2 · Moderado</option>
            <option value="N3">N3 · Normal</option>
            <option value="SIN_ASIGNAR">Sin asignar</option>
          </select>

          <select
            value={filtros.grupo}
            onChange={(e) => setFiltros((p) => ({ ...p, grupo: e.target.value as Filtro360State['grupo'] }))}
            className="rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-2 text-white"
          >
            <option value="TODOS">Grupo: Todos (6)</option>
            {GRUPOS_INTERES.map((g) => (
              <option key={g.codigo} value={g.codigo}>
                {g.nombre}
              </option>
            ))}
          </select>

          {mapaActivo !== 'mapa04' ? (
            <select
              value={filtros.anio}
              onChange={(e) => setFiltros((p) => ({ ...p, anio: e.target.value }))}
              className="rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-2 text-white"
            >
              <option value="TODOS">Año: Todos</option>
              {aniosDisponibles.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
          ) : (
            <div className="flex items-center justify-center rounded-lg border border-teal-800 bg-[#061c21] px-2 text-[11px] text-teal-300">
              A/B independiente abajo
            </div>
          )}

          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setMasFiltrosOpen((v) => !v)}
              className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 font-semibold ${
                masFiltrosOpen
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-teal-700 bg-[#05181c] text-teal-200'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Más ({activeFiltersCount})
            </button>
            <button
              type="button"
              onClick={() => setFiltros(INITIAL_FILTROS_360)}
              title="Restablecer filtros"
              className="rounded-lg border border-teal-700 bg-[#05181c] px-2.5 py-2 text-teal-200 hover:bg-teal-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {masFiltrosOpen && (
          <div className="mt-3 flex flex-wrap gap-3 border-t border-teal-800/50 pt-3 text-[11px]">
            <label className="inline-flex items-center gap-1.5 text-teal-100">
              <input
                type="checkbox"
                checked={filtros.soloConRespuesta}
                onChange={(e) => setFiltros((p) => ({ ...p, soloConRespuesta: e.target.checked }))}
              />
              Solo con respuesta
            </label>
            <label className="inline-flex items-center gap-1.5 text-teal-100">
              <input
                type="checkbox"
                checked={filtros.soloConCompromiso}
                onChange={(e) => setFiltros((p) => ({ ...p, soloConCompromiso: e.target.checked }))}
              />
              Solo con plan/compromiso
            </label>
            <label className="inline-flex items-center gap-1.5 text-teal-100">
              <input
                type="checkbox"
                checked={filtros.soloVencidos}
                onChange={(e) => setFiltros((p) => ({ ...p, soloVencidos: e.target.checked }))}
              />
              Solo vencidos
            </label>
            <label className="inline-flex items-center gap-1.5 text-teal-100">
              <input
                type="checkbox"
                checked={filtros.soloMapeables}
                onChange={(e) => setFiltros((p) => ({ ...p, soloMapeables: e.target.checked }))}
              />
              Solo con ubicación mapeable
            </label>
          </div>
        )}

        {/* Control rápido Base Histórica 2008–2026 + importador CSV */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-teal-800/40 pt-2.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-amber-300">
              <input
                type="checkbox"
                checked={incluirHistorico}
                onChange={(e) => setIncluirHistorico(e.target.checked)}
                className="accent-amber-500"
              />
              Incluir Base Histórica 2008–2026 (
              {HISTORICO_CERRO_CORONA_2008_2026.length + historicosExtra.length} reg. documentales)
            </label>
            {histImportMsg && <span className="text-emerald-300">{histImportMsg}</span>}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-700/80 bg-[#05181c] px-2.5 py-1 font-semibold text-teal-200 hover:bg-teal-900/50">
            <Upload className="h-3 w-3 text-amber-400" />
            Importar CSV histórico
            <input
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const txt = await file.text();
                const parsed = parseCsvHistoricoCerroCorona(txt);
                if (parsed.length === 0) {
                  setHistImportMsg('No se detectaron filas válidas (requiere columna Codigo).');
                } else {
                  setHistoricosExtra(parsed);
                  setIncluirHistorico(true);
                  setHistImportMsg(`✓ Cargados ${parsed.length} registros adicionales desde ${file.name}`);
                }
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>

      {/* 6 KPIs Superiores (compartidos en Mapas 01, 02 y 03; Mapa 04 usa sus propios Delta KPIs) */}
      {mapaActivo !== 'mapa04' && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: 'Registros (IDs únicos)',
              val: kpis.total,
              sub: `${mapeables.length} map. · ${noMapeables.length} sin geo`,
              color: 'text-white',
              onClick: () => {
                setClusterList({ titulo: `Todos los filtrados (${kpis.total})`, items: expedientesFiltrados });
                setRightTab('listado');
                setRightOpen(true);
              },
            },
            {
              label: 'Quejas / Reclamos',
              val: kpis.qr,
              sub: 'Total filtrado',
              color: 'text-amber-300',
              onClick: () => {
                const items = expedientesFiltrados.filter((e) => e.tipoCaso === 'QUEJA' || e.tipoCaso === 'RECLAMO');
                setClusterList({ titulo: `Quejas y Reclamos (${items.length})`, items });
                setRightTab('listado');
                setRightOpen(true);
              },
            },
            {
              label: 'Alta criticidad (N1)',
              val: kpis.alta,
              sub: kpis.total > 0 ? `${((kpis.alta / kpis.total) * 100).toFixed(1)}% del total` : 'N/D',
              color: 'text-rose-400',
              onClick: () => setFiltros((p) => ({ ...p, criticidad: p.criticidad === 'N1' ? 'TODOS' : 'N1' })),
            },
            {
              label: 'Con respuesta',
              val: kpis.conResp,
              sub: kpis.total > 0 ? `${((kpis.conResp / kpis.total) * 100).toFixed(1)}%` : 'N/D',
              color: 'text-teal-300',
              onClick: () => setFiltros((p) => ({ ...p, soloConRespuesta: !p.soloConRespuesta })),
            },
            {
              label: 'Con plan / compromiso',
              val: kpis.conComp,
              sub: 'Actividades registradas',
              color: 'text-emerald-400',
              onClick: () => setFiltros((p) => ({ ...p, soloConCompromiso: !p.soloConCompromiso })),
            },
            {
              label: 'Sin coordenadas',
              val: noMapeables.length,
              sub: 'Conservados en totales',
              color: 'text-slate-300',
              onClick: () => {
                setRightTab('nomapeables');
                setRightOpen(true);
              },
            },
          ].map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-3 text-left transition hover:border-amber-400/60"
            >
              <p className="text-[10px] font-bold uppercase tracking-wide text-teal-300/90">{card.label}</p>
              <p className={`mt-1 text-2xl font-extrabold ${card.color}`}>{card.val}</p>
              <p className="mt-0.5 text-[10px] text-teal-300/70">{card.sub}</p>
            </button>
          ))}
        </div>
      )}

      {/* CUERPO PRINCIPAL */}
      {mapaActivo === 'mapa04' ? (
        <Mapa04Comparador
          expedientesBase={expedientesSinFiltroAnio}
          capas={capas}
          onSelectExpediente={(exp) => {
            setSelectedExp(exp);
            setRightTab('ficha');
            setRightOpen(true);
          }}
          onSelectGrupo={(items, titulo) => {
            setClusterList({ titulo, items });
            setRightTab('listado');
            setRightOpen(true);
          }}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* PANEL IZQUIERDO PLEGABLE */}
          {leftOpen ? (
            <div className="space-y-3 rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs lg:col-span-3">
              <div className="flex items-center justify-between border-b border-teal-800/60 pb-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                  <Layers className="h-4 w-4" />
                  {mapaActivo === 'mapa02'
                    ? 'Motor de Calor Social'
                    : mapaActivo === 'mapa03'
                      ? 'Catálogo Socioeconómico'
                      : 'Capas y Simbología'}
                </span>
                <button
                  type="button"
                  onClick={() => setLeftOpen(false)}
                  className="rounded p-1 text-teal-300 hover:bg-teal-900"
                  title="Plegar panel izquierdo"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>

              {/* Controles específicos de Mapa 02 */}
              {mapaActivo === 'mapa02' && (
                <div className="space-y-3 rounded-xl border border-amber-500/30 bg-[#06181c] p-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-teal-300">Método espacial</label>
                    <select
                      value={heatDraft.metodo}
                      onChange={(e) => setHeatDraft((p) => ({ ...p, metodo: e.target.value as HeatParams['metodo'] }))}
                      className="mt-1 w-full rounded-lg border border-teal-800 bg-[#09242a] px-2 py-1.5 text-white"
                    >
                      <option value="kde">Densidad KDE (kernel normalizado)</option>
                      <option value="hexgrid">Celdas / Hexágonos equivalentes</option>
                      <option value="poligonos">Polígonos distritales</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-teal-300">Ponderación</label>
                    <select
                      value={heatDraft.peso}
                      onChange={(e) => setHeatDraft((p) => ({ ...p, peso: e.target.value as HeatParams['peso'] }))}
                      className="mt-1 w-full rounded-lg border border-teal-800 bg-[#09242a] px-2 py-1.5 text-white"
                    >
                      <option value="expediente">Por expedientes (peso = 1/ID)</option>
                      <option value="criticidad">Ponderado por criticidad (N1=3, N2=2, N3=1)</option>
                      <option value="pendientes">Prioridad pendientes de cierre</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-teal-300">
                      Ancho de banda: {heatDraft.radioKm} km
                    </label>
                    <div className="mt-1 grid grid-cols-4 gap-1">
                      {[1, 3, 5, 10].map((km) => (
                        <button
                          key={km}
                          type="button"
                          onClick={() => setHeatDraft((p) => ({ ...p, radioKm: km }))}
                          className={`rounded py-1 font-bold ${
                            heatDraft.radioKm === km ? 'bg-amber-500 text-slate-950' : 'bg-[#09242a] text-teal-200'
                          }`}
                        >
                          {km}km
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] text-teal-300">
                      Opacidad calor: {Math.round(heatDraft.opacidad * 100)}%
                    </label>
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.1}
                      value={heatDraft.opacidad}
                      onChange={(e) => setHeatDraft((p) => ({ ...p, opacidad: Number(e.target.value) }))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setHeatApplied(heatDraft)}
                    className="w-full rounded-lg bg-amber-500 py-1.5 font-bold text-slate-950 hover:bg-amber-400"
                  >
                    Aplicar parámetros
                  </button>
                </div>
              )}

              {/* Controles específicos de Mapa 03 */}
              {mapaActivo === 'mapa03' && (
                <div className="space-y-3 rounded-xl border border-teal-700/60 bg-[#06181c] p-3">
                  <p className="text-[11px] font-bold text-teal-200">Indicadores territoriales</p>
                  <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                    {CATALOGO_INDICADORES_SOCIO.map((ind) => (
                      <button
                        key={ind.codigo}
                        type="button"
                        onClick={() => setIndicadorSel(ind.codigo)}
                        className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                          indicadorSel === ind.codigo
                            ? 'border-amber-400 bg-amber-500/15 text-white'
                            : 'border-teal-900 bg-[#09242a] text-teal-200 hover:bg-teal-900/50'
                        }`}
                      >
                        <p className="font-bold">{ind.nombre}</p>
                        <p className="text-[10px] text-teal-400">
                          {ind.fuenteOficial} · {ind.unidad}
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Importación de fuentes oficiales */}
                  <div className="space-y-1.5 border-t border-teal-800 pt-2">
                    <label className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white hover:bg-teal-600">
                      <Upload className="h-3.5 w-3.5" />
                      Importar CSV oficial
                      <input
                        type="file"
                        accept=".csv"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const res = parseCsvSocioeconomico(String(reader.result ?? ''));
                            if (res.observaciones.length > 0) {
                              setObservacionesSocio(res.observaciones);
                              setImportMsg(`Importadas ${res.observaciones.length} observaciones de ${f.name}.`);
                            } else {
                              setImportMsg(res.errores[0] ?? 'No se pudo leer el CSV.');
                            }
                          };
                          reader.readAsText(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={descargarPlantillaCsv}
                        className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-teal-700 px-2 py-1 text-[10px] text-teal-200 hover:bg-teal-900"
                      >
                        <Download className="h-3 w-3" /> Plantilla CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setObservacionesSocio(MUESTRA_REFERENCIAL_ILUSTRATIVA);
                          setImportMsg('Muestra ilustrativa cargada (NO constituye cifra oficial INEI/PNUD).');
                        }}
                        className="flex-1 rounded-lg border border-amber-500/40 px-2 py-1 text-[10px] text-amber-300 hover:bg-amber-500/10"
                      >
                        Muestra ilustrativa
                      </button>
                    </div>
                    {importMsg && <p className="text-[10px] text-amber-200">{importMsg}</p>}
                  </div>
                </div>
              )}

              {/* Capas GIS compartidas */}
              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase text-teal-300">Mapa base</label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { id: 'satelite', label: 'Satélite' },
                    { id: 'calles', label: 'Calles' },
                    { id: 'topo', label: 'Relieve' },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setCapas((p) => ({ ...p, mapaBase: b.id as Capas360State['mapaBase'] }))}
                      className={`rounded-lg py-1 font-semibold ${
                        capas.mapaBase === b.id ? 'bg-amber-500 text-slate-950' : 'bg-[#06181c] text-teal-200'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
                <label className="block text-[10px] text-teal-300">Opacidad base: {capas.opacidadBase}%</label>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={capas.opacidadBase}
                  onChange={(e) => setCapas((p) => ({ ...p, opacidadBase: Number(e.target.value) }))}
                  className="w-full accent-teal-400"
                />

                <div className="space-y-1.5 pt-1 text-teal-100">
                  {[
                    { key: 'limites', label: 'Límites distritales (Ref. INEI)' },
                    { key: 'comunidades', label: 'Comunidades y Mina Cerro Corona' },
                    { key: 'expedientes', label: 'Expedientes georreferenciados' },
                    { key: 'hidrografia', label: 'Hidrografía (ríos / quebradas)' },
                    { key: 'etiquetas', label: 'Nombres territoriales' },
                    { key: 'georradar', label: 'Georradar territorial (1–10 km)' },
                  ].map((item) => (
                    <label key={item.key} className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(capas[item.key as keyof Capas360State])}
                        onChange={(e) => setCapas((p) => ({ ...p, [item.key]: e.target.checked }))}
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Leyenda Simbología oficial */}
              <div className="rounded-xl border border-teal-800/70 bg-[#06181c] p-2.5 text-[10px] text-teal-200 space-y-1">
                <p className="font-bold text-white">Simbología oficial (Mapa 01)</p>
                <p>● Queja · ■ Reclamo · ◆ Otros tipos</p>
                <p>
                  <span className="text-rose-400">● N1 Alta</span> ·{' '}
                  <span className="text-amber-400">● N2 Moderada</span> ·{' '}
                  <span className="text-emerald-400">● N3 Normal</span> ·{' '}
                  <span className="text-slate-400">● Sin asignar</span>
                </p>
                <p className="text-rose-300">◌ Halo rojo punteado: Nuevo (Recibido)</p>
              </div>
            </div>
          ) : (
            <div className="flex items-start lg:col-span-1">
              <button
                type="button"
                onClick={() => setLeftOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-teal-700 bg-[#09242a] px-2.5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-900"
              >
                <ChevronRight className="h-4 w-4" /> Capas
              </button>
            </div>
          )}

          {/* MAPA CENTRAL */}
          <div
            className={
              leftOpen && rightOpen
                ? 'lg:col-span-5'
                : leftOpen || rightOpen
                  ? 'lg:col-span-8'
                  : 'lg:col-span-10'
            }
          >
            <Map360Canvas
              modo={mapaActivo}
              titulo={
                mapaActivo === 'mapa01'
                  ? 'Mapa 01 · Maestro territorial'
                  : mapaActivo === 'mapa02'
                    ? 'Mapa 02 · Calor social e inteligencia territorial'
                    : 'Mapa 03 · Observatorio socioeconómico y brechas'
              }
              subtitulo={`${mapeables.length} mapeables de ${expedientesFiltrados.length} filtrados`}
              expedientes={expedientesFiltrados}
              capas={capas}
              heatParams={heatApplied}
              socioObservaciones={observacionesSocio}
              socioIndicadorCodigo={indicadorSel}
              selectedDistrito={selectedDistrito}
              selectedExpId={selectedExp?.id}
              onSelectExpediente={(exp) => {
                setSelectedExp(exp);
                setClusterList(null);
                setRightTab('ficha');
                setRightOpen(true);
              }}
              onSelectDistrito={(dist) => {
                setSelectedDistrito(dist);
                setSelectedExp(null);
                setClusterList(null);
                setRightTab('ficha');
                setRightOpen(true);
              }}
              onSelectGrupo={(items, titulo) => {
                setClusterList({ titulo, items });
                setRightTab('listado');
                setRightOpen(true);
              }}
              onVisibleChange={setVisiblesEncuadre}
            />
          </div>

          {/* PANEL DERECHO PLEGABLE (FICHA 360° / EXPEDIENTE / LISTADO) */}
          {rightOpen ? (
            <div className="flex flex-col rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs lg:col-span-4">
              <div className="flex items-center justify-between border-b border-teal-800/60 pb-2">
                <div className="flex gap-1">
                  {[
                    { id: 'ficha', label: selectedExp ? 'Expediente' : 'Ficha Territorial' },
                    { id: 'listado', label: `Listado (${clusterList ? clusterList.items.length : expedientesFiltrados.length})` },
                    { id: 'nomapeables', label: `Sin geo (${noMapeables.length})` },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setRightTab(t.id as typeof rightTab)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold ${
                        rightTab === t.id ? 'bg-amber-500 text-slate-950' : 'text-teal-200 hover:bg-teal-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setRightOpen(false)}
                  className="rounded p-1 text-teal-300 hover:bg-teal-900"
                  title="Plegar panel derecho"
                >
                  <PanelRightClose className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 max-h-[430px] flex-1 space-y-3 overflow-y-auto pr-1">
                {rightTab === 'ficha' && selectedExp && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-amber-300">
                        {selectedExp.codigoExpediente}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedExp(null)}
                        className="text-[11px] text-teal-300 underline"
                      >
                        Ver ficha territorial
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <EstadoBadge estado={selectedExp.estado} />
                      <CriticidadBadge criticidad={selectedExp.criticidad} />
                      {selectedExp.esHistorico && (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          Histórico 2008–2026 · Conteo: {selectedExp.conteoCaso ?? 0}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-white">{selectedExp.asunto}</h4>
                    <p className="leading-relaxed text-teal-100/90">{selectedExp.descripcion}</p>
                    <div className="space-y-1 rounded-xl border border-teal-800 bg-[#06181c] p-3 text-[11px]">
                      {!modoPresentacion && (
                        <p>
                          <strong>Solicitante:</strong> {selectedExp.solicitanteNombrePublico} ({selectedExp.modalidad})
                        </p>
                      )}
                      <p>
                        <strong>Grupo:</strong> {getGrupoMeta(selectedExp.grupoCodigo).nombre} · <strong>Tipo:</strong>{' '}
                        {selectedExp.tipoOriginalCSV || selectedExp.tipoCaso}
                      </p>
                      {selectedExp.esHistorico && selectedExp.nivelRegistro && (
                        <p>
                          <strong>Nivel registro:</strong> {selectedExp.nivelRegistro} · <strong>Recurrente:</strong>{' '}
                          {selectedExp.recurrente || 'N/D'}
                        </p>
                      )}
                      {selectedExp.esHistorico && selectedExp.estadoOriginal && (
                        <p>
                          <strong>Estado documental:</strong> {selectedExp.estadoOriginal}
                        </p>
                      )}
                      {selectedExp.esHistorico && selectedExp.gravedadOriginal && (
                        <p>
                          <strong>Gravedad documental:</strong> {selectedExp.gravedadOriginal}
                        </p>
                      )}
                      <p>
                        <strong>Territorio:</strong> {selectedExp.comunidadNorm} ({selectedExp.distritoNorm})
                      </p>
                      <p>
                        <strong>Precisión geo:</strong> {selectedExp.precisionGeo} · {selectedExp.fuenteGeo}
                      </p>
                      <p>
                        <strong>Fecha registro:</strong> {formatearFecha(selectedExp.fechaRegistro)}
                      </p>
                    </div>

                    {selectedExp.esHistorico && (
                      <div className="space-y-2 rounded-xl border border-teal-800/80 bg-[#071d22] p-3 text-[11px] text-teal-100">
                        {selectedExp.respuestaHistorica && (
                          <div>
                            <p className="font-bold text-amber-300">Respuesta documentada:</p>
                            <p className="text-teal-100/90">{selectedExp.respuestaHistorica}</p>
                          </div>
                        )}
                        {selectedExp.compromisosHistoricos && (
                          <div>
                            <p className="font-bold text-emerald-300">Compromisos / Medida:</p>
                            <p className="text-teal-100/90">{selectedExp.compromisosHistoricos}</p>
                          </div>
                        )}
                        {selectedExp.hallazgoOficial && (
                          <div>
                            <p className="font-bold text-sky-300">Hallazgo oficial:</p>
                            <p className="text-teal-100/90">{selectedExp.hallazgoOficial}</p>
                          </div>
                        )}
                        {(selectedExp.contaminacion || selectedExp.verificacionDocumental) && (
                          <p className="text-[10px] text-teal-300">
                            <strong>Contaminación:</strong> {selectedExp.contaminacion || 'N/A'} (
                            {selectedExp.tipoContaminacion || 'N/A'}) · <strong>Verificación:</strong>{' '}
                            {selectedExp.verificacionDocumental || 'N/A'}
                          </p>
                        )}
                        {selectedExp.fuenteBibliografica && (
                          <div>
                            <p className="font-bold text-teal-300">Fuente:</p>
                            <p className="text-teal-200/90">{selectedExp.fuenteBibliografica}</p>
                          </div>
                        )}
                        {((selectedExp.urlsOficiales && selectedExp.urlsOficiales.length > 0) ||
                          (selectedExp.enlaces && selectedExp.enlaces.length > 0)) && (
                          <div className="space-y-1">
                            <p className="font-bold text-teal-300">Enlaces documentales:</p>
                            {Array.from(
                              new Set([...(selectedExp.urlsOficiales ?? []), ...(selectedExp.enlaces ?? [])])
                            )
                              .slice(0, 4)
                              .map((url, idx) => (
                                <a
                                  key={idx}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="block truncate text-amber-300 underline hover:text-amber-200"
                                >
                                  ↗ {url}
                                </a>
                              ))}
                          </div>
                        )}
                        {selectedExp.alcanceEvidencia && (
                          <p className="border-t border-teal-800/60 pt-1.5 text-[10px] italic text-teal-400">
                            Alcance de evidencia: {selectedExp.alcanceEvidencia}
                          </p>
                        )}
                      </div>
                    )}

                    {!selectedExp.esHistorico ? (
                      <button
                        type="button"
                        onClick={() => onAbrirExpedienteEnGestion(selectedExp.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-400"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Abrir gestión completa del expediente
                      </button>
                    ) : (
                      <div className="rounded-xl border border-teal-800/70 bg-[#05181c] px-3 py-2 text-center text-[11px] font-medium text-teal-300">
                        Registro documental histórico 2008–2026 (solo lectura en Cerro Corona 360°)
                      </div>
                    )}
                  </div>
                )}

                {rightTab === 'ficha' && !selectedExp && (
                  <div className="space-y-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-amber-300">
                        Perú &gt; Cajamarca &gt; {selectedDistrito}
                      </p>
                      <h3 className="text-base font-extrabold text-white">Distrito {selectedDistrito}</h3>
                      <p className="text-[11px] text-teal-300/80">
                        Expedientes filtrados en territorio: <strong>{expedientesDistritoActual.length}</strong>
                      </p>
                    </div>

                    {mapaActivo === 'mapa03' && (
                      <div className="rounded-xl border border-teal-700/70 bg-[#06181c] p-3 space-y-2">
                        <p className="font-bold text-amber-300">{indicadorMeta.nombre}</p>
                        <p className="text-[10px] text-teal-300">
                          Fuente: {indicadorMeta.fuenteOficial} · Unidad: {indicadorMeta.unidad}
                        </p>
                        {obsDistritoActual && obsDistritoActual.valor !== null ? (
                          <div className="space-y-1.5 pt-1">
                            <div className="flex items-baseline justify-between">
                              <span className="text-2xl font-extrabold text-white">
                                {obsDistritoActual.valor}
                                {indicadorMeta.unidad === '%' ? '%' : ''}
                              </span>
                              <span className="text-[10px] text-teal-300">Año {obsDistritoActual.anio}</span>
                            </div>
                            {indicadorMeta.unidad === '%' && (
                              <p className="text-[11px] text-amber-200">
                                Brecha a meta 100%:{' '}
                                <strong>{Math.max(0, 100 - obsDistritoActual.valor).toFixed(1)} p.p.</strong>
                                {obsDistritoActual.numerador !== undefined &&
                                  obsDistritoActual.denominador !== undefined &&
                                  ` (${obsDistritoActual.denominador - obsDistritoActual.numerador} faltantes de ${obsDistritoActual.denominador})`}
                              </p>
                            )}
                            {obsDistritoActual.esReferencial && (
                              <p className="rounded bg-amber-500/20 px-2 py-1 text-[10px] text-amber-200">
                                Dato referencial ilustrativo cargado manualmente (no oficial).
                              </p>
                            )}
                          </div>
                        ) : (
                          <p className="rounded bg-slate-800/80 px-2.5 py-2 text-[11px] text-slate-300">
                            <strong>N/D</strong> — Sin fuente oficial importada para {selectedDistrito} en este indicador. Importa un CSV oficial o carga la muestra ilustrativa en el panel izquierdo.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Cruce real con expedientes del territorio */}
                    <div className="space-y-2">
                      <p className="font-bold text-white">
                        Expedientes vinculados ({expedientesDistritoActual.length})
                      </p>
                      {expedientesDistritoActual.length === 0 ? (
                        <p className="text-teal-300/70">Sin expedientes filtrados en este distrito.</p>
                      ) : (
                        expedientesDistritoActual.slice(0, 8).map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            onClick={() => setSelectedExp(e)}
                            className="w-full rounded-xl border border-teal-800 bg-[#06181c] p-2.5 text-left hover:border-amber-400"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-bold text-amber-300">{e.codigoExpediente}</span>
                              <span className="text-[10px] text-teal-300">{e.tipoCaso}</span>
                            </div>
                            <p className="mt-1 line-clamp-1 font-medium text-white">{e.asunto}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {rightTab === 'listado' && (
                  <div className="space-y-2">
                    {clusterList && (
                      <div className="flex items-center justify-between rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-[11px] text-amber-200">
                        <span className="font-bold">{clusterList.titulo}</span>
                        <button type="button" onClick={() => setClusterList(null)} className="underline">
                          Ver todos
                        </button>
                      </div>
                    )}
                    {(clusterList ? clusterList.items : expedientesFiltrados).map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          setSelectedExp(e);
                          setRightTab('ficha');
                        }}
                        className="w-full rounded-xl border border-teal-800 bg-[#06181c] p-2.5 text-left hover:border-amber-400"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-amber-300">{e.codigoExpediente}</span>
                          <span className="text-[10px] text-teal-300">{e.precisionGeo}</span>
                        </div>
                        <p className="mt-1 line-clamp-1 font-semibold text-white">{e.asunto}</p>
                        <p className="text-[10px] text-teal-300/80">{e.comunidadNorm}</p>
                      </button>
                    ))}
                  </div>
                )}

                {rightTab === 'nomapeables' && (
                  <div className="space-y-2">
                    <p className="rounded-lg border border-teal-800 bg-[#06181c] p-2.5 text-[11px] text-teal-200">
                      Estos registros no tienen coordenadas válidas ni localidad mapeable, pero se conservan en todos los totales e indicadores.
                    </p>
                    {noMapeables.length === 0 ? (
                      <p className="text-teal-300/70">Todos los expedientes filtrados tienen ubicación mapeable.</p>
                    ) : (
                      noMapeables.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => {
                            setSelectedExp(e);
                            setRightTab('ficha');
                          }}
                          className="w-full rounded-xl border border-teal-800 bg-[#06181c] p-2.5 text-left hover:border-amber-400"
                        >
                          <span className="font-mono font-bold text-amber-300">{e.codigoExpediente}</span>
                          <p className="mt-0.5 line-clamp-1 font-semibold text-white">{e.asunto}</p>
                          <p className="text-[10px] text-teal-300/70">Declarado: {e.lugarComunidad}</p>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-end lg:col-span-1">
              <button
                type="button"
                onClick={() => setRightOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-teal-700 bg-[#09242a] px-2.5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-900"
              >
                <ChevronLeft className="h-4 w-4" /> Ficha
              </button>
            </div>
          )}
        </div>
      )}

      {/* FRANJA INFERIOR: Conteo de encuadre + Georradar / Resumen */}
      {mapaActivo !== 'mapa04' && (
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs">
            <p className="text-[10px] font-bold uppercase text-teal-300">Encuadre visible vs Total filtrado</p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="text-2xl font-extrabold text-amber-300">{visiblesEncuadre.length}</span>
              <span className="text-teal-200">visibles en el mapa</span>
              <span className="text-teal-400">/ {expedientesFiltrados.length} filtrados</span>
            </div>
            <p className="mt-1 text-[10px] text-teal-300/70">
              Mover o hacer zoom actualiza los visibles sin alterar los totales filtrados.
            </p>
          </div>

          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs">
            <p className="text-[10px] font-bold uppercase text-teal-300">
              Georradar territorial desde Mina Cerro Corona (anillos exclusivos)
            </p>
            <div className="mt-2 grid grid-cols-4 gap-1.5 text-center">
              {anillosGeorradar.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  onClick={() => {
                    setClusterList({ titulo: `Anillo ${a.label} (${a.items.length})`, items: a.items });
                    setRightTab('listado');
                    setRightOpen(true);
                  }}
                  className="rounded-lg border border-teal-800 bg-[#06181c] p-1.5 hover:border-amber-400"
                >
                  <p className="text-[9px] text-teal-300">{a.label}</p>
                  <p className="text-sm font-extrabold text-white">{a.items.length}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-teal-800/60 bg-[#09242a] p-4 text-xs">
            <p className="text-[10px] font-bold uppercase text-teal-300">Nota metodológica y calidad</p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-teal-100/90">
              {mapaActivo === 'mapa02'
                ? 'Concentración de registros no equivale a causalidad ni impacto acreditado. Se muestran excluidos sin coordenadas por separado.'
                : mapaActivo === 'mapa03'
                  ? 'No se extrapolan cifras distritales a comunidades; cualquier indicador sin fuente oficial muestra N/D.'
                  : 'Los expedientes del portal usuario aparecen aquí en tiempo real con el mismo ID único.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
