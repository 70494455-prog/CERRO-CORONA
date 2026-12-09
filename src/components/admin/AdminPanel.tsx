import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FolderKanban,
  Globe2,
  History,
  Menu,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  X,
  Database,
} from 'lucide-react';
import {
  ESTADOS_EXPEDIENTE,
  GRUPOS_INTERES,
  NIVELES_CRITICIDAD,
  TIPOS_CASO,
  getEstadoMeta,
  getGrupoMeta,
} from '../../data/catalogs';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useAppStore } from '../../store/useAppStore';
import type {
  EstadoExpedienteCodigo,
  GrupoInteresCodigo,
  NivelCriticidadCodigo,
} from '../../types/domain';
import { calcularEstadoPlazo, formatearFecha, formatearFechaHora } from '../../utils/deadlines';
import { CriticidadBadge, EstadoBadge, PerfilEstadoBadge, PlazoBadge } from '../common/StatusBadges';
import { AdminExpedienteDetail } from './AdminExpedienteDetail';
import { CerroCorona360Hub } from './cerroCorona360/CerroCorona360Hub';

type AdminModule =
  | 'dashboard'
  | 'expedientes'
  | 'perfiles'
  | 'usuarios'
  | 'apelaciones'
  | 'reportes'
  | 'cerro360'
  | 'configuracion'
  | 'auditoria';

export const AdminPanel: React.FC = () => {
  const {
    usuarios,
    perfiles,
    expedientes,
    auditoria,
    config,
    resolverPerfil,
    actualizarConfiguracion,
    resetearDemo,
  } = useAppStore();

  const [modulo, setModulo] = useState<AdminModule>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedExpId, setSelectedExpId] = useState<string | null>(null);

  // Filtros de Dashboard y Expedientes
  const [filtroGrupo, setFiltroGrupo] = useState<string>('TODOS');
  const [filtroEstado, setFiltroEstado] = useState<string>('TODOS');
  const [filtroCriticidad, setFiltroCriticidad] = useState<string>('TODOS');
  const [filtroTexto, setFiltroTexto] = useState('');
  const [filtroDesde, setFiltroDesde] = useState('');
  const [filtroHasta, setFiltroHasta] = useState('');

  // Observaciones al aprobar/rechazar perfiles
  const [obsPerfil, setObsPerfil] = useState<Record<string, string>>({});

  // Config local draft
  const [cfgDraft, setCfgDraft] = useState(config);
  const [nuevaArea, setNuevaArea] = useState('');
  const [cfgSaved, setCfgSaved] = useState(false);

  const expedientesFiltrados = useMemo(() => {
    return expedientes.filter((e) => {
      if (filtroGrupo !== 'TODOS' && e.grupoCodigo !== filtroGrupo) return false;
      if (filtroEstado !== 'TODOS' && e.estado !== filtroEstado) return false;
      if (filtroCriticidad !== 'TODOS' && e.criticidad !== filtroCriticidad) return false;
      if (filtroDesde && e.fechaRegistro.slice(0, 10) < filtroDesde) return false;
      if (filtroHasta && e.fechaRegistro.slice(0, 10) > filtroHasta) return false;
      if (filtroTexto.trim()) {
        const q = filtroTexto.toLowerCase();
        const hit =
          e.codigoExpediente.toLowerCase().includes(q) ||
          e.asunto.toLowerCase().includes(q) ||
          e.lugarComunidad.toLowerCase().includes(q) ||
          e.solicitanteNombrePublico.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [expedientes, filtroGrupo, filtroEstado, filtroCriticidad, filtroDesde, filtroHasta, filtroTexto]);

  const kpis = useMemo(() => {
    const total = expedientesFiltrados.length;
    const pendientes = expedientesFiltrados.filter((e) =>
      ['RECIBIDO', 'EN_REVISION', 'REGISTRADO'].includes(e.estado)
    ).length;
    const investigacion = expedientesFiltrados.filter((e) =>
      ['EN_INVESTIGACION', 'EN_PLAN_ACCION'].includes(e.estado)
    ).length;
    const ejecucion = expedientesFiltrados.filter((e) =>
      ['EN_EJECUCION', 'EN_ESPERA_INFO', 'EN_PREPARACION_RESPUESTA', 'RESPUESTA_ENVIADA', 'PENDIENTE_CONFORMIDAD'].includes(
        e.estado
      )
    ).length;
    const cerrados = expedientesFiltrados.filter((e) =>
      ['CERRADO', 'ARCHIVADO'].includes(e.estado)
    ).length;
    const vencidos = expedientesFiltrados.filter((e) => calcularEstadoPlazo(e).estado === 'vencido').length;

    const cerradosConFecha = expedientesFiltrados.filter((e) => e.fechaCierre);
    const promedioDias =
      cerradosConFecha.length > 0
        ? Math.round(
            cerradosConFecha.reduce((acc, e) => {
              const ms = new Date(e.fechaCierre!).getTime() - new Date(e.fechaRegistro).getTime();
              return acc + Math.max(1, ms / 86400000);
            }, 0) / cerradosConFecha.length
          )
        : 0;

    const dentroPlazoPct =
      total > 0 ? Math.round(((total - vencidos) / total) * 100) : 100;

    return { total, pendientes, investigacion, ejecucion, cerrados, vencidos, promedioDias, dentroPlazoPct };
  }, [expedientesFiltrados]);

  const perfilesPendientesCount = perfiles.filter((p) => p.estado === 'Pendiente de aprobación').length;
  const apelacionesList = expedientes.filter((e) => Boolean(e.apelacion));

  const selectedExpediente = expedientes.find((e) => e.id === selectedExpId) ?? null;

  const exportarCsv = () => {
    const headers = [
      'Codigo_Expediente',
      'Ficha',
      'Fecha_Registro',
      'Modalidad',
      'Solicitante',
      'Grupo_Interes',
      'Tipo_Caso',
      'Asunto',
      'Comunidad_Lugar',
      'Area_Involucrada',
      'Criticidad',
      'Estado',
      'Plazo_Estado',
    ];
    const rows = expedientesFiltrados.map((e) => [
      e.codigoExpediente,
      e.fichaCodigo,
      formatearFecha(e.fechaRegistro),
      e.modalidad,
      e.solicitanteNombrePublico,
      getGrupoMeta(e.grupoCodigo).nombre,
      e.tipoCaso,
      `"${e.asunto.replace(/"/g, '""')}"`,
      `"${e.lugarComunidad.replace(/"/g, '""')}"`,
      `"${e.areaInvolucrada.replace(/"/g, '""')}"`,
      e.criticidad ?? 'Sin asignar',
      getEstadoMeta(e.estado).nombre,
      calcularEstadoPlazo(e).etiqueta,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Matriz_Seguimiento_Cerro_Corona_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: AdminModule; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard e Indicadores', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'expedientes', label: 'Expedientes y Flujo', icon: <FolderKanban className="h-4 w-4" />, badge: kpis.vencidos || undefined },
    { id: 'perfiles', label: 'Aprobación de Perfiles', icon: <UserCheck className="h-4 w-4" />, badge: perfilesPendientesCount || undefined },
    { id: 'usuarios', label: 'Usuarios Registrados', icon: <Users className="h-4 w-4" /> },
    { id: 'apelaciones', label: 'Apelaciones', icon: <Scale className="h-4 w-4" />, badge: apelacionesList.length || undefined },
    { id: 'reportes', label: 'Reportes y Matriz', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'cerro360', label: 'CERRO CORONA 360°', icon: <Globe2 className="h-4 w-4 text-amber-500" /> },
    { id: 'configuracion', label: 'Configuración', icon: <Settings className="h-4 w-4" /> },
    { id: 'auditoria', label: 'Auditoría', icon: <History className="h-4 w-4" /> },
  ];

  const handleSelectNav = (id: AdminModule) => {
    setModulo(id);
    setSelectedExpId(null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row">
      {/* Botón móvil de menú */}
      <div className="no-print flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm lg:hidden">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-amber-600" />
          <span className="text-sm font-bold text-slate-900">Panel Administrativo</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className="rounded-lg border border-slate-200 p-2 text-slate-700"
        >
          {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`no-print shrink-0 lg:block lg:w-64 ${mobileMenuOpen ? 'block' : 'hidden'}`}
      >
        <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-4 border-b border-slate-100 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Cuenta Única Administrador
            </p>
            <p className="text-sm font-bold text-slate-900">Mina Cerro Corona</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600">
              <Database className="h-3 w-3" />
              {isSupabaseConfigured ? 'Supabase Conectado' : 'Modo Demo Local + SQL listo'}
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = modulo === item.id && !selectedExpediente;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? 'bg-amber-500 text-slate-950' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Contenido Principal */}
      <div className="min-w-0 flex-1 space-y-6">
        {selectedExpediente ? (
          <AdminExpedienteDetail
            expediente={selectedExpediente}
            onBack={() => setSelectedExpId(null)}
          />
        ) : (
          <>
            {/* MÓDULO 1: DASHBOARD E INDICADORES */}
            {modulo === 'dashboard' && (
              <div className="space-y-6">
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
                  <img
                    src="/images/01_Fotografias/01_Originales_de_la_app/35_Fondo_panel_empresa.jpg"
                    alt="Operación Mina Cerro Corona"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-xl font-bold text-white">Dashboard e Indicadores de Gestión</h1>
                      <p className="text-xs text-slate-300">
                        Control integral de plazos (48h / 15 / 30 / 45 días), criticidad y grupos de interés.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-slate-900">
                      <select
                        value={filtroGrupo}
                        onChange={(e) => setFiltroGrupo(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="TODOS">Todos los grupos</option>
                        {GRUPOS_INTERES.filter((g) => g.habilitadoHoy).map((g) => (
                          <option key={g.codigo} value={g.codigo}>
                            {g.nombre}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={filtroDesde}
                        onChange={(e) => setFiltroDesde(e.target.value)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        title="Desde"
                      />
                      <input
                        type="date"
                        value={filtroHasta}
                        onChange={(e) => setFiltroHasta(e.target.value)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        title="Hasta"
                      />
                    </div>
                  </div>
                </div>

                {/* 6 KPIs principales (Sección 12) */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                  {[
                    { label: 'Total recibidos', val: kpis.total, accent: 'border-slate-200 bg-white text-slate-900' },
                    { label: 'Pendientes atención', val: kpis.pendientes, accent: 'border-amber-200 bg-amber-50/70 text-amber-900' },
                    { label: 'En investigación', val: kpis.investigacion, accent: 'border-violet-200 bg-violet-50/70 text-violet-900' },
                    { label: 'En ejecución', val: kpis.ejecucion, accent: 'border-sky-200 bg-sky-50/70 text-sky-900' },
                    { label: 'Casos cerrados', val: kpis.cerrados, accent: 'border-emerald-200 bg-emerald-50/70 text-emerald-900' },
                    { label: 'Casos vencidos', val: kpis.vencidos, accent: 'border-rose-200 bg-rose-50 text-rose-800' },
                  ].map((card) => (
                    <div key={card.label} className={`rounded-2xl border p-4 shadow-sm ${card.accent}`}>
                      <p className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{card.label}</p>
                      <p className="mt-2 text-2xl font-extrabold">{card.val}</p>
                    </div>
                  ))}
                </div>

                {/* Tiempo promedio y % dentro del plazo */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Cumplimiento de Plazos
                    </p>
                    <div className="mt-3 flex items-end justify-between">
                      <span className="text-3xl font-extrabold text-slate-900">{kpis.dentroPlazoPct}%</span>
                      <span className="text-xs text-slate-500">
                        Casos atendidos dentro del plazo ({config.tipoCalculoPlazo})
                      </span>
                    </div>
                    <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all"
                        style={{ width: `${kpis.dentroPlazoPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Tiempo Promedio de Atención
                    </p>
                    <div className="mt-3 flex items-end justify-between">
                      <span className="text-3xl font-extrabold text-slate-900">
                        {kpis.promedioDias > 0 ? `${kpis.promedioDias} días` : '—'}
                      </span>
                      <span className="text-xs text-slate-500">Sobre expedientes cerrados</span>
                    </div>
                    <p className="mt-3 text-xs text-slate-600">
                      Perfiles pendientes de aprobación hoy:{' '}
                      <button
                        type="button"
                        onClick={() => handleSelectNav('perfiles')}
                        className="font-bold text-amber-700 underline"
                      >
                        {perfilesPendientesCount} solicitudes
                      </button>
                    </p>
                  </div>
                </div>

                {/* Desglose por Grupo, Criticidad, Tipo y Área */}
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Por Grupo de Interés */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900">Casos por Grupo de Interés</h3>
                    <div className="mt-4 space-y-3">
                      {GRUPOS_INTERES.filter((g) => g.habilitadoHoy).map((g) => {
                        const count = expedientesFiltrados.filter((e) => e.grupoCodigo === g.codigo).length;
                        const pct = kpis.total > 0 ? Math.round((count / kpis.total) * 100) : 0;
                        return (
                          <div key={g.codigo}>
                            <div className="flex justify-between text-xs font-medium text-slate-700">
                              <span>{g.nombre}</span>
                              <span>
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
                              <div className="h-full rounded-full bg-amber-600" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Por Criticidad y Tipo */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Casos por Nivel de Criticidad</h3>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        {(['N1', 'N2', 'N3'] as NivelCriticidadCodigo[]).map((cod) => {
                          const count = expedientesFiltrados.filter((e) => e.criticidad === cod).length;
                          return (
                            <div key={cod} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                              <p className="text-xs font-bold text-slate-800">
                                {cod} · {NIVELES_CRITICIDAD[cod].nombre}
                              </p>
                              <p className="mt-1 text-lg font-extrabold text-slate-900">{count}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Casos por Tipo</h3>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {TIPOS_CASO.map((t) => {
                          const count = expedientesFiltrados.filter((e) => e.tipoCaso === t.codigo).length;
                          return (
                            <span
                              key={t.codigo}
                              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                            >
                              {t.nombre}: <strong>{count}</strong>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Alertas activas */}
                {kpis.vencidos > 0 && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-rose-900">
                        <AlertTriangle className="h-5 w-5" />
                        Alerta de Vencimiento: {kpis.vencidos} expediente(s) fuera de plazo
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectNav('expedientes')}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Revisar ahora
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MÓDULO 2: EXPEDIENTES Y FLUJO */}
            {modulo === 'expedientes' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-lg font-bold text-slate-900">
                        Gestión de Expedientes (Recepción, Clasificación, Plan de Acción y Seguimiento)
                      </h1>
                      <p className="text-xs text-slate-500">
                        Haga clic en un expediente para gestionar sus 3 etapas, plazos, evidencias y respuestas.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-2.5 md:grid-cols-4">
                    <div className="relative md:col-span-2">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={filtroTexto}
                        onChange={(e) => setFiltroTexto(e.target.value)}
                        placeholder="Buscar por código, asunto, comunidad o solicitante..."
                        className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
                      />
                    </div>
                    <select
                      value={filtroEstado}
                      onChange={(e) => setFiltroEstado(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="TODOS">Todos los estados</option>
                      {ESTADOS_EXPEDIENTE.map((est) => (
                        <option key={est.codigo} value={est.codigo}>
                          {est.nombre}
                        </option>
                      ))}
                    </select>
                    <select
                      value={filtroCriticidad}
                      onChange={(e) => setFiltroCriticidad(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                    >
                      <option value="TODOS">Todas las criticidades</option>
                      <option value="N1">N1 · Crítico (15d)</option>
                      <option value="N2">N2 · Moderado (30d)</option>
                      <option value="N3">N3 · Normal (45d)</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Expediente</th>
                          <th className="px-4 py-3">Grupo / Tipo</th>
                          <th className="px-4 py-3">Asunto y Lugar</th>
                          <th className="px-4 py-3">Criticidad</th>
                          <th className="px-4 py-3">Estado</th>
                          <th className="px-4 py-3">Plazo</th>
                          <th className="px-4 py-3 text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {expedientesFiltrados.map((exp) => (
                          <tr
                            key={exp.id}
                            onClick={() => setSelectedExpId(exp.id)}
                            className="cursor-pointer transition hover:bg-slate-50"
                          >
                            <td className="px-4 py-3 font-mono font-bold text-slate-900">
                              {exp.codigoExpediente}
                              <div className="font-sans text-[11px] font-normal text-slate-500">
                                {exp.solicitanteNombrePublico}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold text-slate-800">
                                {getGrupoMeta(exp.grupoCodigo).nombre}
                              </span>
                              <div className="text-[11px] text-slate-500">{exp.tipoCaso}</div>
                            </td>
                            <td className="max-w-xs px-4 py-3">
                              <p className="line-clamp-1 font-semibold text-slate-900">{exp.asunto}</p>
                              <p className="text-[11px] text-slate-500">{exp.lugarComunidad}</p>
                            </td>
                            <td className="px-4 py-3">
                              <CriticidadBadge criticidad={exp.criticidad} />
                            </td>
                            <td className="px-4 py-3">
                              <EstadoBadge estado={exp.estado} />
                            </td>
                            <td className="px-4 py-3">
                              <PlazoBadge expediente={exp} />
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setSelectedExpId(exp.id);
                                }}
                                className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800"
                              >
                                Gestionar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* MÓDULO 3: APROBACIÓN DE PERFILES */}
            {modulo === 'perfiles' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">
                    Aprobación de Perfiles de Grupos de Interés
                  </h1>
                  <p className="text-xs text-slate-500">
                    Valide la documentación/acreditación antes de aprobar el perfil para presentar casos identificados.
                  </p>
                </div>

                <div className="space-y-3">
                  {perfiles.map((p) => {
                    const user = usuarios.find((u) => u.id === p.usuarioId);
                    return (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
                      >
                        <div className="space-y-1 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-slate-900">
                              {user ? `${user.nombres} ${user.apellidos}` : 'Usuario'}
                            </span>
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                              {getGrupoMeta(p.grupoCodigo).nombre}
                            </span>
                            <PerfilEstadoBadge estado={p.estado} />
                          </div>
                          <p className="text-slate-500">
                            Contacto: {user?.correo ?? user?.celular} · Solicitado: {formatearFecha(p.fechaSolicitud)}
                          </p>
                          <div className="flex flex-wrap gap-3 text-slate-700">
                            {Object.entries(p.datosAcreditacion).map(([k, v]) => (
                              <span key={k}>
                                <strong className="capitalize">{k}:</strong> {v}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <input
                            type="text"
                            value={obsPerfil[p.id] ?? p.observacionAdmin ?? ''}
                            onChange={(e) => setObsPerfil((prev) => ({ ...prev, [p.id]: e.target.value }))}
                            placeholder="Observación / sustento"
                            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                resolverPerfil(p.id, 'Aprobado', obsPerfil[p.id] ?? 'Aprobado por administrador.')
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Aprobar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                resolverPerfil(p.id, 'Rechazado', obsPerfil[p.id] ?? 'No cumple acreditación.')
                              }
                              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Rechazar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                resolverPerfil(p.id, 'Suspendido', obsPerfil[p.id] ?? 'Perfil suspendido temporalmente.')
                              }
                              className="rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                            >
                              Suspender
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* MÓDULO 4: USUARIOS */}
            {modulo === 'usuarios' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <h1 className="text-lg font-bold text-slate-900">Consulta y Gestión de Cuentas</h1>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Nombre</th>
                        <th className="px-4 py-3">Rol</th>
                        <th className="px-4 py-3">Correo / Celular</th>
                        <th className="px-4 py-3">Perfiles asociados</th>
                        <th className="px-4 py-3">Registro</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {usuarios.map((u) => {
                        const userPerfs = perfiles.filter((p) => p.usuarioId === u.id);
                        return (
                          <tr key={u.id}>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {u.nombres} {u.apellidos}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  u.rol === 'ADMINISTRADOR'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {u.rol}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {u.correo ?? '—'} {u.celular ? `· ${u.celular}` : ''}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1">
                                {userPerfs.length === 0
                                  ? '—'
                                  : userPerfs.map((p) => (
                                      <span
                                        key={p.id}
                                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px]"
                                      >
                                        {getGrupoMeta(p.grupoCodigo).nombre} ({p.estado})
                                      </span>
                                    ))}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-slate-500">{formatearFecha(u.fechaRegistro)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* MÓDULO 5: APELACIONES */}
            {modulo === 'apelaciones' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <h1 className="text-lg font-bold text-slate-900">Gestión de Apelaciones (Segundas Revisiones)</h1>
                {apelacionesList.length === 0 ? (
                  <p className="text-xs text-slate-500">No hay apelaciones registradas actualmente.</p>
                ) : (
                  <div className="space-y-3">
                    {apelacionesList.map((e) => (
                      <div
                        key={e.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-slate-900">{e.codigoExpediente}</span>
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 font-semibold text-rose-800">
                              {e.apelacion?.estado}
                            </span>
                          </div>
                          <p className="mt-1 font-semibold text-slate-900">{e.asunto}</p>
                          <p className="mt-1 text-slate-600">{e.apelacion?.fundamentos}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedExpId(e.id)}
                          className="rounded-lg bg-rose-600 px-3.5 py-2 font-semibold text-white hover:bg-rose-700"
                        >
                          Evaluar en Expediente
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* MÓDULO 6: REPORTES Y MATRIZ */}
            {modulo === 'reportes' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-bold text-slate-900">
                      Matriz de Seguimiento de Q&R (SSYMA-P03.11-F04) y Exportación
                    </h1>
                    <p className="text-xs text-slate-500">
                      Exporte la matriz filtrada en formato CSV compatible con Excel o imprima el reporte institucional.
                    </p>
                  </div>
                  <div className="no-print flex gap-2">
                    <button
                      type="button"
                      onClick={exportarCsv}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Download className="h-4 w-4" />
                      Exportar Matriz CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Imprimir / PDF
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Código</th>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Grupo</th>
                        <th className="px-3 py-2">Tipo</th>
                        <th className="px-3 py-2">Área Responsable</th>
                        <th className="px-3 py-2">Criticidad</th>
                        <th className="px-3 py-2">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {expedientesFiltrados.map((e) => (
                        <tr key={e.id}>
                          <td className="px-3 py-2 font-mono font-bold">{e.codigoExpediente}</td>
                          <td className="px-3 py-2">{formatearFecha(e.fechaRegistro)}</td>
                          <td className="px-3 py-2">{getGrupoMeta(e.grupoCodigo).nombre}</td>
                          <td className="px-3 py-2">{e.tipoCaso}</td>
                          <td className="px-3 py-2">{e.areaInvolucrada}</td>
                          <td className="px-3 py-2">{e.criticidad ?? 'Pendiente'}</td>
                          <td className="px-3 py-2">{getEstadoMeta(e.estado).nombre}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* MÓDULO 6B: CERRO CORONA 360° (4 MAPAS INTEGRADOS) */}
            {modulo === 'cerro360' && (
              <CerroCorona360Hub
                onAbrirExpedienteEnGestion={(expId) => setSelectedExpId(expId)}
              />
            )}

            {/* MÓDULO 7: CONFIGURACIÓN */}
            {modulo === 'configuracion' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                <div>
                  <h1 className="text-lg font-bold text-slate-900">Parámetros del Sistema</h1>
                  <p className="text-xs text-slate-500">
                    Configure la regla de cálculo de plazos (Sección 19.1), tiempos máximos y áreas responsables.
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Cómputo de plazos (48h, N1, N2, N3)
                    </label>
                    <select
                      value={cfgDraft.tipoCalculoPlazo}
                      onChange={(e) =>
                        setCfgDraft((p) => ({ ...p, tipoCalculoPlazo: e.target.value as 'calendario' | 'habiles' }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="calendario">Días calendario</option>
                      <option value="habiles">Días hábiles (lunes a viernes)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">N1 (días)</label>
                      <input
                        type="number"
                        value={cfgDraft.plazoN1Dias}
                        onChange={(e) => setCfgDraft((p) => ({ ...p, plazoN1Dias: Number(e.target.value) }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">N2 (días)</label>
                      <input
                        type="number"
                        value={cfgDraft.plazoN2Dias}
                        onChange={(e) => setCfgDraft((p) => ({ ...p, plazoN2Dias: Number(e.target.value) }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">N3 (días)</label>
                      <input
                        type="number"
                        value={cfgDraft.plazoN3Dias}
                        onChange={(e) => setCfgDraft((p) => ({ ...p, plazoN3Dias: Number(e.target.value) }))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Catálogo de áreas involucradas</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cfgDraft.areasCatalogo.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs"
                      >
                        {a}
                        <button
                          type="button"
                          onClick={() =>
                            setCfgDraft((p) => ({
                              ...p,
                              areasCatalogo: p.areasCatalogo.filter((item) => item !== a),
                            }))
                          }
                          className="text-rose-600 hover:font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={nuevaArea}
                      onChange={(e) => setNuevaArea(e.target.value)}
                      placeholder="Agregar nueva área responsable"
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!nuevaArea.trim()) return;
                        setCfgDraft((p) => ({
                          ...p,
                          areasCatalogo: [...p.areasCatalogo, nuevaArea.trim()],
                        }));
                        setNuevaArea('');
                      }}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                    >
                      Añadir área
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Integración con Supabase (PostgreSQL + Auth + RLS)</p>
                  <p className="mt-1">
                    Estado actual: <strong>{isSupabaseConfigured ? 'Conectado' : 'Pendiente de credenciales (.env)'}</strong>.
                    Ejecute el script <code className="rounded bg-white px-1.5 py-0.5">supabase/001_schema_and_seed.sql</code> en el
                    SQL Editor de su proyecto Supabase y configure <code className="rounded bg-white px-1.5 py-0.5">VITE_SUPABASE_URL</code> y{' '}
                    <code className="rounded bg-white px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code>.
                  </p>
                </div>

                {cfgSaved && (
                  <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    Parámetros guardados correctamente.
                  </div>
                )}

                <div className="flex flex-wrap justify-between gap-3">
                  <button
                    type="button"
                    onClick={resetearDemo}
                    className="rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Restablecer datos demo iniciales
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      actualizarConfiguracion(cfgDraft);
                      setCfgSaved(true);
                      setTimeout(() => setCfgSaved(false), 3000);
                    }}
                    className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Guardar Configuración
                  </button>
                </div>
              </div>
            )}

            {/* MÓDULO 8: AUDITORÍA */}
            {modulo === 'auditoria' && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <h1 className="text-lg font-bold text-slate-900">Registro de Auditoría del Sistema</h1>
                <div className="space-y-2">
                  {auditoria.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="rounded bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                          {a.modulo}
                        </span>{' '}
                        <span className="font-bold text-slate-900">{a.accion}</span>
                        <p className="mt-1 text-slate-600">{a.detalle}</p>
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <p className="font-medium text-slate-700">{a.actor}</p>
                        <p>{formatearFechaHora(a.fechaAccion)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
