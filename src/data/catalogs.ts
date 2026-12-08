import type {
  EstadoExpedienteCodigo,
  GrupoInteresCodigo,
  NivelCriticidadCodigo,
  TipoCasoCodigo,
} from '../types/domain';

export interface CampoGrupoConfig {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'select';
  required?: boolean;
  options?: string[];
  helper?: string;
}

export interface GrupoInteresMeta {
  codigo: GrupoInteresCodigo;
  nombre: string;
  resumen: string;
  enfoque: string;
  habilitadoHoy: boolean;
  camposAcreditacion: CampoGrupoConfig[];
  camposFormularioCaso: CampoGrupoConfig[];
  categoriasSugeridas: string[];
}

export const GRUPOS_INTERES: GrupoInteresMeta[] = [
  {
    codigo: 'COMUNIDAD',
    nombre: 'Comunidad y pobladores',
    resumen: 'Pobladores, caseríos, rondas y familias del área de influencia directa e indirecta.',
    enfoque: 'Afectación socioambiental, agua, vías de tránsito, ruido/polvo, empleo local o proyectos sociales.',
    habilitadoHoy: true,
    camposAcreditacion: [
      {
        key: 'comunidad',
        label: 'Comunidad o caserío de residencia',
        placeholder: 'Seleccione su comunidad',
        type: 'select',
        required: true,
        options: [
          'C.P. Hualgayoc',
          'Caserío El Tingo',
          'Caserío Pilancones',
          'Caserío Coymolache',
          'Caserío La Cuadratura',
          'Caserío Predio La Colpa',
          'Otra comunidad del área de influencia',
        ],
      },
      {
        key: 'documentoIdentidad',
        label: 'DNI / Documento de referencia',
        placeholder: 'Ej. 45891230',
        type: 'text',
        required: true,
      },
    ],
    camposFormularioCaso: [
      {
        key: 'comunidadOrigen',
        label: 'Comunidad / Sector exacto del incidente',
        placeholder: 'Ej. Quebrada Mesa de Plata / Caserío El Tingo',
        type: 'text',
        required: true,
      },
      {
        key: 'tipoAfectacion',
        label: 'Aspecto o impacto percibido',
        placeholder: 'Seleccione una categoría',
        type: 'select',
        required: true,
        options: [
          'Recurso hídrico / Calidad de agua',
          'Polvo, ruido o vibraciones',
          'Tránsito de vehículos y vías',
          'Empleo local y desarrollo comunitario',
          'Tierras, linderos o infraestructura',
          'Consulta informativa comunitaria',
        ],
      },
      {
        key: 'canalRespuestaPreferido',
        label: 'Canal preferido para recibir respuesta',
        placeholder: 'Seleccione un canal',
        type: 'select',
        options: ['Plataforma digital', 'Correo electrónico', 'SMS / WhatsApp', 'Carta física en oficina comunitaria'],
      },
    ],
    categoriasSugeridas: ['Ambiental / Hídrico', 'Tránsito y Vías', 'Social y Empleo Local', 'Infraestructura'],
  },
  {
    codigo: 'TRABAJADORES',
    nombre: 'Trabajadores',
    resumen: 'Personal directo en planilla de Mina Cerro Corona en operación y sede administrativa.',
    enfoque: 'Seguridad y salud ocupacional (SSYMA), condiciones operativas, clima laboral, turnos o ética.',
    habilitadoHoy: true,
    camposAcreditacion: [
      {
        key: 'codigoTrabajador',
        label: 'Código de fotocheck / legajo',
        placeholder: 'Ej. CC-TR-1042',
        type: 'text',
        required: true,
      },
      {
        key: 'gerencia',
        label: 'Gerencia o superintendencia',
        placeholder: 'Seleccione gerencia',
        type: 'select',
        required: true,
        options: [
          'Operaciones Mina',
          'Planta de Procesos',
          'Mantenimiento',
          'SSYMA / Seguridad',
          'Gestión Humana',
          'Gestión y Desarrollo Social',
          'Administración y Finanzas',
        ],
      },
    ],
    camposFormularioCaso: [
      {
        key: 'areaOperativa',
        label: 'Frente o área operativa específica',
        placeholder: 'Ej. Tajo Norte / Chancadora Primaria / Campamento',
        type: 'text',
        required: true,
      },
      {
        key: 'turnoRegimen',
        label: 'Turno o régimen',
        placeholder: 'Seleccione turno',
        type: 'select',
        required: true,
        options: ['Turno Día (14x7)', 'Turno Noche (14x7)', 'Régimen Administrativo (5x2)', 'Otro'],
      },
      {
        key: 'dimensionLaboral',
        label: 'Enfoque del caso laboral',
        placeholder: 'Seleccione enfoque',
        type: 'select',
        required: true,
        options: [
          'Condición insegura o acto subestándar (SSYMA)',
          'Bienestar, campamento o alimentación',
          'Clima laboral / Trato interpersonal',
          'Beneficios, planilla o jornada',
          'Propuesta de mejora operativa',
        ],
      },
    ],
    categoriasSugeridas: ['SSYMA / Seguridad', 'Bienestar y Campamento', 'Relaciones Laborales', 'Mejora Continua'],
  },
  {
    codigo: 'CONTRATISTAS',
    nombre: 'Contratistas',
    resumen: 'Empresas contratistas, subcontratistas y personal destacado en obra o servicios mineros.',
    enfoque: 'Gestión contractual, habilitaciones de acceso, seguridad en frente de obra, logística y pagos.',
    habilitadoHoy: true,
    camposAcreditacion: [
      {
        key: 'razonSocial',
        label: 'Razón social de la empresa contratista',
        placeholder: 'Ej. Servicios Mineros del Norte S.A.C.',
        type: 'text',
        required: true,
      },
      {
        key: 'ruc',
        label: 'RUC de la empresa',
        placeholder: 'Ej. 20548796123',
        type: 'text',
        required: true,
      },
    ],
    camposFormularioCaso: [
      {
        key: 'empresaContratista',
        label: 'Empresa contratista involucrada',
        placeholder: 'Nombre o razón social',
        type: 'text',
        required: true,
      },
      {
        key: 'numeroContrato',
        label: 'N° de Contrato / Orden de Servicio',
        placeholder: 'Ej. OS-2026-0418',
        type: 'text',
        required: true,
      },
      {
        key: 'materiaContractual',
        label: 'Materia de la solicitud, queja o reclamo',
        placeholder: 'Seleccione materia',
        type: 'select',
        required: true,
        options: [
          'Acreditación y pase de ingreso a mina',
          'Seguridad operativa y permisos de trabajo',
          'Valorizaciones, facturación o pagos',
          'Logística, almacén o transporte interno',
          'Coordinación con área usuaria / supervisora',
        ],
      },
    ],
    categoriasSugeridas: ['Contratos y Pagos', 'Accesos y Habilitación', 'Seguridad en Obra', 'Logística'],
  },
  {
    codigo: 'PROVEEDORES',
    nombre: 'Proveedores',
    resumen: 'Proveedores de bienes, insumos, transporte, equipos y servicios generales.',
    enfoque: 'Órdenes de compra, entregas en almacén, homologación, licitaciones y pagos.',
    habilitadoHoy: true,
    camposAcreditacion: [
      {
        key: 'razonSocial',
        label: 'Razón social del proveedor',
        placeholder: 'Ej. Ferretería Industrial Cajamarca S.R.L.',
        type: 'text',
        required: true,
      },
      {
        key: 'ruc',
        label: 'RUC',
        placeholder: '20xxxxxxxxx',
        type: 'text',
        required: true,
      },
      {
        key: 'rubro',
        label: 'Rubro o línea de suministro',
        placeholder: 'Ej. EPP, repuestos, alimentación, transporte',
        type: 'text',
        required: true,
      },
    ],
    camposFormularioCaso: [
      {
        key: 'empresaProveedora',
        label: 'Empresa proveedora',
        placeholder: 'Nombre o razón social',
        type: 'text',
        required: true,
      },
      {
        key: 'numeroOrdenCompra',
        label: 'N° Orden de Compra / Servicio (si aplica)',
        placeholder: 'Ej. OC-2026-1190',
        type: 'text',
      },
      {
        key: 'materiaProveedor',
        label: 'Materia de la gestión',
        placeholder: 'Seleccione una opción',
        type: 'select',
        required: true,
        options: [
          'Facturación, conformidad o pagos',
          'Recepción de bienes en almacén',
          'Homologación o registro de proveedor',
          'Proceso de cotización o licitación',
          'Desarrollo de proveedores locales',
        ],
      },
    ],
    categoriasSugeridas: ['Facturación y Pagos', 'Almacén y Entregas', 'Homologación', 'Proveedores Locales'],
  },
  {
    codigo: 'AUTORIDADES',
    nombre: 'Organizaciones y autoridades',
    resumen: 'Autoridades locales, municipalidades, rondas campesinas, frentes y mesas técnicas.',
    enfoque: 'Coordinación institucional, convenios, monitoreos participativos y transparencia.',
    habilitadoHoy: true,
    camposAcreditacion: [
      {
        key: 'entidad',
        label: 'Institución, municipalidad u organización',
        placeholder: 'Ej. Municipalidad Distrital de Hualgayoc / Ronda Campesina',
        type: 'text',
        required: true,
      },
      {
        key: 'cargo',
        label: 'Cargo o representación',
        placeholder: 'Ej. Presidente comunal / Regidor / Secretario',
        type: 'text',
        required: true,
      },
    ],
    camposFormularioCaso: [
      {
        key: 'organizacionNombre',
        label: 'Entidad u organización solicitante',
        placeholder: 'Nombre de la entidad u organización',
        type: 'text',
        required: true,
      },
      {
        key: 'cargoRepresentante',
        label: 'Cargo / Representación',
        placeholder: 'Ej. Alcalde / Presidente de Comité',
        type: 'text',
        required: true,
      },
      {
        key: 'tipoGestionInstitucional',
        label: 'Tipo de gestión institucional',
        placeholder: 'Seleccione una opción',
        type: 'select',
        required: true,
        options: [
          'Mesa de diálogo o reunión de coordinación',
          'Seguimiento de convenios o compromisos',
          'Monitoreo ambiental participativo',
          'Solicitud de información oficial',
          'Gestión de proyectos territoriales',
        ],
      },
    ],
    categoriasSugeridas: ['Mesas de Diálogo', 'Convenios y Proyectos', 'Monitoreo Participativo', 'Información Oficial'],
  },
  {
    codigo: 'OTROS',
    nombre: 'Otros grupos de interés',
    resumen: 'Visitantes, investigadores, estudiantes, medios y otros actores externos vinculados.',
    enfoque: 'Consultas generales, reportes ciudadanos, visitas académicas o información pública.',
    habilitadoHoy: true,
    camposAcreditacion: [
      {
        key: 'vinculo',
        label: 'Relación o interés con la operación',
        placeholder: 'Ej. Investigador universitario / Visitante / Ciudadano',
        type: 'text',
        required: true,
      },
      {
        key: 'documentoReferencia',
        label: 'DNI / Documento de referencia',
        placeholder: 'Ej. 70494455',
        type: 'text',
        required: true,
      },
    ],
    camposFormularioCaso: [
      {
        key: 'rolActor',
        label: 'Relación con la operación',
        placeholder: 'Ej. Investigador, visitante, ONG, transportista externo',
        type: 'text',
        required: true,
      },
      {
        key: 'contextoCaso',
        label: 'Contexto del caso',
        placeholder: 'Seleccione contexto',
        type: 'select',
        required: true,
        options: [
          'Consulta pública o académica',
          'Observación en vía pública o entorno',
          'Solicitud de visita o coordinación',
          'Sugerencia o reporte general',
        ],
      },
    ],
    categoriasSugeridas: ['Consultas Públicas', 'Visitas y Academia', 'Observación Externa', 'General'],
  },
];

export const TIPOS_CASO: Array<{ codigo: TipoCasoCodigo; nombre: string; descripcion: string }> = [
  { codigo: 'SOLICITUD', nombre: 'Solicitud', descripcion: 'Petición formal de información, apoyo o gestión' },
  { codigo: 'QUEJA', nombre: 'Queja', descripcion: 'Malestar o inconformidad por atención o impacto operativo' },
  { codigo: 'CONSULTA', nombre: 'Consulta', descripcion: 'Duda o requerimiento de aclaración sobre actividades' },
  { codigo: 'REPORTE', nombre: 'Reporte', descripcion: 'Aviso preventivo de incidente, riesgo o hallazgo' },
  { codigo: 'SUGERENCIAS', nombre: 'Sugerencias', descripcion: 'Propuesta constructiva de mejora continua' },
  { codigo: 'RECLAMO', nombre: 'Reclamo', descripcion: 'Exigencia formal de resarcimiento, corrección o revisión' },
];

export const NIVELES_CRITICIDAD: Record<
  NivelCriticidadCodigo,
  { codigo: NivelCriticidadCodigo; nombre: string; plazoDias: number; badgeClass: string; descripcion: string }
> = {
  N1: {
    codigo: 'N1',
    nombre: 'Crítico',
    plazoDias: 15,
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    descripcion: 'Alto impacto socioambiental, seguridad o continuidad operativa (15 días máx.)',
  },
  N2: {
    codigo: 'N2',
    nombre: 'Moderado',
    plazoDias: 30,
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    descripcion: 'Impacto medio que requiere plan de acción coordinado (30 días máx.)',
  },
  N3: {
    codigo: 'N3',
    nombre: 'Normal',
    plazoDias: 45,
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    descripcion: 'Atención regular o administrativa estándar (45 días máx.)',
  },
};

export interface EstadoMeta {
  codigo: EstadoExpedienteCodigo;
  nombre: string;
  etapa: 1 | 2 | 3;
  orden: number;
  colorClass: string;
}

export const ESTADOS_EXPEDIENTE: EstadoMeta[] = [
  { codigo: 'RECIBIDO', nombre: 'Recibido', etapa: 1, orden: 1, colorClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  { codigo: 'EN_REVISION', nombre: 'En revisión', etapa: 1, orden: 2, colorClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  { codigo: 'REGISTRADO', nombre: 'Registrado', etapa: 1, orden: 3, colorClass: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { codigo: 'EN_INVESTIGACION', nombre: 'En investigación', etapa: 2, orden: 4, colorClass: 'bg-violet-50 text-violet-700 border-violet-200' },
  { codigo: 'EN_PLAN_ACCION', nombre: 'En elaboración del plan de acción', etapa: 2, orden: 5, colorClass: 'bg-purple-50 text-purple-700 border-purple-200' },
  { codigo: 'EN_EJECUCION', nombre: 'En ejecución', etapa: 3, orden: 6, colorClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  { codigo: 'EN_ESPERA_INFO', nombre: 'En espera de información', etapa: 3, orden: 7, colorClass: 'bg-orange-50 text-orange-700 border-orange-200' },
  { codigo: 'EN_PREPARACION_RESPUESTA', nombre: 'En preparación de respuesta', etapa: 3, orden: 8, colorClass: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  { codigo: 'RESPUESTA_ENVIADA', nombre: 'Respuesta enviada', etapa: 3, orden: 9, colorClass: 'bg-teal-50 text-teal-700 border-teal-200' },
  { codigo: 'PENDIENTE_CONFORMIDAD', nombre: 'Pendiente de conformidad', etapa: 3, orden: 10, colorClass: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
  { codigo: 'EN_APELACION', nombre: 'En apelación', etapa: 3, orden: 11, colorClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  { codigo: 'CERRADO', nombre: 'Cerrado', etapa: 3, orden: 12, colorClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { codigo: 'ARCHIVADO', nombre: 'Archivado', etapa: 3, orden: 13, colorClass: 'bg-slate-200 text-slate-700 border-slate-300' },
];

export const AREAS_CERRO_CORONA: string[] = [
  'Gerencia de Gestión y Desarrollo Social',
  'Medio Ambiente y Monitoreo Hídrico',
  'Seguridad y Salud Ocupacional (SSYMA)',
  'Gestión Humana / Relaciones Laborales',
  'Administración de Contratos y Logística',
  'Operaciones Mina y Transporte',
  'Asuntos Legales y Cumplimiento',
];

export const ETAPAS_FLUJOGRAMA = [
  {
    etapa: 1 as const,
    titulo: 'Etapa 1: Atención y registro',
    plazoTexto: 'Plazo máximo: 48 horas / 02 días',
    resumenUsuario: 'Recepción del caso, verificación inicial, derivación a Gestión Social y emisión de acuse de recibo.',
    actividadesProcedimiento: [
      'Recepción del caso desde portal web o módulo anónimo',
      'Derivación a Gerencia de Gestión y Desarrollo Social',
      'Evaluación para determinar si corresponde a Q&R o comunicaciones externas',
      'Registro de ficha SSYMA-P03.11-F04 y matriz de seguimiento',
      'Identificación del área involucrada y generación de expediente',
      'Envío de acuse de recibo y coordinación de reunión inicial',
    ],
  },
  {
    etapa: 2 as const,
    titulo: 'Etapa 2: Investigación y plan de acción',
    plazoTexto: 'Plazo máximo: 48 horas / 02 días',
    resumenUsuario: 'Evaluación técnica conjunta, asignación del nivel de criticidad (N1/N2/N3) y definición del plan de acción.',
    actividadesProcedimiento: [
      'Evaluación conjunta del caso entre Gestión Social y áreas técnicas',
      'Determinación del nivel de criticidad (N1: 15d, N2: 30d, N3: 45d)',
      'Recolección de información, testimonios y documentación',
      'Elaboración del plan de acción con actividades, fechas y responsables',
    ],
  },
  {
    etapa: 3 as const,
    titulo: 'Etapa 3: Atención, respuesta y cierre',
    plazoTexto: 'Plazo según criticidad: 15, 30 o 45 días',
    resumenUsuario: 'Ejecución de compromisos, propuesta de solución, notificación formal y validación de conformidad o apelación.',
    actividadesProcedimiento: [
      'Ejecución del plan de acción y registro de evidencias',
      'Elaboración de propuesta de solución y carta de respuesta (con revisión legal si aplica)',
      'Notificación formal y registro de constancia de recepción',
      'Evaluación de conformidad del reclamante',
      'Cierre definitivo del expediente o inicio de apelación',
    ],
  },
];

export function getGrupoMeta(codigo: GrupoInteresCodigo): GrupoInteresMeta {
  return GRUPOS_INTERES.find((g) => g.codigo === codigo) ?? GRUPOS_INTERES[0];
}

export function getEstadoMeta(codigo: EstadoExpedienteCodigo): EstadoMeta {
  return ESTADOS_EXPEDIENTE.find((e) => e.codigo === codigo) ?? ESTADOS_EXPEDIENTE[0];
}
