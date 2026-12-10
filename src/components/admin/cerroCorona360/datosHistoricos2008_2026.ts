import rawHistoricoJson from '../../../data/historico2008_2026.json';
import type {
  EstadoExpedienteCodigo,
  GrupoInteresCodigo,
  NivelCriticidadCodigo,
  TipoCasoCodigo,
} from '../../../types/domain';
import type { ExpedienteGeo, PrecisionGeo } from './types360';

export interface RegistroHistoricoRaw {
  Codigo: string;
  Anio: string;
  Fecha: string;
  Tipo: string;
  Categoria: string;
  Subcategoria: string;
  Gravedad: string;
  Estado: string;
  Estado_Original: string;
  Recurrente: string;
  Nivel_Registro: string;
  Conteo_Caso: string;
  Proyecto: string;
  Tipo_Solicitante: string;
  Comunidad: string;
  Comunidad_Texto_Original: string;
  Distrito: string;
  Provincia: string;
  Region: string;
  Pais: string;
  Latitud: string;
  Longitud: string;
  Precision_Ubicacion: string;
  Mapeable: string;
  Fuente_Coordenada: string;
  Canal_Ingreso: string;
  Tiene_Respuesta: string;
  Tiene_Compromiso: string;
  Descripcion: string;
  Respuesta: string;
  Compromisos: string;
  Responsable: string;
  Escalado_A: string;
  Fuente: string;
  Enlaces: string;
  Contaminacion: string;
  Tipo_Contaminacion: string;
  'Verificacion documental': string;
  'Hallazgo oficial': string;
  'URL oficial consultada': string;
  'Alcance de evidencia': string;
}

function excelSerialOrDateToIso(fechaStr: string, anioFallback: string): string {
  const s = (fechaStr || '').trim();
  const y = Number(anioFallback) || 2008;
  if (!s) return `${y}-01-01`;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split('/');
    return `${yyyy}-${mm}-${dd}`;
  }
  const num = Number(s);
  if (Number.isFinite(num) && num > 20000 && num < 80000) {
    const ms = Math.round((num - 25569) * 86400 * 1000);
    return new Date(ms).toISOString().slice(0, 10);
  }
  return `${y}-01-01`;
}

function mapTipoCasoHistorico(tipo: string): TipoCasoCodigo {
  const t = (tipo || '').toLowerCase();
  if (t.includes('queja')) return 'QUEJA';
  if (t.includes('reclamo')) return 'RECLAMO';
  if (t.includes('fiscaliz') || t.includes('hallazgo') || t.includes('ambiental')) return 'REPORTE';
  if (t.includes('consulta') || t.includes('registro agregado')) return 'CONSULTA';
  if (t.includes('sugerencia')) return 'SUGERENCIAS';
  return 'SOLICITUD';
}

function mapCriticidadHistorico(gravedad: string): NivelCriticidadCodigo | undefined {
  const g = (gravedad || '').toLowerCase().trim();
  if (g === 'alto' || g === 'alta' || g === 'n1') return 'N1';
  if (g === 'medio' || g === 'media' || g === 'n2') return 'N2';
  return undefined;
}

function mapEstadoHistorico(estado: string): EstadoExpedienteCodigo {
  const e = (estado || '').toLowerCase();
  if (e.includes('retirado')) return 'ARCHIVADO';
  if (
    e.includes('resuelto') ||
    e.includes('acuerdo documentado') ||
    e.includes('cumplimiento informado') ||
    e.includes('procedimiento concluido') ||
    e.includes('rectificación emitida') ||
    e.includes('conformidad otorgada') ||
    e.includes('entrega de tres viviendas') ||
    e.includes('obra reportada') ||
    e === 'aprobado'
  ) {
    return 'CERRADO';
  }
  if (e.includes('apelación') || e.includes('escalamiento')) return 'EN_APELACION';
  if (
    e.includes('parcial') ||
    e.includes('cierre colectivo') ||
    e.includes('sanción') ||
    e.includes('responsabilidad') ||
    e.includes('medida correctiva') ||
    e.includes('compensación')
  ) {
    return 'RESPUESTA_ENVIADA';
  }
  if (e.includes('observación') || e.includes('proceso') || e.includes('pendiente')) {
    return 'EN_EJECUCION';
  }
  return 'EN_INVESTIGACION';
}

function mapGrupoHistorico(solicitante: string): GrupoInteresCodigo {
  const s = (solicitante || '').toLowerCase();
  if (
    s.includes('poblaci') ||
    s.includes('comunidad') ||
    s.includes('caser') ||
    s.includes('propietario') ||
    s.includes('regante') ||
    s.includes('familia') ||
    s.includes('vecino') ||
    s.includes('organizaci') ||
    s.includes('ronda') ||
    s.includes('frente') ||
    s.includes('asociaci') ||
    s.includes('junta')
  ) {
    return 'COMUNIDAD';
  }
  if (
    s.includes('autoridad') ||
    s.includes('municip') ||
    s.includes('oefa') ||
    s.includes('senace') ||
    s.includes('defensor') ||
    s.includes('entidad') ||
    s.includes('estado') ||
    s.includes('minem')
  ) {
    return 'AUTORIDADES';
  }
  if (s.includes('contratista')) return 'CONTRATISTAS';
  if (s.includes('proveedor')) return 'PROVEEDORES';
  if (s.includes('trabajador') || s.includes('colaborador')) return 'TRABAJADORES';
  return 'OTROS';
}

function normalizeDistrito(distrito: string): string {
  const d = (distrito || '').trim();
  const dl = d.toLowerCase();
  if (dl === 'hualgayoc' || dl.startsWith('hualgayoc (')) return 'Hualgayoc';
  if (dl === 'bambamarca') return 'Bambamarca';
  if (dl === 'chugur') return 'Chugur';
  if (dl === 'la encañada') return 'La Encañada';
  if (dl === 'cajamarca') return 'Cajamarca';
  if (dl === 'celendín') return 'Celendín';
  return d || 'Sin desglose distrital';
}

function splitLinks(val: string): string[] {
  return (val || '')
    .split(/\r?\n|;\s*/)
    .map((s) => s.trim())
    .filter((s) => s.startsWith('http://') || s.startsWith('https://'));
}

export function convertirRegistroHistoricoAGeo(row: RegistroHistoricoRaw): ExpedienteGeo {
  const codigo = (row.Codigo || '').trim() || `HIST-${Math.random().toString(36).slice(2, 8)}`;
  const anioNum = Number(row.Anio) || 2008;
  const fechaIso = excelSerialOrDateToIso(row.Fecha, String(anioNum));
  const fechaRegistroIso = `${fechaIso}T12:00:00.000Z`;

  const latParsed = parseFloat(row.Latitud);
  const lngParsed = parseFloat(row.Longitud);
  const hasCoords = Number.isFinite(latParsed) && Number.isFinite(lngParsed);
  const esMapeable =
    (row.Mapeable || '').trim().toLowerCase() === 'sí' ||
    (row.Mapeable || '').trim().toLowerCase() === 'si';

  let precisionGeo: PrecisionGeo = 'no_mapeable';
  let lat: number | undefined;
  let lng: number | undefined;

  if (esMapeable && hasCoords) {
    lat = latParsed;
    lng = lngParsed;
    precisionGeo = row.Precision_Ubicacion === 'Punto técnico documentado' ? 'exacta' : 'referencia';
  }

  const respFlag = (row.Tiene_Respuesta || '').trim().toLowerCase();
  const tieneRespuesta = respFlag === 'sí' || respFlag === 'si';
  const compRaw = (row.Tiene_Compromiso || '').trim();
  const tieneCompromiso =
    compRaw !== '' && !['no documentado', 'no aplica', 'dato agregado', 'no'].includes(compRaw.toLowerCase());

  const conteoCaso = Number(row.Conteo_Caso) === 1 ? 1 : 0;
  const distritoNorm = normalizeDistrito(row.Distrito);
  const provinciaNorm = (row.Provincia || 'Hualgayoc').trim();
  const regionNorm = (row.Region || 'Cajamarca').trim();
  const comunidadNorm = (row.Comunidad || row.Comunidad_Texto_Original || 'Sin localidad específica').trim();

  const criticidad = mapCriticidadHistorico(row.Gravedad);
  const estado = mapEstadoHistorico(row.Estado);
  const tipoCaso = mapTipoCasoHistorico(row.Tipo);
  const grupoCodigo = mapGrupoHistorico(row.Tipo_Solicitante);
  const enlaces = splitLinks(row.Enlaces);
  const urlsOficiales = splitLinks(row['URL oficial consultada']);

  return {
    id: `hist-${codigo}`,
    codigoExpediente: codigo,
    grupoCodigo,
    modalidad: 'identificada',
    solicitanteNombrePublico: row.Tipo_Solicitante || 'Registro histórico documental',
    tipoCaso,
    asunto: `${row.Categoria || 'Gestión territorial'}: ${row.Subcategoria || row.Tipo || codigo}`,
    descripcion: row.Descripcion || 'Registro histórico documentado.',
    fechaAcontecimiento: fechaIso,
    fechaRegistro: fechaRegistroIso,
    fichaCodigo: 'SOMMA-P03.11-F04',
    etapaActual: estado === 'CERRADO' || estado === 'ARCHIVADO' || estado === 'RESPUESTA_ENVIADA' ? 3 : 2,
    fechaLimiteEtapa1: fechaRegistroIso,
    lugarComunidad:
      row.Distrito && !comunidadNorm.toLowerCase().includes(row.Distrito.toLowerCase())
        ? `${comunidadNorm} (${row.Distrito})`
        : comunidadNorm,
    datosEspecificosGrupo: {
      region: regionNorm,
      provincia: provinciaNorm,
      distrito: distritoNorm,
      localidad: comunidadNorm,
      ...(hasCoords ? { coordenadas: `${latParsed.toFixed(6)}, ${lngParsed.toFixed(6)}` } : {}),
    },
    evidencias: [],
    estado,
    criticidad,
    fechaCierre: estado === 'CERRADO' ? fechaRegistroIso : undefined,
    areaInvolucrada: row.Responsable || 'Histórico documental',
    investigacion: row['Hallazgo oficial']
      ? {
          evaluacionConjunta: row['Hallazgo oficial'],
          hallazgos: row['Verificacion documental'] || row.Fuente || 'Registro documental histórico',
          esQuejaOReclamo: tipoCaso === 'QUEJA' || tipoCaso === 'RECLAMO',
          fechaRegistro: fechaRegistroIso,
        }
      : undefined,
    respuestas:
      tieneRespuesta && row.Respuesta
        ? [
            {
              id: `resp-${codigo}`,
              etapa: 3,
              asunto: `Respuesta documentada (${codigo})`,
              contenido: row.Respuesta,
              revisionLegalAplicada: false,
              fechaEmision: fechaRegistroIso,
            },
          ]
        : [],
    planAccion:
      tieneCompromiso && row.Compromisos
        ? {
            id: `plan-${codigo}`,
            resumen: row.Compromisos,
            actividades: [
              {
                id: `act-${codigo}`,
                actividad: 'Compromiso / Medida histórica',
                descripcion: row.Compromisos,
                areaResponsable: row.Responsable || 'Área correspondiente',
                responsableAsignado: row.Responsable || 'Según archivo documental',
                fechaInicio: fechaIso,
                fechaLimite: fechaIso,
                estadoEjecucion: estado === 'CERRADO' ? 'Completada' : 'Pendiente',
              },
            ],
            fechaCreacion: fechaRegistroIso,
          }
        : undefined,
    historialEstados: [],
    ampliacionesPlazo: [],
    lat,
    lng,
    precisionGeo,
    fuenteGeo: `${row.Precision_Ubicacion || 'Referencia histórica'}${!esMapeable ? ' (No mapeable en pin puntual)' : ''}`,
    regionNorm,
    provinciaNorm,
    distritoNorm,
    comunidadNorm,
    anioHecho: anioNum,
    anioRegistro: anioNum,
    tieneRespuesta,
    tieneCompromiso,
    esVencido: false,
    esHistorico: true,
    conteoCaso,
    nivelRegistro: row.Nivel_Registro,
    tipoOriginalCSV: row.Tipo,
    estadoOriginal: row.Estado_Original ? `${row.Estado} (Orig: ${row.Estado_Original})` : row.Estado,
    gravedadOriginal: row.Gravedad,
    recurrente: row.Recurrente,
    precisionOriginalCSV: row.Precision_Ubicacion,
    proyecto: row.Proyecto,
    canalIngresoCSV: row.Canal_Ingreso,
    respuestaHistorica: row.Respuesta,
    compromisosHistoricos: row.Compromisos,
    responsableHistorico: row.Responsable,
    escaladoA: row.Escalado_A,
    fuenteBibliografica: row.Fuente,
    enlaces,
    contaminacion: row.Contaminacion,
    tipoContaminacion: row.Tipo_Contaminacion,
    verificacionDocumental: row['Verificacion documental'],
    hallazgoOficial: row['Hallazgo oficial'],
    urlsOficiales,
    alcanceEvidencia: row['Alcance de evidencia'],
  };
}

/**
 * Base histórica consolidada 2008–2026 (190 registros del archivo Excel institucional).
 */
export const HISTORICO_CERRO_CORONA_2008_2026: ExpedienteGeo[] = (
  rawHistoricoJson as RegistroHistoricoRaw[]
).map(convertirRegistroHistoricoAGeo);

/**
 * Parser RFC-4180 compatible con saltos de línea dentro de celdas entrecomilladas
 * para importar futuros CSV exportados desde Excel.
 */
export function parseCsvHistoricoCerroCorona(csvText: string): ExpedienteGeo[] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const firstLine = cleanText.split(/\r?\n/)[0] || '';
  const delimiter = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';

  const rows: string[][] = [];
  let curRow: string[] = [];
  let curField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        curField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        curField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      curRow.push(curField);
      curField = '';
    } else if (ch === '\r' && next === '\n') {
      curRow.push(curField);
      rows.push(curRow);
      curRow = [];
      curField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      curRow.push(curField);
      rows.push(curRow);
      curRow = [];
      curField = '';
    } else {
      curField += ch;
    }
  }
  if (curField.length > 0 || curRow.length > 0) {
    curRow.push(curField);
    rows.push(curRow);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  const out: ExpedienteGeo[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    if (!cells.some((c) => c.trim() !== '')) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? '').trim();
    });
    if (!obj.Codigo) continue;
    out.push(convertirRegistroHistoricoAGeo(obj as unknown as RegistroHistoricoRaw));
  }

  return out;
}
