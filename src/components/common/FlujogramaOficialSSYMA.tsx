import React, { useState } from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, FileText, GitBranch, Info, PlayCircle, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export type NodeKind = 'actividad' | 'decision' | 'documento' | 'inicio_fin';

export interface FlujogramaNode {
  id: string;
  fase: 1 | 2 | 3;
  kind: NodeKind;
  titulo: string;
  responsable?: string;
  detalle: string;
  ramaSi?: string;
  ramaNo?: string;
}

const NODOS_FLUJOGRAMA: FlujogramaNode[] = [
  // FASE 1: ATENCIÓN Y REGISTRO (Hasta 48h / 02 días)
  {
    id: 'p-ini',
    fase: 1,
    kind: 'inicio_fin',
    titulo: 'INICIO',
    detalle: 'Una persona, comunidad, trabajador, contratista, proveedor o autoridad inicia el registro de su caso por el portal o canales presenciales.',
  },
  {
    id: 'p-ing',
    fase: 1,
    kind: 'actividad',
    titulo: 'Ingreso de la Queja/Reclamo',
    responsable: 'Todas las áreas de GF',
    detalle: 'Recepción del caso desde cualquiera de las áreas o desde la plataforma Comunidad Conectada (identificada o anónima).',
  },
  {
    id: 'p-der',
    fase: 1,
    kind: 'actividad',
    titulo: 'Derivado a la Gerencia de Gestión y Desarrollo Social',
    responsable: 'Gerencia GDS',
    detalle: 'Todo ingreso es canalizado a la Gerencia de Gestión y Desarrollo Social para su evaluación inicial.',
  },
  {
    id: 'p-d1',
    fase: 1,
    kind: 'decision',
    titulo: '¿Es una queja o reclamo?',
    responsable: 'G. Social',
    detalle: 'Se evalúa la naturaleza del ingreso para determinar si sigue el procedimiento SOMMA-P03.11.',
    ramaSi: 'Sí → Continúa con el registro formal en la ficha SOMMA-P03.11-F04.',
    ramaNo: 'No → Se deriva al lineamiento de comunicaciones externas (p-ext).',
  },
  {
    id: 'p-ext',
    fase: 1,
    kind: 'actividad',
    titulo: 'Se seguirá el lineamiento de comunicaciones externas',
    responsable: 'Comunicaciones / G. Social',
    detalle: 'Cuando el ingreso corresponde a consulta general o comunicación externa no Q&R, se atiende por el lineamiento institucional de comunicaciones.',
  },
  {
    id: 'p-reg',
    fase: 1,
    kind: 'actividad',
    titulo: 'Registra el formato "Ficha de registro de ingreso de Q&R" e identifica el área involucrada',
    responsable: 'G. Social',
    detalle: 'Se consignan todos los hechos, lugar, grupo de interés, evidencias iniciales y área técnica responsable.',
  },
  {
    id: 'p-f04',
    fase: 1,
    kind: 'documento',
    titulo: 'Formato SOMMA-P03.11-F04',
    detalle: 'Documento oficial de registro de ingreso de Quejas y Reclamos vinculado al código único de expediente.',
  },
  {
    id: 'p-mat',
    fase: 1,
    kind: 'actividad',
    titulo: 'Registra la información en la Matriz de Seguimiento de Q&R',
    responsable: 'Adm. Q&R',
    detalle: 'El caso queda ingresado en la Matriz central para controlar fechas límite, alertas y trazabilidad.',
  },
  {
    id: 'p-acu',
    fase: 1,
    kind: 'actividad',
    titulo: 'Envía al interesado un acuse de recibo especificando recepción formal',
    responsable: 'Adm. Q&R',
    detalle: 'Se entrega el código de expediente al solicitante (cuando exista medio de contacto o en su panel personal/anónimo).',
  },

  // FASE 2: INVESTIGACIÓN / PLAN DE ACCIÓN (Hasta 48h / 02 días)
  {
    id: 'p-c1',
    fase: 2,
    kind: 'actividad',
    titulo: '(i) Informa el ingreso de nuevo caso (ii) coordina reunión con áreas involucradas',
    responsable: 'Adm. Q&R',
    detalle: 'Se notifica a las áreas operativas/ambientales/sociales involucradas y se convoca a reunión inicial de análisis.',
  },
  {
    id: 'p-c2',
    fase: 2,
    kind: 'actividad',
    titulo: 'Evaluar el caso en conjunto para iniciar la gestión del caso',
    responsable: 'Adm. Q&R',
    detalle: 'Revisión técnica conjunta entre Gestión Social y las superintendencias o áreas vinculadas.',
  },
  {
    id: 'p-c3',
    fase: 2,
    kind: 'actividad',
    titulo: 'Evaluar el nivel de criticidad de la queja o reclamo',
    responsable: 'Adm. Q&R',
    detalle: 'Se clasifica la gravedad e impacto potencial para definir el plazo máximo de atención.',
  },
  {
    id: 'p-niv',
    fase: 2,
    kind: 'documento',
    titulo: 'N1: 15 días (crítico) · N2: 30 días (moderada) · N3: 45 días (normal)',
    detalle: 'La asignación de criticidad activa el cálculo automático de fecha límite de resolución y alertas tempranas.',
  },
  {
    id: 'p-c4',
    fase: 2,
    kind: 'actividad',
    titulo: 'Elabora el plan de acción con áreas involucradas, en coordinación con adm. de Q&R',
    responsable: 'Adm. Q&R',
    detalle: 'Se definen actividades concretas, áreas responsables, personas asignadas, fechas de inicio y fechas límite.',
  },
  {
    id: 'p-plan',
    fase: 2,
    kind: 'documento',
    titulo: 'Plan de Acción',
    detalle: 'Registro estructurado de compromisos y medidas correctivas o preventivas asociadas al expediente.',
  },
  {
    id: 'p-c5',
    fase: 2,
    kind: 'actividad',
    titulo: 'Recolectar información referente a la queja/reclamo',
    responsable: 'Adm. Q&R',
    detalle: 'Levantamiento de actas, inspecciones de campo, monitoreos, fotografías y testimonios.',
  },
  {
    id: 'p-d2',
    fase: 2,
    kind: 'decision',
    titulo: '¿Se cuenta con la información / documentación correspondiente?',
    responsable: 'Adm. Q&R',
    detalle: 'Verifica si existen elementos suficientes para formular la propuesta de solución.',
    ramaSi: 'Sí → Se elabora propuesta de solución (p-prop).',
    ramaNo: 'No → Se archiva y cierra la queja o reclamo tras agotar requerimientos (p-arch).',
  },
  {
    id: 'p-arch',
    fase: 2,
    kind: 'actividad',
    titulo: 'Se archiva y cierra la queja o reclamo',
    responsable: 'Adm. Q&R',
    detalle: 'Si no se cuenta con información suficiente ni respuesta tras solicitud adicional, se registra el sustento y se archiva.',
  },
  {
    id: 'p-prop',
    fase: 2,
    kind: 'actividad',
    titulo: 'Se elabora propuesta de solución',
    responsable: 'Adm. Q&R + Área',
    detalle: 'Diseño de la solución técnica o social que responde de fondo al caso planteado.',
  },
  {
    id: 'p-d3',
    fase: 2,
    kind: 'decision',
    titulo: '¿Es compleja y requiere más días?',
    responsable: 'Adm. Q&R',
    detalle: 'Evalúa si por complejidad técnica o climática el caso necesita ampliación del plazo N1/N2/N3.',
    ramaSi: 'Sí → Se comunica al reclamante la ampliación justificada y el nuevo plazo (p-com).',
    ramaNo: 'No → Se ejecuta la propuesta según el plan de acción (p-eje).',
  },
  {
    id: 'p-com',
    fase: 2,
    kind: 'actividad',
    titulo: 'Se le comunica al reclamante el plazo de una nueva respuesta',
    responsable: 'G. Social / Adm. Q&R',
    detalle: 'Se registra la justificación de ampliación en el historial del expediente y se notifica al interesado.',
  },
  {
    id: 'p-eje',
    fase: 2,
    kind: 'actividad',
    titulo: 'Se ejecuta la propuesta de solución según el plan de acción',
    responsable: 'G. Social',
    detalle: 'Implementación en campo o en operación de todas las actividades comprometidas.',
  },

  // FASE 3: ATENCIÓN / CIERRE (N1: 15d, N2: 30d, N3: 45d)
  {
    id: 'p-al',
    fase: 3,
    kind: 'actividad',
    titulo: 'Alerta y reporta el cumplimiento de actividades del plan de acción y verifica avance',
    responsable: 'Adm. Q&R',
    detalle: 'Seguimiento permanente de fechas límite de cada actividad y recopilación de evidencias de cierre.',
  },
  {
    id: 'p-db',
    fase: 3,
    kind: 'documento',
    titulo: 'Data Base SOMMA',
    detalle: 'Repositorio centralizado de evidencias, actas, fotografías e historial de cumplimiento.',
  },
  {
    id: 'p-car',
    fase: 3,
    kind: 'actividad',
    titulo: 'Elabora carta de respuesta en coordinación con el adm. de Q&R (VB Legal si es necesario)',
    responsable: 'G. Social',
    detalle: 'Redacción de la respuesta oficial explicando las acciones ejecutadas. Incluye revisión legal cuando corresponda.',
  },
  {
    id: 'p-docr',
    fase: 3,
    kind: 'documento',
    titulo: 'Documento respuesta',
    detalle: 'Carta o comunicación formal emitida al reclamante y adjunta al expediente.',
  },
  {
    id: 'p-not',
    fase: 3,
    kind: 'actividad',
    titulo: 'Notifica al reclamante la respuesta',
    responsable: 'G. Social',
    detalle: 'Envío de la respuesta por la plataforma digital, correo, SMS/WhatsApp o entrega presencial.',
  },
  {
    id: 'p-con',
    fase: 3,
    kind: 'documento',
    titulo: 'Constancia de recepción',
    detalle: 'Registro verificable de fecha, canal y código de entrega de la respuesta al interesado.',
  },
  {
    id: 'p-d4',
    fase: 3,
    kind: 'decision',
    titulo: '¿Reclamante está conforme con la respuesta?',
    responsable: 'Reclamante',
    detalle: 'El usuario evalúa la solución comunicada desde su portal o consulta anónima.',
    ramaSi: 'Sí → El expediente pasa a estado Cerrado (FIN).',
    ramaNo: 'No → Puede solicitar segunda oportunidad / apelación (p-apel).',
  },
  {
    id: 'p-apel',
    fase: 3,
    kind: 'actividad',
    titulo: 'En caso el reclamante solicite una segunda oportunidad. Se evalúa y revisa el plan y evidencias',
    responsable: 'Gerencia GDS',
    detalle: 'Se registra la apelación manteniendo intacto el historial original del expediente.',
  },
  {
    id: 'p-d5',
    fase: 3,
    kind: 'decision',
    titulo: '¿Procede?',
    responsable: 'Gerencia GDS',
    detalle: 'Determina si los fundamentos y documentación adicional justifican convocar revisión colegiada.',
    ramaSi: 'Sí → Se convoca al Comité de Q&R y/o áreas involucradas (p-conv).',
    ramaNo: 'No → Se emite informe de improcedencia y concluye el expediente (FIN).',
  },
  {
    id: 'p-conv',
    fase: 3,
    kind: 'actividad',
    titulo: 'Se convoca al Comité de Q&R y/o áreas involucradas',
    responsable: 'Comité Q&R',
    detalle: 'Sesión formal de segunda instancia para revisar evidencias y emitir decisión definitiva.',
  },
  {
    id: 'p-inf',
    fase: 3,
    kind: 'documento',
    titulo: 'Informe de apelación',
    detalle: 'Documento conclusivo con la decisión (Fundada, Parcialmente fundada o Infundada) comunicado al reclamante.',
  },
  {
    id: 'p-fin',
    fase: 3,
    kind: 'inicio_fin',
    titulo: 'FIN',
    detalle: 'Cierre formal del expediente conservando todas las respuestas, constancias y evidencias.',
  },
];

const FASES = [
  {
    fase: 1 as const,
    titulo: 'ATENCIÓN Y REGISTRO',
    plazo: 'Hasta 48 horas de recibido el caso (02 días)',
    headerBg: 'bg-sky-700 text-white',
    colBg: 'bg-sky-50/50 border-sky-200',
  },
  {
    fase: 2 as const,
    titulo: 'INVESTIGACIÓN / PLAN DE ACCIÓN',
    plazo: 'Hasta 48 horas (02 días)',
    headerBg: 'bg-amber-600 text-white',
    colBg: 'bg-amber-50/50 border-amber-200',
  },
  {
    fase: 3 as const,
    titulo: 'ATENCIÓN / CIERRE',
    plazo: 'N1: 15 días, N2: 30 días y N3: 45 días',
    headerBg: 'bg-emerald-700 text-white',
    colBg: 'bg-emerald-50/50 border-emerald-200',
  },
];

function getNodeStyle(kind: NodeKind, selected: boolean): string {
  const ring = selected ? 'ring-2 ring-slate-900 shadow-md scale-[1.01]' : 'hover:shadow-sm';
  switch (kind) {
    case 'inicio_fin':
      return `rounded-full border-2 border-violet-400 bg-violet-100 text-violet-950 font-extrabold text-center ${ring}`;
    case 'decision':
      return `rounded-xl border-2 border-amber-400 bg-amber-50 text-amber-950 ${ring}`;
    case 'documento':
      return `rounded-lg border-2 border-emerald-400 bg-emerald-50 text-emerald-950 ${ring}`;
    default:
      return `rounded-xl border border-sky-300 bg-white text-slate-900 ${ring}`;
  }
}

export const FlujogramaOficialSSYMA: React.FC<{
  etapaActiva?: 1 | 2 | 3;
  onClose?: () => void;
}> = ({ etapaActiva, onClose }) => {
  const { t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>('p-ing');
  const selectedNode = NODOS_FLUJOGRAMA.find((n) => n.id === selectedId) ?? NODOS_FLUJOGRAMA[0];

  return (
    <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {/* Cabecera */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            {t('flow_title')}
          </span>
          <h2 className="mt-0.5 text-lg font-extrabold text-slate-900 sm:text-xl">
            {t('flow_subtitle')}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            El recorrido de un caso, desde que una persona presenta su queja o reclamo hasta que se cierra.{' '}
            <strong className="text-slate-700">{t('flow_hint')}</strong>
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
            Cerrar
          </button>
        )}
      </div>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-2.5 py-1 font-medium text-slate-800">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
          Actividad
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-amber-50 px-2.5 py-1 font-medium text-amber-950">
          <GitBranch className="h-3.5 w-3.5 text-amber-600" />
          Decisión (sí / no)
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-950">
          <FileText className="h-3.5 w-3.5 text-emerald-600" />
          Documento o registro
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400 bg-violet-100 px-2.5 py-1 font-medium text-violet-950">
          <PlayCircle className="h-3.5 w-3.5 text-violet-700" />
          Inicio / Fin
        </span>
      </div>

      {/* Inspector interactivo del cuadro seleccionado */}
      <div className="rounded-2xl border border-slate-900/15 bg-slate-900 p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Paso seleccionado · Fase {selectedNode.fase}
            </span>
          </div>
          {selectedNode.responsable && (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
              Responsable: {selectedNode.responsable}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 text-sm font-bold text-white sm:text-base">{selectedNode.titulo}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">{selectedNode.detalle}</p>
        {(selectedNode.ramaSi || selectedNode.ramaNo) && (
          <div className="mt-2.5 grid gap-2 text-xs sm:grid-cols-2">
            {selectedNode.ramaSi && (
              <div className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-emerald-200">
                <strong>SÍ:</strong> {selectedNode.ramaSi.replace(/^Sí\s*→\s*/i, '')}
              </div>
            )}
            {selectedNode.ramaNo && (
              <div className="rounded-lg bg-rose-500/20 px-3 py-1.5 text-rose-200">
                <strong>NO:</strong> {selectedNode.ramaNo.replace(/^No\s*→\s*/i, '')}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3 Columnas del Flujograma */}
      <div className="grid gap-4 lg:grid-cols-3">
        {FASES.map((f) => {
          const nodosFase = NODOS_FLUJOGRAMA.filter((n) => n.fase === f.fase);
          const isCurrent = etapaActiva === f.fase;
          return (
            <div
              key={f.fase}
              className={`flex flex-col overflow-hidden rounded-2xl border ${f.colBg} ${
                isCurrent ? 'ring-2 ring-amber-500' : ''
              }`}
            >
              <div className={`px-4 py-3 ${f.headerBg}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold tracking-wide">{f.titulo}</p>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Etapa actual
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] opacity-90">{f.plazo}</p>
              </div>

              <div className="flex-1 space-y-2 p-3">
                {nodosFase.map((nodo, idx) => {
                  const selected = nodo.id === selectedId;
                  return (
                    <React.Fragment key={nodo.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(nodo.id)}
                        className={`w-full px-3 py-2.5 text-left text-xs transition ${getNodeStyle(
                          nodo.kind,
                          selected
                        )}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold leading-snug">{nodo.titulo}</span>
                          {nodo.kind === 'decision' && (
                            <GitBranch className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          )}
                          {nodo.kind === 'documento' && (
                            <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          )}
                        </div>
                        {nodo.responsable && (
                          <p className="mt-1 text-[10px] font-medium text-slate-500">
                            ({nodo.responsable})
                          </p>
                        )}
                      </button>
                      {idx < nodosFase.length - 1 && (
                        <div className="flex justify-center text-slate-400">
                          <ArrowDown className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>

              {f.fase < 3 && (
                <div className="hidden items-center justify-end px-3 pb-2 text-[10px] font-semibold text-slate-500 lg:flex">
                  Continúa a Fase {f.fase + 1} <ArrowRight className="ml-1 h-3 w-3" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
