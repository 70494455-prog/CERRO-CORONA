import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  Languages,
  Paperclip,
  Phone,
  Plus,
  Scale,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  ESTADOS_EXPEDIENTE,
  NIVELES_CRITICIDAD,
  TIPOS_CASO,
  getGrupoMeta,
} from '../../data/catalogs';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppStore } from '../../store/useAppStore';
import type {
  ActividadPlan,
  EstadoExpedienteCodigo,
  Expediente,
  NivelCriticidadCodigo,
  TipoCasoCodigo,
} from '../../types/domain';
import { calcularEstadoPlazo, formatearFecha, formatearFechaHora } from '../../utils/deadlines';
import { EvidenciasViewer } from '../common/EvidenciasViewer';
import { CriticidadBadge, EstadoBadge, FlujogramaResumen, PlazoBadge } from '../common/StatusBadges';

interface Props {
  expediente: Expediente;
  onBack: () => void;
}

type DetailTab = 'etapa1' | 'etapa2' | 'plan' | 'respuestas' | 'historial';

export const AdminExpedienteDetail: React.FC<Props> = ({ expediente, onBack }) => {
  const {
    config,
    actualizarEtapa1,
    registrarInvestigacionYCriticidad,
    guardarPlanAccion,
    actualizarEstadoActividad,
    emitirRespuesta,
    ampliarPlazo,
    cambiarEstadoExpediente,
    agregarEvidencia,
    resolverApelacion,
  } = useAppStore();

  const { translateViaApi } = useLanguage();
  const [descTraducida, setDescTraducida] = useState<string | null>(null);
  const [traduciendoDesc, setTraduciendoDesc] = useState(false);

  const [tab, setTab] = useState<DetailTab>(
    expediente.etapaActual === 1 ? 'etapa1' : expediente.etapaActual === 2 ? 'etapa2' : 'plan'
  );

  // Etapa 1
  const [tipoCaso, setTipoCaso] = useState<TipoCasoCodigo>(expediente.tipoCaso);
  const [area, setArea] = useState(expediente.areaInvolucrada);
  const [responsable, setResponsable] = useState(expediente.responsableAsignado ?? 'Jefatura de Relaciones Comunitarias');
  const [esQR, setEsQR] = useState(true);
  const [enviarAcuse, setEnviarAcuse] = useState(true);
  const [comentarioE1, setComentarioE1] = useState('');

  // Etapa 2
  const [criticidad, setCriticidad] = useState<NivelCriticidadCodigo>(expediente.criticidad ?? 'N2');
  const [evaluacionConjunta, setEvaluacionConjunta] = useState(
    expediente.investigacion?.evaluacionConjunta ?? ''
  );
  const [hallazgos, setHallazgos] = useState(expediente.investigacion?.hallazgos ?? '');
  const [reunionCoord, setReunionCoord] = useState(expediente.investigacion?.reunionCoordinada ?? '');

  // Plan de Acción
  const [resumenPlan, setResumenPlan] = useState(expediente.planAccion?.resumen ?? '');
  const [propuestaSolucion, setPropuestaSolucion] = useState(
    expediente.planAccion?.propuestaSolucion ?? ''
  );
  const [actividades, setActividades] = useState<ActividadPlan[]>(
    expediente.planAccion?.actividades ?? []
  );
  const [nuevaAct, setNuevaAct] = useState({
    actividad: '',
    descripcion: '',
    areaResponsable: expediente.areaInvolucrada,
    responsableAsignado: expediente.responsableAsignado ?? '',
    fechaInicio: new Date().toISOString().slice(0, 10),
    fechaLimite: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  });

  // Ampliación de plazo
  const [diasAmp, setDiasAmp] = useState(5);
  const [justifAmp, setJustifAmp] = useState('');

  // Respuesta
  const [respAsunto, setRespAsunto] = useState('');
  const [respContenido, setRespContenido] = useState('');
  const [revLegal, setRevLegal] = useState(false);
  const [solicitarConformidad, setSolicitarConformidad] = useState(true);

  // Estado manual
  const [estadoManual, setEstadoManual] = useState<EstadoExpedienteCodigo>(expediente.estado);
  const [comentarioManual, setComentarioManual] = useState('');

  // Apelación
  const [apelEstado, setApelEstado] = useState<'En evaluación' | 'Procedente' | 'Improcedente' | 'Resuelta'>(
    expediente.apelacion?.estado && expediente.apelacion.estado !== 'Registrada'
      ? expediente.apelacion.estado
      : 'En evaluación'
  );
  const [comiteConvocado, setComiteConvocado] = useState(expediente.apelacion?.comiteConvocado ?? true);
  const [areasConvocadas, setAreasConvocadas] = useState(
    expediente.apelacion?.areasConvocadas ?? 'Gestión Social, Legal, Área Operativa'
  );
  const [analisisApel, setAnalisisApel] = useState(expediente.apelacion?.analisis ?? '');
  const [decisionApel, setDecisionApel] = useState<'Fundada' | 'Infundada' | 'Parcialmente fundada'>(
    expediente.apelacion?.decision ?? 'Parcialmente fundada'
  );
  const [informeApel, setInformeApel] = useState(expediente.apelacion?.informeFinal ?? '');

  const [feedback, setFeedback] = useState<string | null>(null);
  const plazoInfo = calcularEstadoPlazo(expediente);

  const notifySaved = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al listado de expedientes
        </button>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-base font-bold text-slate-900">
                {expediente.codigoExpediente}
              </span>
              <EstadoBadge estado={expediente.estado} />
              <CriticidadBadge criticidad={expediente.criticidad} />
              <PlazoBadge expediente={expediente} />
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {expediente.fichaCodigo}
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">{expediente.asunto}</h2>
            <p className="mt-1 text-xs text-slate-500">
              Solicitante: <strong>{expediente.solicitanteNombrePublico}</strong> ({expediente.modalidad}) ·
              Grupo: <strong>{getGrupoMeta(expediente.grupoCodigo).nombre}</strong> · Lugar:{' '}
              <strong>{expediente.lugarComunidad}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
            <p className="text-slate-500">
              Días transcurridos: <strong className="text-slate-900">{plazoInfo.diasTranscurridos} d</strong>
            </p>
            <p className="text-slate-500">
              Fecha límite actual: <strong className="text-slate-900">{formatearFecha(plazoInfo.fechaObjetivo)}</strong>
            </p>
          </div>
        </div>

        {/* Descripción y datos específicos del grupo */}
        <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4 md:grid-cols-2">
          <div className="text-xs text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-900">Descripción del caso</p>
              <button
                type="button"
                disabled={traduciendoDesc}
                onClick={async () => {
                  if (descTraducida) {
                    setDescTraducida(null);
                    return;
                  }
                  setTraduciendoDesc(true);
                  const r = await translateViaApi(expediente.descripcion, 'qu', 'es');
                  if (r.ok && r.translatedText) setDescTraducida(r.translatedText);
                  setTraduciendoDesc(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
              >
                <Languages className="h-3 w-3" />
                {traduciendoDesc ? 'Traduciendo...' : descTraducida ? 'Ver original' : 'Traducir (QU → ES)'}
              </button>
            </div>
            <p className="mt-1 leading-relaxed">{descTraducida ?? expediente.descripcion}</p>
            <p className="mt-2 text-slate-500">
              Fecha acontecimiento: <strong>{expediente.fechaAcontecimiento}</strong>
            </p>
          </div>
          <div className="text-xs text-slate-700">
            <p className="font-semibold text-slate-900">
              Datos específicos ({getGrupoMeta(expediente.grupoCodigo).nombre})
            </p>
            <div className="mt-1.5 space-y-1">
              {(expediente.datosEspecificosGrupo.medioComunicacion ||
                expediente.datosEspecificosGrupo.datoContactoComunicacion ||
                expediente.contactoOpcionalAnonimo) && (
                <div className="mb-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-950">
                  <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-semibold">
                      Medio preferido: {expediente.datosEspecificosGrupo.medioComunicacion || 'Contacto directo'}
                    </p>
                    <p>
                      Contacto:{' '}
                      <strong>
                        {expediente.datosEspecificosGrupo.datoContactoComunicacion ||
                          expediente.contactoOpcionalAnonimo ||
                          'Portal web'}
                      </strong>
                      {expediente.datosEspecificosGrupo.horarioContactoPreferido
                        ? ` · ${expediente.datosEspecificosGrupo.horarioContactoPreferido}`
                        : ''}
                    </p>
                  </div>
                </div>
              )}
              {Object.entries(expediente.datosEspecificosGrupo).map(([k, v]) => (
                <p key={k}>
                  <span className="font-medium capitalize text-slate-600">{k}:</span> {v}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <FlujogramaResumen
            etapaActual={expediente.etapaActual}
            estado={expediente.estado}
            modoDetallado
          />
        </div>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {feedback}
        </div>
      )}

      {/* Pestañas de Gestión */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'etapa1', label: 'Etapa 1: Clasificación y Asignación (48h)' },
          { id: 'etapa2', label: 'Etapa 2: Investigación y Criticidad (48h)' },
          { id: 'plan', label: 'Plan de Acción y Plazos (Etapa 3)' },
          { id: 'respuestas', label: 'Evidencias, Respuestas y Cierre' },
          { id: 'historial', label: `Historial y Apelaciones${expediente.apelacion ? ' (!)' : ''}` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as DetailTab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ETAPA 1 */}
      {tab === 'etapa1' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">
            Etapa 1: Atención, Clasificación y Derivación (Máx. 48 horas)
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Tipo de caso</label>
              <select
                value={tipoCaso}
                onChange={(e) => setTipoCaso(e.target.value as TipoCasoCodigo)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {TIPOS_CASO.map((t) => (
                  <option key={t.codigo} value={t.codigo}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Área involucrada</label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {config.areasCatalogo.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Responsable asignado</label>
              <input
                type="text"
                value={responsable}
                onChange={(e) => setResponsable(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-col justify-end gap-2 text-xs">
              <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                <input type="checkbox" checked={esQR} onChange={(e) => setEsQR(e.target.checked)} />
                Corresponde a Queja o Reclamo (Ficha SSOMA-P03.11-F04)
              </label>
              <label className="inline-flex items-center gap-2 font-medium text-slate-700">
                <input type="checkbox" checked={enviarAcuse} onChange={(e) => setEnviarAcuse(e.target.checked)} />
                Enviar acuse de recibo automático al interesado
              </label>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Observación de recepción</label>
              <input
                type="text"
                value={comentarioE1}
                onChange={(e) => setComentarioE1(e.target.value)}
                placeholder="Ej. Reunión inicial coordinada con el área técnica"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                actualizarEtapa1(expediente.id, {
                  tipoCaso,
                  areaInvolucrada: area,
                  responsableAsignado: responsable,
                  esQuejaOReclamo: esQR,
                  enviarAcuse,
                  comentario: comentarioE1,
                });
                notifySaved('Etapa 1 registrada y expediente derivado a Etapa 2.');
                setTab('etapa2');
              }}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Guardar Etapa 1 y Pasar a Investigación
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: ETAPA 2 */}
      {tab === 'etapa2' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <h3 className="text-base font-bold text-slate-900">
            Etapa 2: Investigación y Nivel de Criticidad (Máx. 48 horas)
          </h3>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Asignar Nivel de Criticidad (calcula automáticamente la fecha límite)
            </label>
            <div className="grid gap-3 md:grid-cols-3">
              {(['N1', 'N2', 'N3'] as NivelCriticidadCodigo[]).map((cod) => {
                const n = NIVELES_CRITICIDAD[cod];
                const active = criticidad === cod;
                return (
                  <button
                    key={cod}
                    type="button"
                    onClick={() => setCriticidad(cod)}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      active ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-400/40' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">
                        {n.codigo} · {n.nombre}
                      </span>
                      <ShieldAlert className="h-4 w-4 text-amber-600" />
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{n.descripcion}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Evaluación conjunta del caso</label>
              <textarea
                rows={3}
                value={evaluacionConjunta}
                onChange={(e) => setEvaluacionConjunta(e.target.value)}
                placeholder="Detalle de la evaluación con el área técnica y Gestión Social..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Hallazgos y documentación</label>
              <textarea
                rows={3}
                value={hallazgos}
                onChange={(e) => setHallazgos(e.target.value)}
                placeholder="Resultados de inspección en campo, registros o entrevistas..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Reunión / Acta coordinada</label>
              <input
                type="text"
                value={reunionCoord}
                onChange={(e) => setReunionCoord(e.target.value)}
                placeholder="Ej. Reunión técnica del 07/12 con Superintendencia Ambiental"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                registrarInvestigacionYCriticidad(expediente.id, {
                  criticidad,
                  evaluacionConjunta: evaluacionConjunta || 'Evaluación conjunta registrada.',
                  hallazgos: hallazgos || 'Información recopilada en expediente.',
                  reunionCoordinada: reunionCoord,
                });
                notifySaved(`Investigación guardada y criticidad ${criticidad} asignada.`);
                setTab('plan');
              }}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Guardar Investigación y Calcular Plazo
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: PLAN DE ACCIÓN Y PLAZOS */}
      {tab === 'plan' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900">Plan de Acción del Expediente</h3>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Resumen del Plan de Acción</label>
                <input
                  type="text"
                  value={resumenPlan}
                  onChange={(e) => setResumenPlan(e.target.value)}
                  placeholder="Objetivo general de las medidas correctivas o preventivas"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Propuesta de solución al reclamante</label>
                <input
                  type="text"
                  value={propuestaSolucion}
                  onChange={(e) => setPropuestaSolucion(e.target.value)}
                  placeholder="Compromiso concreto a comunicar"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {/* Lista de actividades */}
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Actividades del Plan ({actividades.length})
              </p>
              {actividades.map((act) => (
                <div
                  key={act.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">{act.actividad}</p>
                    <p className="text-slate-600">{act.descripcion}</p>
                    <p className="mt-1 text-slate-500">
                      {act.areaResponsable} · Resp.: <strong>{act.responsableAsignado}</strong> ·{' '}
                      {act.fechaInicio} → {act.fechaLimite}
                    </p>
                  </div>
                  <select
                    value={act.estadoEjecucion}
                    onChange={(e) => {
                      const val = e.target.value as ActividadPlan['estadoEjecucion'];
                      setActividades((prev) =>
                        prev.map((a) => (a.id === act.id ? { ...a, estadoEjecucion: val } : a))
                      );
                      actualizarEstadoActividad(expediente.id, act.id, val);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-800"
                  >
                    <option value="Pendiente">Pendiente</option>
                    <option value="En progreso">En progreso</option>
                    <option value="Completada">Completada</option>
                    <option value="Observada">Observada</option>
                  </select>
                </div>
              ))}
            </div>

            {/* Agregar nueva actividad */}
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3">
              <p className="text-xs font-bold text-slate-800">Agregar actividad al plan</p>
              <div className="grid gap-3 md:grid-cols-3">
                <input
                  type="text"
                  value={nuevaAct.actividad}
                  onChange={(e) => setNuevaAct((p) => ({ ...p, actividad: e.target.value }))}
                  placeholder="Nombre de la actividad"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={nuevaAct.responsableAsignado}
                  onChange={(e) => setNuevaAct((p) => ({ ...p, responsableAsignado: e.target.value }))}
                  placeholder="Responsable asignado"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <select
                  value={nuevaAct.areaResponsable}
                  onChange={(e) => setNuevaAct((p) => ({ ...p, areaResponsable: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  {config.areasCatalogo.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={nuevaAct.descripcion}
                  onChange={(e) => setNuevaAct((p) => ({ ...p, descripcion: e.target.value }))}
                  placeholder="Descripción breve"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <input
                  type="date"
                  value={nuevaAct.fechaInicio}
                  onChange={(e) => setNuevaAct((p) => ({ ...p, fechaInicio: e.target.value }))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="date"
                    value={nuevaAct.fechaLimite}
                    onChange={(e) => setNuevaAct((p) => ({ ...p, fechaLimite: e.target.value }))}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nuevaAct.actividad.trim()) return;
                      setActividades((prev) => [
                        ...prev,
                        {
                          id: `act-${Date.now()}`,
                          actividad: nuevaAct.actividad,
                          descripcion: nuevaAct.descripcion || 'Ejecución operativa',
                          areaResponsable: nuevaAct.areaResponsable,
                          responsableAsignado: nuevaAct.responsableAsignado || 'Responsable de área',
                          fechaInicio: nuevaAct.fechaInicio,
                          fechaLimite: nuevaAct.fechaLimite,
                          estadoEjecucion: 'Pendiente',
                        },
                      ]);
                      setNuevaAct((p) => ({ ...p, actividad: '', descripcion: '' }));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Añadir
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  guardarPlanAccion(expediente.id, {
                    resumen: resumenPlan || 'Plan de acción en ejecución',
                    propuestaSolucion,
                    actividades,
                  });
                  notifySaved('Plan de acción guardado y puesto en ejecución (Etapa 3).');
                }}
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Guardar Plan de Acción y Ejecutar
              </button>
            </div>
          </div>

          {/* Ampliación de Plazo */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-amber-600" />
              <h4 className="text-sm font-bold text-slate-900">Ampliación de Plazo de Atención</h4>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              <input
                type="number"
                min={1}
                max={60}
                value={diasAmp}
                onChange={(e) => setDiasAmp(Number(e.target.value))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={justifAmp}
                onChange={(e) => setJustifAmp(e.target.value)}
                placeholder="Justificación técnica o de fuerza mayor (se notificará al reclamante)"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:col-span-2"
              />
              <button
                type="button"
                onClick={() => {
                  if (!justifAmp.trim()) return;
                  ampliarPlazo(expediente.id, diasAmp, justifAmp.trim());
                  setJustifAmp('');
                  notifySaved(`Plazo ampliado en +${diasAmp} días y notificado al reclamante.`);
                }}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Registrar Ampliación
              </button>
            </div>
            {expediente.ampliacionesPlazo.length > 0 && (
              <div className="space-y-1 pt-2 text-xs text-slate-600">
                {expediente.ampliacionesPlazo.map((a) => (
                  <p key={a.id}>
                    • {formatearFecha(a.fechaLimiteAnterior)} → <strong>{formatearFecha(a.fechaLimiteNueva)}</strong>:{' '}
                    {a.justificacion}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: EVIDENCIAS, RESPUESTAS Y CIERRE */}
      {tab === 'respuestas' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Send className="h-5 w-5 text-amber-600" />
              <h3 className="text-base font-bold text-slate-900">Emitir Carta / Respuesta Oficial</h3>
            </div>
            <input
              type="text"
              value={respAsunto}
              onChange={(e) => setRespAsunto(e.target.value)}
              placeholder="Asunto de la respuesta oficial"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              value={respContenido}
              onChange={(e) => setRespContenido(e.target.value)}
              placeholder="Detalle de la solución adoptada, conclusiones y compromisos..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm"
            />
            <div className="space-y-2 text-xs text-slate-700">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={revLegal} onChange={(e) => setRevLegal(e.target.checked)} />
                Incluye revisión legal previa (cuando corresponda)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={solicitarConformidad}
                  onChange={(e) => setSolicitarConformidad(e.target.checked)}
                />
                Pasar a estado "Pendiente de conformidad" del reclamante
              </label>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!respAsunto.trim() || !respContenido.trim()) return;
                emitirRespuesta(expediente.id, {
                  etapa: 3,
                  asunto: respAsunto.trim(),
                  contenido: respContenido.trim(),
                  revisionLegalAplicada: revLegal,
                  solicitarConformidad,
                });
                setRespAsunto('');
                setRespContenido('');
                notifySaved('Respuesta emitida y constancia de recepción generada.');
              }}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Emitir Respuesta y Notificar
            </button>
          </div>

          <div className="space-y-5">
            {/* Evidencias */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-slate-600" />
                  <h4 className="text-sm font-bold text-slate-900">Evidencias y Actas ({expediente.evidencias.length})</h4>
                </div>
                <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  + Adjuntar acta/evidencia
                  <input
                    type="file"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const esFoto = f.type.startsWith('image/');
                      const tamanoTexto = `${Math.max(1, Math.round(f.size / 1024))} KB`;
                      const res = await agregarEvidencia(expediente.id, {
                        tipo: esFoto ? 'fotografia' : 'acta',
                        nombreArchivo: f.name,
                        tamanoTexto,
                        origen: 'administrador',
                        file: f,
                      });
                      notifySaved(
                        res.ok
                          ? 'Evidencia subida y guardada en el expediente.'
                          : res.error ?? 'Error al guardar evidencia.'
                      );
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <EvidenciasViewer evidencias={expediente.evidencias} />
            </div>

            {/* Control directo de estado */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-emerald-600" />
                <h4 className="text-sm font-bold text-slate-900">Cambio de Estado / Cierre o Archivo</h4>
              </div>
              <select
                value={estadoManual}
                onChange={(e) => setEstadoManual(e.target.value as EstadoExpedienteCodigo)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {ESTADOS_EXPEDIENTE.map((est) => (
                  <option key={est.codigo} value={est.codigo}>
                    {est.orden}. {est.nombre} (Etapa {est.etapa})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={comentarioManual}
                onChange={(e) => setComentarioManual(e.target.value)}
                placeholder="Motivo del cambio de estado o cierre"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  cambiarEstadoExpediente(expediente.id, estadoManual, comentarioManual);
                  setComentarioManual('');
                  notifySaved(`Estado actualizado a ${estadoManual}.`);
                }}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                Actualizar Estado del Expediente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HISTORIAL Y APELACIÓN */}
      {tab === 'historial' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Historial Completo de Estados</h3>
            <div className="mt-4 space-y-3">
              {expediente.historialEstados.map((h) => (
                <div key={h.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {h.estadoAnterior ? `${h.estadoAnterior} → ` : ''}
                      {h.estadoNuevo}
                    </span>
                    <span className="text-slate-400">{formatearFechaHora(h.fechaCambio)}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{h.comentario}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Actor: {h.actor}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-rose-600" />
              <h3 className="text-base font-bold text-slate-900">Gestión de Apelación (Segunda Revisión)</h3>
            </div>
            {!expediente.apelacion ? (
              <p className="text-xs text-slate-500">
                Este expediente no presenta una solicitud de apelación registrada.
              </p>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-900">
                  <p>
                    <strong>Estado actual:</strong> {expediente.apelacion.estado}
                  </p>
                  <p className="mt-1">
                    <strong>Fundamentos:</strong> {expediente.apelacion.fundamentos}
                  </p>
                </div>

                <label className="block font-semibold text-slate-700">Estado de la apelación</label>
                <select
                  value={apelEstado}
                  onChange={(e) => setApelEstado(e.target.value as typeof apelEstado)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="En evaluación">En evaluación</option>
                  <option value="Procedente">Procedente</option>
                  <option value="Improcedente">Improcedente</option>
                  <option value="Resuelta">Resuelta (Emite informe y cierra)</option>
                </select>

                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={comiteConvocado}
                    onChange={(e) => setComiteConvocado(e.target.checked)}
                  />
                  Convocar Comité de Quejas y Reclamos
                </label>

                <input
                  type="text"
                  value={areasConvocadas}
                  onChange={(e) => setAreasConvocadas(e.target.value)}
                  placeholder="Áreas convocadas"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                <textarea
                  rows={3}
                  value={analisisApel}
                  onChange={(e) => setAnalisisApel(e.target.value)}
                  placeholder="Evaluación del plan de acción y evidencias existentes..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />

                {apelEstado === 'Resuelta' && (
                  <>
                    <select
                      value={decisionApel}
                      onChange={(e) => setDecisionApel(e.target.value as typeof decisionApel)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Fundada">Fundada</option>
                      <option value="Parcialmente fundada">Parcialmente fundada</option>
                      <option value="Infundada">Infundada</option>
                    </select>
                    <textarea
                      rows={3}
                      value={informeApel}
                      onChange={(e) => setInformeApel(e.target.value)}
                      placeholder="Informe final y conclusión del expediente..."
                      className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                    />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    resolverApelacion(expediente.id, {
                      estado: apelEstado,
                      comiteConvocado,
                      areasConvocadas,
                      analisis: analisisApel || 'Revisión ejecutada por el Comité.',
                      decision: apelEstado === 'Resuelta' ? decisionApel : undefined,
                      informeFinal: apelEstado === 'Resuelta' ? informeApel : undefined,
                    });
                    notifySaved('Resolución de apelación actualizada.');
                  }}
                  className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Guardar Gestión de Apelación
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {plazoInfo.estado === 'vencido' && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>Alerta de vencimiento:</strong> Este expediente superó su fecha límite. Puede emitir una respuesta
            final o registrar una ampliación de plazo justificada en la pestaña Plan de Acción.
          </span>
        </div>
      )}
    </div>
  );
};
