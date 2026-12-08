export type RolCodigo = 'ADMINISTRADOR' | 'USUARIO';

export type GrupoInteresCodigo =
  | 'COMUNIDAD'
  | 'TRABAJADORES'
  | 'CONTRATISTAS'
  | 'PROVEEDORES'
  | 'AUTORIDADES'
  | 'OTROS';

export type EstadoPerfil =
  | 'Pendiente de aprobación'
  | 'Aprobado'
  | 'Rechazado'
  | 'Suspendido';

export type TipoCasoCodigo =
  | 'SOLICITUD'
  | 'QUEJA'
  | 'CONSULTA'
  | 'REPORTE'
  | 'SUGERENCIAS'
  | 'RECLAMO';

export type NivelCriticidadCodigo = 'N1' | 'N2' | 'N3';

export type EstadoExpedienteCodigo =
  | 'RECIBIDO'
  | 'EN_REVISION'
  | 'REGISTRADO'
  | 'EN_INVESTIGACION'
  | 'EN_PLAN_ACCION'
  | 'EN_EJECUCION'
  | 'EN_ESPERA_INFO'
  | 'EN_PREPARACION_RESPUESTA'
  | 'RESPUESTA_ENVIADA'
  | 'PENDIENTE_CONFORMIDAD'
  | 'EN_APELACION'
  | 'CERRADO'
  | 'ARCHIVADO';

export type ModalidadCaso = 'identificada' | 'anonima';

export type TipoCalculoPlazo = 'calendario' | 'habiles';

export interface Usuario {
  id: string;
  rol: RolCodigo;
  nombres: string;
  apellidos: string;
  correo?: string;
  celular?: string;
  passwordHash: string;
  verificado: boolean;
  activo: boolean;
  fechaRegistro: string;
}

export interface PerfilUsuario {
  id: string;
  usuarioId: string;
  grupoCodigo: GrupoInteresCodigo;
  estado: EstadoPerfil;
  datosAcreditacion: Record<string, string>;
  observacionAdmin?: string;
  fechaSolicitud: string;
  fechaResolucion?: string;
}

export interface SolicitudAprobacionPerfil {
  id: string;
  perfilUsuarioId: string;
  estadoAnterior?: EstadoPerfil;
  estadoNuevo: EstadoPerfil;
  comentario: string;
  revisadoPor: string;
  fechaEvento: string;
}

export interface EvidenciaAdjunta {
  id: string;
  expedienteId: string;
  tipo: 'documento' | 'fotografia' | 'acta' | 'otro';
  nombreArchivo: string;
  tamanoTexto: string;
  origen: 'usuario' | 'administrador';
  rutaStorage?: string;
  previewUrl?: string;
  fechaCarga: string;
}

export interface ActividadPlan {
  id: string;
  actividad: string;
  descripcion: string;
  areaResponsable: string;
  responsableAsignado: string;
  fechaInicio: string;
  fechaLimite: string;
  estadoEjecucion: 'Pendiente' | 'En progreso' | 'Completada' | 'Observada';
  evidenciasTexto?: string;
  observaciones?: string;
}

export interface PlanAccion {
  id: string;
  resumen: string;
  propuestaSolucion?: string;
  actividades: ActividadPlan[];
  fechaCreacion: string;
}

export interface InvestigacionCaso {
  evaluacionConjunta: string;
  hallazgos: string;
  esQuejaOReclamo: boolean;
  derivadoComunicacionesExternas?: boolean;
  reunionCoordinada?: string;
  fechaRegistro: string;
}

export interface RespuestaCaso {
  id: string;
  etapa: 1 | 2 | 3;
  asunto: string;
  contenido: string;
  revisionLegalAplicada: boolean;
  constanciaRecepcionCodigo?: string;
  fechaEmision: string;
}

export interface HistorialEstadoItem {
  id: string;
  estadoAnterior?: EstadoExpedienteCodigo;
  estadoNuevo: EstadoExpedienteCodigo;
  comentario: string;
  actor: string;
  fechaCambio: string;
}

export interface AmpliacionPlazo {
  id: string;
  fechaLimiteAnterior: string;
  fechaLimiteNueva: string;
  justificacion: string;
  notificadoReclamante: boolean;
  fechaAmpliacion: string;
}

export interface ApelacionCaso {
  id: string;
  fundamentos: string;
  documentosAdicionales: string[];
  estado: 'Registrada' | 'En evaluación' | 'Procedente' | 'Improcedente' | 'Resuelta';
  comiteConvocado: boolean;
  areasConvocadas?: string;
  analisis?: string;
  decision?: 'Fundada' | 'Infundada' | 'Parcialmente fundada';
  informeFinal?: string;
  fechaSolicitud: string;
  fechaResolucion?: string;
}

export interface NotificacionItem {
  id: string;
  expedienteId?: string;
  codigoExpediente?: string;
  usuarioId?: string;
  evento: string;
  canal: 'plataforma' | 'correo' | 'sms' | 'whatsapp';
  mensaje: string;
  leida: boolean;
  fechaEnvio: string;
}

export interface AuditoriaItem {
  id: string;
  modulo: string;
  accion: string;
  entidad: string;
  entidadId: string;
  actor: string;
  detalle: string;
  fechaAccion: string;
}

export interface Expediente {
  id: string;
  codigoExpediente: string;
  credencialAnonima?: string;
  modalidad: ModalidadCaso;
  usuarioId?: string;
  perfilUsuarioId?: string;
  solicitanteNombrePublico: string;
  grupoCodigo: GrupoInteresCodigo;
  tipoCaso: TipoCasoCodigo;
  asunto: string;
  descripcion: string;
  lugarComunidad: string;
  areaInvolucrada: string;
  responsableAsignado?: string;
  fechaAcontecimiento: string;
  datosEspecificosGrupo: Record<string, string>;
  contactoOpcionalAnonimo?: string;
  fichaCodigo: string; // SSYMA-P03.11-F04
  etapaActual: 1 | 2 | 3;
  estado: EstadoExpedienteCodigo;
  criticidad?: NivelCriticidadCodigo;
  fechaRegistro: string;
  fechaAsignacionCriticidad?: string;
  fechaLimiteEtapa1: string;
  fechaLimiteEtapa2?: string;
  fechaLimiteResolucion?: string;
  fechaCierre?: string;
  conformidadReclamante?: 'Pendiente' | 'Conforme' | 'Disconforme';
  investigacion?: InvestigacionCaso;
  planAccion?: PlanAccion;
  evidencias: EvidenciaAdjunta[];
  respuestas: RespuestaCaso[];
  historialEstados: HistorialEstadoItem[];
  ampliacionesPlazo: AmpliacionPlazo[];
  apelacion?: ApelacionCaso;
}

export interface ConfiguracionSistema {
  tipoCalculoPlazo: TipoCalculoPlazo;
  plazoEtapa1Horas: number;
  plazoEtapa2Horas: number;
  plazoN1Dias: number;
  plazoN2Dias: number;
  plazoN3Dias: number;
  canalesNotificacion: Array<'plataforma' | 'correo' | 'sms' | 'whatsapp'>;
  areasCatalogo: string[];
}
