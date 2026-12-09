import type { SocioIndicadorCatalogo, SocioObservacion } from './types360';

export interface DistritoPoligonoRef {
  ubigeo: string;
  nombre: string;
  provincia: string;
  region: string;
  areaKm2: number;
  centro: [number, number];
  /** Polígono simplificado de referencia cartográfica (no acreditación legal vigente) */
  coords: Array<[number, number]>;
}

export const DISTRITOS_POLIGONOS_REF: DistritoPoligonoRef[] = [
  {
    ubigeo: '060703',
    nombre: 'Hualgayoc',
    provincia: 'Hualgayoc',
    region: 'Cajamarca',
    areaKm2: 226.17,
    centro: [-6.7629, -78.6143],
    coords: [
      [-6.715, -78.675],
      [-6.710, -78.575],
      [-6.785, -78.560],
      [-6.815, -78.625],
      [-6.780, -78.685],
    ],
  },
  {
    ubigeo: '060701',
    nombre: 'Bambamarca',
    provincia: 'Hualgayoc',
    region: 'Cajamarca',
    areaKm2: 451.38,
    centro: [-6.6808, -78.5236],
    coords: [
      [-6.615, -78.600],
      [-6.615, -78.445],
      [-6.730, -78.445],
      [-6.745, -78.565],
      [-6.705, -78.605],
    ],
  },
  {
    ubigeo: '060702',
    nombre: 'Chugur',
    provincia: 'Hualgayoc',
    region: 'Cajamarca',
    areaKm2: 99.60,
    centro: [-6.6712, -78.7380],
    coords: [
      [-6.625, -78.795],
      [-6.625, -78.680],
      [-6.715, -78.678],
      [-6.725, -78.785],
    ],
  },
  {
    ubigeo: '060107',
    nombre: 'La Encañada',
    provincia: 'Cajamarca',
    region: 'Cajamarca',
    areaKm2: 635.06,
    centro: [-7.0870, -78.3440],
    coords: [
      [-6.940, -78.470],
      [-6.940, -78.260],
      [-7.160, -78.260],
      [-7.160, -78.470],
    ],
  },
  {
    ubigeo: '060303',
    nombre: 'Cortegana',
    provincia: 'Celendín',
    region: 'Cajamarca',
    areaKm2: 233.31,
    centro: [-6.535, -78.360],
    coords: [
      [-6.460, -78.440],
      [-6.460, -78.280],
      [-6.610, -78.280],
      [-6.610, -78.440],
    ],
  },
];

export const HIDROGRAFIA_REF: Array<{ nombre: string; tipo: string; coords: Array<[number, number]> }> = [
  {
    nombre: 'Quebrada Mesa de Plata / Tingo',
    tipo: 'Quebrada',
    coords: [
      [-6.760, -78.622],
      [-6.748, -78.630],
      [-6.732, -78.642],
      [-6.715, -78.655],
    ],
  },
  {
    nombre: 'Río Hualgayoc – Llaucano',
    tipo: 'Río principal',
    coords: [
      [-6.770, -78.618],
      [-6.752, -78.595],
      [-6.720, -78.555],
      [-6.685, -78.522],
    ],
  },
];

export const CATALOGO_INDICADORES_SOCIO: SocioIndicadorCatalogo[] = [
  {
    codigo: 'IDH',
    dimension: 'Desarrollo Humano',
    nombre: 'Índice de Desarrollo Humano (IDH)',
    unidad: 'Índice (0–1)',
    fuenteOficial: 'PNUD Perú',
    descripcion: 'Medición compuesta de esperanza de vida, educación e ingreso familiar per cápita (nivel distrital).',
  },
  {
    codigo: 'POBREZA',
    dimension: 'Pobreza y Vulnerabilidad',
    nombre: 'Incidencia de pobreza monetaria',
    unidad: '%',
    fuenteOficial: 'INEI',
    descripcion: 'Estimación oficial distrital de población en condición de pobreza monetaria.',
  },
  {
    codigo: 'AGUA_RED',
    dimension: 'Servicios Básicos',
    nombre: 'Viviendas con acceso a agua por red pública',
    unidad: '%',
    fuenteOficial: 'INEI / DATASS',
    descripcion: 'Porcentaje de viviendas particulares ocupadas con abastecimiento por red pública.',
    temaExpedienteAsociado: 'Mejoras para el agua y ambiente',
  },
  {
    codigo: 'SANEAMIENTO',
    dimension: 'Servicios Básicos',
    nombre: 'Viviendas con saneamiento mejorado',
    unidad: '%',
    fuenteOficial: 'INEI / DATASS',
    descripcion: 'Porcentaje de viviendas con red pública de desagüe o letrina/pozo séptico mejorado.',
  },
  {
    codigo: 'ELECTRICIDAD',
    dimension: 'Servicios Básicos',
    nombre: 'Viviendas con alumbrado eléctrico',
    unidad: '%',
    fuenteOficial: 'INEI / MINEM',
    descripcion: 'Cobertura de alumbrado eléctrico en viviendas ocupadas.',
  },
  {
    codigo: 'CONECTIVIDAD',
    dimension: 'Servicios Básicos',
    nombre: 'Hogares con acceso a internet / telefonía móvil',
    unidad: '%',
    fuenteOficial: 'OSIPTEL PUNKU / INEI',
    descripcion: 'Conectividad digital distrital y de centros poblados.',
  },
  {
    codigo: 'ANALFABETISMO',
    dimension: 'Educación y Salud',
    nombre: 'Tasa de analfabetismo (15+ años)',
    unidad: '%',
    fuenteOficial: 'MINEDU ESCALE / INEI',
    descripcion: 'Porcentaje de población de 15 años a más que no sabe leer ni escribir.',
  },
  {
    codigo: 'EMPLEO_LOCAL',
    dimension: 'Economía y Canon',
    nombre: 'Tasa de ocupación PEA',
    unidad: '%',
    fuenteOficial: 'INEI / MTPE',
    descripcion: 'Población económicamente activa ocupada respecto a la PEA total.',
    temaExpedienteAsociado: 'Empleo y capacitación local',
  },
  {
    codigo: 'EJECUCION_PIM',
    dimension: 'Economía y Canon',
    nombre: 'Ejecución presupuestal municipal (Devengado / PIM)',
    unidad: '%',
    fuenteOficial: 'MEF Consulta Amigable',
    descripcion: 'Porcentaje de avance del gasto público distrital respecto al PIM autorizado.',
  },
];

/**
 * Datos referenciales ilustrativos SOLO para demostración cuando el usuario pulsa
 * "Cargar muestra referencial ilustrativa"; etiquetados explícitamente como esReferencial: true.
 */
export const MUESTRA_REFERENCIAL_ILUSTRATIVA: SocioObservacion[] = [
  { indicadorCodigo: 'AGUA_RED', territorioNombre: 'Hualgayoc', ubigeo: '060703', anio: 2017, valor: 72.6, numerador: 3010, denominador: 4146, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'AGUA_RED', territorioNombre: 'Bambamarca', ubigeo: '060701', anio: 2017, valor: 78.4, numerador: 14120, denominador: 18010, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'AGUA_RED', territorioNombre: 'Chugur', ubigeo: '060702', anio: 2017, valor: 64.2, numerador: 620, denominador: 966, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'SANEAMIENTO', territorioNombre: 'Hualgayoc', ubigeo: '060703', anio: 2017, valor: 68.1, numerador: 2823, denominador: 4146, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'SANEAMIENTO', territorioNombre: 'Bambamarca', ubigeo: '060701', anio: 2017, valor: 71.5, numerador: 12877, denominador: 18010, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'SANEAMIENTO', territorioNombre: 'Chugur', ubigeo: '060702', anio: 2017, valor: 58.0, numerador: 560, denominador: 966, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'ELECTRICIDAD', territorioNombre: 'Hualgayoc', ubigeo: '060703', anio: 2017, valor: 89.4, numerador: 3707, denominador: 4146, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'ELECTRICIDAD', territorioNombre: 'Bambamarca', ubigeo: '060701', anio: 2017, valor: 91.2, numerador: 16425, denominador: 18010, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'ELECTRICIDAD', territorioNombre: 'Chugur', ubigeo: '060702', anio: 2017, valor: 82.0, numerador: 792, denominador: 966, meta: 100, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'IDH', territorioNombre: 'Hualgayoc', ubigeo: '060703', anio: 2019, valor: 0.412, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'IDH', territorioNombre: 'Bambamarca', ubigeo: '060701', anio: 2019, valor: 0.448, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
  { indicadorCodigo: 'IDH', territorioNombre: 'Chugur', ubigeo: '060702', anio: 2019, valor: 0.391, fuente: 'Muestra ilustrativa (no oficial)', esReferencial: true },
];

export function parseCsvSocioeconomico(csvText: string): {
  observaciones: SocioObservacion[];
  errores: string[];
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { observaciones: [], errores: ['El CSV debe contener encabezado y al menos una fila.'] };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idxInd = headers.indexOf('indicador_codigo');
  const idxTer = headers.indexOf('territorio');
  const idxAnio = headers.indexOf('anio');
  const idxVal = headers.indexOf('valor');
  const idxFuente = headers.indexOf('fuente');
  const idxNum = headers.indexOf('numerador');
  const idxDen = headers.indexOf('denominador');

  if (idxInd === -1 || idxTer === -1 || idxAnio === -1 || idxVal === -1) {
    return {
      observaciones: [],
      errores: ['Columnas requeridas: indicador_codigo,territorio,anio,valor (opcionales: fuente,numerador,denominador)'],
    };
  }

  const observaciones: SocioObservacion[] = [];
  const errores: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const indicadorCodigo = cols[idxInd];
    const territorioNombre = cols[idxTer];
    const anio = Number(cols[idxAnio]);
    const valorRaw = cols[idxVal];
    const valor = valorRaw === '' || valorRaw.toUpperCase() === 'N/D' ? null : Number(valorRaw);

    if (!indicadorCodigo || !territorioNombre || !Number.isFinite(anio)) {
      errores.push(`Fila ${i + 1}: datos obligatorios inválidos.`);
      continue;
    }

    observaciones.push({
      indicadorCodigo,
      territorioNombre,
      anio,
      valor: valor !== null && Number.isFinite(valor) ? valor : null,
      numerador: idxNum !== -1 && cols[idxNum] ? Number(cols[idxNum]) : undefined,
      denominador: idxDen !== -1 && cols[idxDen] ? Number(cols[idxDen]) : undefined,
      meta: 100,
      fuente: idxFuente !== -1 && cols[idxFuente] ? cols[idxFuente] : 'Importación CSV autorizada',
      esReferencial: false,
    });
  }

  return { observaciones, errores };
}
