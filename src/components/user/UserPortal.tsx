import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  FilePlus2,
  FolderOpen,
  GitBranch,
  Scale,
  Shield,
  UserCheck,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { GRUPOS_INTERES, getGrupoMeta } from '../../data/catalogs';
import { useAppStore } from '../../store/useAppStore';
import type { GrupoInteresCodigo } from '../../types/domain';
import { formatearFecha, formatearFechaHora } from '../../utils/deadlines';
import { EvidenciasViewer } from '../common/EvidenciasViewer';
import { FlujogramaOficialSSYMA } from '../common/FlujogramaOficialSSYMA';
import {
  CriticidadBadge,
  EstadoBadge,
  FlujogramaResumen,
  PerfilEstadoBadge,
  PlazoBadge,
} from '../common/StatusBadges';
import { CasoFormPorGrupo } from './CasoFormPorGrupo';

type UserTab = 'expedientes' | 'nuevo' | 'perfiles' | 'notificaciones' | 'flujograma';

export const UserPortal: React.FC = () => {
  const {
    currentUser,
    perfiles,
    expedientes,
    notificaciones,
    solicitarPerfil,
    registrarConformidad,
    solicitarApelacion,
    marcarNotificacionLeida,
  } = useAppStore();

  const [tab, setTab] = useState<UserTab>('expedientes');
  const [selectedExpId, setSelectedExpId] = useState<string | null>(null);

  // Solicitar nuevo perfil
  const [nuevoGrupo, setNuevoGrupo] = useState<GrupoInteresCodigo>('COMUNIDAD');
  const [acreditacion, setAcreditacion] = useState<Record<string, string>>({});
  const [perfilMsg, setPerfilMsg] = useState<{ tipo: 'ok' | 'err'; texto: string } | null>(null);

  // Apelación
  const [showApelacionBox, setShowApelacionBox] = useState(false);
  const [fundamentos, setFundamentos] = useState('');
  const [docExtra, setDocExtra] = useState('');

  if (!currentUser) return null;

  const misPerfiles = useMemo(
    () => perfiles.filter((p) => p.usuarioId === currentUser.id),
    [perfiles, currentUser.id]
  );

  const misExpedientes = useMemo(
    () => expedientes.filter((e) => e.usuarioId === currentUser.id),
    [expedientes, currentUser.id]
  );

  const misNotificaciones = useMemo(
    () => notificaciones.filter((n) => n.usuarioId === currentUser.id),
    [notificaciones, currentUser.id]
  );

  const unreadCount = misNotificaciones.filter((n) => !n.leida).length;
  const selectedExp = misExpedientes.find((e) => e.id === selectedExpId) ?? misExpedientes[0] ?? null;

  const grupoNuevoMeta = getGrupoMeta(nuevoGrupo);

  const handleSolicitarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setPerfilMsg(null);
    for (const campo of grupoNuevoMeta.camposAcreditacion) {
      if (campo.required && !acreditacion[campo.key]?.trim()) {
        setPerfilMsg({ tipo: 'err', texto: `Complete el campo "${campo.label}".` });
        return;
      }
    }
    const res = await solicitarPerfil(currentUser.id, nuevoGrupo, acreditacion);
    if (!res.ok) {
      setPerfilMsg({ tipo: 'err', texto: res.error ?? 'No se pudo solicitar el perfil.' });
      return;
    }
    setPerfilMsg({
      tipo: 'ok',
      texto: `Solicitud enviada para "${grupoNuevoMeta.nombre}". Queda pendiente de aprobación por el Administrador.`,
    });
    setAcreditacion({});
  };

  return (
    <div className="space-y-6">
      {/* Header del Usuario */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Portal Personal · Comunidad Conectada
            </p>
            <h1 className="mt-0.5 text-xl font-bold text-slate-900">
              Bienvenido(a), {currentUser.nombres} {currentUser.apellidos}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {misPerfiles.length === 0 ? (
                <span className="text-xs text-slate-500">Sin perfiles solicitados aún</span>
              ) : (
                misPerfiles.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                  >
                    <span className="font-semibold text-slate-800">{getGrupoMeta(p.grupoCodigo).nombre}:</span>
                    <PerfilEstadoBadge estado={p.estado} />
                  </span>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTab('nuevo')}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            <FilePlus2 className="h-4 w-4" />
            Presentar Caso
          </button>
        </div>

        {/* Sub-navegación */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {[
            { id: 'expedientes', label: `Mis Expedientes (${misExpedientes.length})`, icon: <FolderOpen className="h-4 w-4" /> },
            { id: 'nuevo', label: 'Presentar Solicitud / Q&R', icon: <FilePlus2 className="h-4 w-4" /> },
            { id: 'perfiles', label: `Mis Perfiles (${misPerfiles.length})`, icon: <UserCheck className="h-4 w-4" /> },
            {
              id: 'notificaciones',
              label: `Notificaciones${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
              icon: <Bell className="h-4 w-4" />,
            },
            {
              id: 'flujograma',
              label: 'Flujograma SSYMA-P03.11',
              icon: <GitBranch className="h-4 w-4" />,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as UserTab)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido por Tab */}
      {tab === 'nuevo' && (
        <CasoFormPorGrupo
          modoInicial="identificada"
          onSuccess={(exp) => {
            setSelectedExpId(exp.id);
          }}
          onCancelar={() => setTab('expedientes')}
        />
      )}

      {tab === 'expedientes' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Lista de expedientes */}
          <div className="space-y-3 lg:col-span-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Expedientes Registrados
            </h2>
            {misExpedientes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">Aún no ha presentado expedientes</p>
                <p className="mt-1 text-xs text-slate-500">
                  Verifique que su perfil de grupo esté aprobado y registre su primera solicitud, queja o reclamo.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('nuevo')}
                  className="mt-4 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Registrar primer caso
                </button>
              </div>
            ) : (
              misExpedientes.map((exp) => {
                const active = selectedExp?.id === exp.id;
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => {
                      setSelectedExpId(exp.id);
                      setShowApelacionBox(false);
                    }}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-amber-500 bg-white shadow-sm ring-2 ring-amber-400/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{exp.codigoExpediente}</span>
                      <EstadoBadge estado={exp.estado} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900">{exp.asunto}</p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span>
                        {getGrupoMeta(exp.grupoCodigo).nombre} · {exp.tipoCaso}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                        Ver detalle <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Detalle del expediente */}
          <div className="lg:col-span-7">
            {selectedExp ? (
              <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {selectedExp.codigoExpediente}
                      </span>
                      <EstadoBadge estado={selectedExp.estado} />
                      {selectedExp.criticidad && <CriticidadBadge criticidad={selectedExp.criticidad} />}
                      <PlazoBadge expediente={selectedExp} />
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{selectedExp.asunto}</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Grupo: <strong>{getGrupoMeta(selectedExp.grupoCodigo).nombre}</strong> · Tipo:{' '}
                      <strong>{selectedExp.tipoCaso}</strong> · Presentado: {formatearFecha(selectedExp.fechaRegistro)}
                    </p>
                  </div>
                </div>

                <FlujogramaResumen
                  etapaActual={selectedExp.etapaActual}
                  estado={selectedExp.estado}
                />

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-700 space-y-1.5">
                  <p>
                    <strong>Descripción:</strong> {selectedExp.descripcion}
                  </p>
                  <p>
                    <strong>Lugar / Comunidad:</strong> {selectedExp.lugarComunidad} ·{' '}
                    <strong>Área asignada:</strong> {selectedExp.areaInvolucrada}
                  </p>
                </div>

                {/* Evidencias adjuntas */}
                <div>
                  <h4 className="mb-2 text-sm font-bold text-slate-900">
                    Evidencias y Documentos Adjuntos ({selectedExp.evidencias.length})
                  </h4>
                  <EvidenciasViewer
                    evidencias={selectedExp.evidencias}
                    emptyText="No se adjuntaron evidencias en este expediente."
                  />
                </div>

                {/* Respuestas */}
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Respuestas y Documentos de Cierre</h4>
                  {selectedExp.respuestas.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-500">Aún no se han emitido respuestas oficiales.</p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {selectedExp.respuestas.map((r) => (
                        <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{r.asunto}</span>
                            <span className="text-[11px] text-slate-500">{formatearFechaHora(r.fechaEmision)}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-700">{r.contenido}</p>
                          {r.constanciaRecepcionCodigo && (
                            <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
                              Constancia: {r.constanciaRecepcionCodigo}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Conformidad y Apelación */}
                {selectedExp.estado === 'PENDIENTE_CONFORMIDAD' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="flex items-start gap-2.5">
                      <Scale className="mt-0.5 h-5 w-5 text-amber-700" />
                      <div className="flex-1">
                        <p className="text-sm font-bold text-amber-950">¿Está conforme con la respuesta recibida?</p>
                        <p className="mt-1 text-xs text-amber-900">
                          Puede confirmar su conformidad para cerrar el expediente o presentar una apelación formal.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => registrarConformidad(selectedExp.id, true)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Aceptar y Cerrar Caso
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowApelacionBox((v) => !v)}
                            className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            No estoy conforme · Solicitar Apelación
                          </button>
                        </div>

                        {showApelacionBox && (
                          <div className="mt-3 space-y-2 border-t border-amber-200 pt-3">
                            <textarea
                              rows={3}
                              value={fundamentos}
                              onChange={(e) => setFundamentos(e.target.value)}
                              placeholder="Describa los fundamentos de su disconformidad para segunda revisión..."
                              className="w-full rounded-lg border border-amber-300 bg-white p-2.5 text-xs"
                            />
                            <input
                              type="text"
                              value={docExtra}
                              onChange={(e) => setDocExtra(e.target.value)}
                              placeholder="Referencia de documentación adicional (opcional)"
                              className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!fundamentos.trim()) return;
                                solicitarApelacion(
                                  selectedExp.id,
                                  fundamentos.trim(),
                                  docExtra.trim() ? [docExtra.trim()] : []
                                );
                                setShowApelacionBox(false);
                                setFundamentos('');
                                setDocExtra('');
                              }}
                              className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                            >
                              Registrar Apelación Formal
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {selectedExp.apelacion && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs">
                    <p className="font-bold text-rose-900">
                      Apelación en curso · Estado: {selectedExp.apelacion.estado}
                    </p>
                    <p className="mt-1 text-rose-800">
                      <strong>Fundamentos:</strong> {selectedExp.apelacion.fundamentos}
                    </p>
                    {selectedExp.apelacion.decision && (
                      <p className="mt-1 font-semibold text-slate-900">
                        Decisión final: {selectedExp.apelacion.decision} — {selectedExp.apelacion.informeFinal}
                      </p>
                    )}
                  </div>
                )}

                {/* Historial de seguimiento */}
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Historial de Seguimiento</h4>
                  <div className="mt-2 space-y-2">
                    {selectedExp.historialEstados.map((h) => (
                      <div key={h.id} className="flex items-start gap-3 text-xs">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <div>
                          <span className="font-semibold text-slate-800">{h.estadoNuevo}</span>
                          <span className="text-slate-400"> · {formatearFechaHora(h.fechaCambio)}</span>
                          <p className="text-slate-600">{h.comentario}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
                Seleccione un expediente de la lista para ver su flujograma y seguimiento.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'perfiles' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Mis Perfiles Solicitados</h2>
            <p className="mt-1 text-xs text-slate-500">
              Un usuario puede tener múltiples perfiles de grupos de interés. Solo los perfiles{' '}
              <strong>Aprobados</strong> habilitan el envío de casos identificados.
            </p>
            <div className="mt-4 space-y-3">
              {misPerfiles.map((p) => (
                <div key={p.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {getGrupoMeta(p.grupoCodigo).nombre}
                    </span>
                    <PerfilEstadoBadge estado={p.estado} />
                  </div>
                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    {Object.entries(p.datosAcreditacion).map(([k, v]) => (
                      <p key={k}>
                        <span className="font-medium capitalize text-slate-700">{k}:</span> {v}
                      </p>
                    ))}
                    {p.observacionAdmin && (
                      <p className="mt-1 rounded bg-slate-50 p-2 text-slate-700">
                        <strong>Obs. Administrador:</strong> {p.observacionAdmin}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSolicitarPerfil}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">Solicitar Nuevo Perfil de Grupo de Interés</h2>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Grupo de interés</label>
              <select
                value={nuevoGrupo}
                onChange={(e) => {
                  setNuevoGrupo(e.target.value as GrupoInteresCodigo);
                  setAcreditacion({});
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {GRUPOS_INTERES.map((g) => (
                  <option key={g.codigo} value={g.codigo}>
                    {g.nombre}
                  </option>
                ))}
              </select>
            </div>

            {grupoNuevoMeta.camposAcreditacion.map((campo) => (
              <div key={campo.key}>
                <label className="block text-xs font-semibold text-slate-700">
                  {campo.label} {campo.required && <span className="text-rose-600">*</span>}
                </label>
                {campo.type === 'select' ? (
                  <select
                    value={acreditacion[campo.key] ?? ''}
                    onChange={(e) => setAcreditacion((p) => ({ ...p, [campo.key]: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">{campo.placeholder}</option>
                    {campo.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={acreditacion[campo.key] ?? ''}
                    onChange={(e) => setAcreditacion((p) => ({ ...p, [campo.key]: e.target.value }))}
                    placeholder={campo.placeholder}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                )}
              </div>
            ))}

            {perfilMsg && (
              <div
                className={`rounded-lg p-3 text-xs ${
                  perfilMsg.tipo === 'ok'
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border border-rose-200 bg-rose-50 text-rose-800'
                }`}
              >
                {perfilMsg.texto}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Enviar Solicitud de Perfil
            </button>
          </form>
        </div>
      )}

      {tab === 'flujograma' && (
        <FlujogramaOficialSSYMA etapaActiva={selectedExp?.etapaActual} />
      )}

      {tab === 'notificaciones' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Centro de Notificaciones</h2>
          <div className="mt-4 space-y-2">
            {misNotificaciones.length === 0 ? (
              <p className="text-xs text-slate-500">Sin notificaciones registradas.</p>
            ) : (
              misNotificaciones.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs ${
                    n.leida ? 'border-slate-200 bg-white' : 'border-amber-200 bg-amber-50/50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{n.evento}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] uppercase text-slate-600">
                        {n.canal}
                      </span>
                      <span className="text-slate-400">{formatearFechaHora(n.fechaEnvio)}</span>
                    </div>
                    <p className="mt-1 text-slate-700">{n.mensaje}</p>
                  </div>
                  {!n.leida && (
                    <button
                      type="button"
                      onClick={() => marcarNotificacionLeida(n.id)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Marcar leída
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
