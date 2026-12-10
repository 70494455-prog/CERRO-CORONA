import {
  CERRO_CORONA_CENTER,
  LOCALIDADES_INFLUENCIA_CERRO_CORONA,
} from '../../../data/territorioPeru';
import type {
  EstadoExpedienteCodigo,
  Expediente,
  GrupoInteresCodigo,
  NivelCriticidadCodigo,
  TipoCasoCodigo,
} from '../../../types/domain';
import { calcularEstadoPlazo } from '../../../utils/deadlines';

export type Mapa360Tab = 'mapa01' | 'mapa02' | 'mapa03' | 'mapa04';

export type PrecisionGeo = 'exacta' | 'referencia' | 'no_mapeable';

export interface ExpedienteGeo extends Expediente {
  lat?: number;
  lng?: number;
  precisionGeo: PrecisionGeo;
  fuenteGeo: string;
  regionNorm: string;
  provinciaNorm: string;
  distritoNorm: string;
  comunidadNorm: string;
  anioHecho: number;
  anioRegistro: number;
  tieneRespuesta: boolean;
  tieneCompromiso: boolean;
  esVencido: boolean;
  // Campos documentales para registros históricos 2008–2026
  esHistorico?: boolean;
  conteoCaso?: number;
  nivelRegistro?: string;
  tipoOriginalCSV?: string;
  estadoOriginal?: string;
  gravedadOriginal?: string;
  recurrente?: string;
  precisionOriginalCSV?: string;
  proyecto?: string;
  canalIngresoCSV?: string;
  respuestaHistorica?: string;
  compromisosHistoricos?: string;
  responsableHistorico?: string;
  escaladoA?: string;
  fuenteBibliografica?: string;
  enlaces?: string[];
  contaminacion?: string;
  tipoContaminacion?: string;
  verificacionDocumental?: string;
  hallazgoOficial?: string;
  urlsOficiales?: string[];
  alcanceEvidencia?: string;
}

export interface Filtro360State {
  busqueda: string;
  region: string;
  provincia: string;
  distrito: string;
  comunidad: string;
  tipoCaso: TipoCasoCodigo | 'TODOS';
  criticidad: NivelCriticidadCodigo | 'SIN_ASIGNAR' | 'TODOS';
  estado: EstadoExpedienteCodigo | 'TODOS';
  grupo: GrupoInteresCodigo | 'TODOS';
  anio: string; // 'TODOS' o '2026', etc.
  soloConRespuesta: boolean;
  soloConCompromiso: boolean;
  soloVencidos: boolean;
  soloMapeables: boolean;
}

export const INITIAL_FILTROS_360: Filtro360State = {
  busqueda: '',
  region: 'TODOS',
  provincia: 'TODOS',
  distrito: 'TODOS',
  comunidad: 'TODOS',
  tipoCaso: 'TODOS',
  criticidad: 'TODOS',
  estado: 'TODOS',
  grupo: 'TODOS',
  anio: 'TODOS',
  soloConRespuesta: false,
  soloConCompromiso: false,
  soloVencidos: false,
  soloMapeables: false,
};

export interface Capas360State {
  mapaBase: 'satelite' | 'calles' | 'topo';
  opacidadBase: number;
  limites: boolean;
  comunidades: boolean;
  expedientes: boolean;
  hidrografia: boolean;
  etiquetas: boolean;
  georradar: boolean;
  georradarKm: number;
}

export const INITIAL_CAPAS_360: Capas360State = {
  mapaBase: 'satelite',
  opacidadBase: 100,
  limites: true,
  comunidades: true,
  expedientes: true,
  hidrografia: true,
  etiquetas: true,
  georradar: false,
  georradarKm: 5,
};

export interface SavedQuery360 {
  id: string;
  nombre: string;
  mapa: Mapa360Tab;
  filtros: Filtro360State;
  favorito: boolean;
  fechaGuardado: string;
}

export interface SocioIndicadorCatalogo {
  codigo: string;
  dimension: 'Desarrollo Humano' | 'Servicios Básicos' | 'Pobreza y Vulnerabilidad' | 'Educación y Salud' | 'Economía y Canon';
  nombre: string;
  unidad: string;
  fuenteOficial: string;
  descripcion: string;
  temaExpedienteAsociado?: string;
}

export interface SocioObservacion {
  indicadorCodigo: string;
  territorioNombre: string; // e.g. 'Hualgayoc', 'Bambamarca', 'Chugur'
  ubigeo?: string;
  anio: number;
  valor: number | null;
  numerador?: number;
  denominador?: number;
  meta?: number;
  fuente: string;
  esReferencial?: boolean;
}

export function enriquecerExpedienteGeo(exp: Expediente): ExpedienteGeo {
  const extra = exp.datosEspecificosGrupo ?? {};
  let lat: number | undefined;
  let lng: number | undefined;
  let precisionGeo: PrecisionGeo = 'no_mapeable';
  let fuenteGeo = 'Sin coordenadas declaradas';

  // 1. Coordenadas explícitas capturadas en el formulario (Mapa o WGS84)
  if (extra.coordenadas) {
    const parts = extra.coordenadas.split(',').map((s) => parseFloat(s.trim()));
    if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      if (Math.abs(parts[0]) <= 90 && Math.abs(parts[1]) <= 180) {
        lat = parts[0];
        lng = parts[1];
        precisionGeo = 'exacta';
        fuenteGeo = 'Coordenada registrada en formulario';
      }
    }
  }

  // 2. Referencia territorial por comunidad / sector conocido (sin inventar punto exacto)
  const lugarLower = `${exp.lugarComunidad} ${extra.localidad ?? ''} ${extra.comunidadOrigen ?? ''}`.toLowerCase();
  if (lat === undefined) {
    const matched = LOCALIDADES_INFLUENCIA_CERRO_CORONA.find((loc) => {
      const token = loc.nombre
        .replace('Caserío ', '')
        .replace('C.P. ', '')
        .replace('Dentro de Cerro Corona (Tajo / Planta / Garita)', 'cerro corona')
        .toLowerCase();
      return lugarLower.includes(token);
    });

    if (matched) {
      lat = matched.lat;
      lng = matched.lng;
      precisionGeo = 'referencia';
      fuenteGeo = `Referencia de localidad (${matched.nombre})`;
    } else if (lugarLower.includes('planta') || lugarLower.includes('tajo') || lugarLower.includes('garita') || lugarLower.includes('mina')) {
      lat = CERRO_CORONA_CENTER.lat;
      lng = CERRO_CORONA_CENTER.lng;
      precisionGeo = 'referencia';
      fuenteGeo = 'Referencia operación Mina Cerro Corona';
    }
  }

  const regionNorm = extra.region || 'Cajamarca';
  const provinciaNorm = extra.provincia || 'Hualgayoc';
  const distritoNorm = extra.distrito || 'Hualgayoc';
  const comunidadNorm =
    extra.localidad ||
    extra.comunidadOrigen ||
    exp.lugarComunidad ||
    'Sin localidad especificada';

  const anioHecho = Number((exp.fechaAcontecimiento || exp.fechaRegistro).slice(0, 4)) || new Date().getFullYear();
  const anioRegistro = Number(exp.fechaRegistro.slice(0, 4)) || new Date().getFullYear();
  const tieneRespuesta = exp.respuestas.length > 0;
  const tieneCompromiso = Boolean(exp.planAccion && exp.planAccion.actividades.length > 0);
  const esVencido = calcularEstadoPlazo(exp).estado === 'vencido';

  return {
    ...exp,
    lat,
    lng,
    precisionGeo,
    fuenteGeo,
    regionNorm,
    provinciaNorm,
    distritoNorm,
    comunidadNorm,
    anioHecho,
    anioRegistro,
    tieneRespuesta,
    tieneCompromiso,
    esVencido,
  };
}

export function filtrarExpedientes360(lista: ExpedienteGeo[], f: Filtro360State): ExpedienteGeo[] {
  const q = f.busqueda.trim().toLowerCase();
  return lista.filter((e) => {
    if (f.region !== 'TODOS' && e.regionNorm !== f.region) return false;
    if (f.provincia !== 'TODOS' && e.provinciaNorm !== f.provincia) return false;
    if (f.distrito !== 'TODOS' && e.distritoNorm !== f.distrito) return false;
    if (f.comunidad !== 'TODOS' && !e.comunidadNorm.toLowerCase().includes(f.comunidad.toLowerCase())) {
      return false;
    }
    if (f.tipoCaso !== 'TODOS' && e.tipoCaso !== f.tipoCaso) return false;
    if (f.criticidad === 'SIN_ASIGNAR' && e.criticidad !== undefined) return false;
    if (f.criticidad !== 'TODOS' && f.criticidad !== 'SIN_ASIGNAR' && e.criticidad !== f.criticidad) return false;
    if (f.estado !== 'TODOS' && e.estado !== f.estado) return false;
    if (f.grupo !== 'TODOS' && e.grupoCodigo !== f.grupo) return false;
    if (f.anio !== 'TODOS' && String(e.anioRegistro) !== f.anio && String(e.anioHecho) !== f.anio) {
      return false;
    }
    if (f.soloConRespuesta && !e.tieneRespuesta) return false;
    if (f.soloConCompromiso && !e.tieneCompromiso) return false;
    if (f.soloVencidos && !e.esVencido) return false;
    if (f.soloMapeables && e.precisionGeo === 'no_mapeable') return false;

    if (q) {
      const coords = e.lat !== undefined && e.lng !== undefined ? `${e.lat.toFixed(4)},${e.lng.toFixed(4)}` : '';
      const hit =
        e.codigoExpediente.toLowerCase().includes(q) ||
        e.asunto.toLowerCase().includes(q) ||
        e.descripcion.toLowerCase().includes(q) ||
        e.lugarComunidad.toLowerCase().includes(q) ||
        e.comunidadNorm.toLowerCase().includes(q) ||
        e.distritoNorm.toLowerCase().includes(q) ||
        e.solicitanteNombrePublico.toLowerCase().includes(q) ||
        (e.tipoOriginalCSV ?? '').toLowerCase().includes(q) ||
        (e.fuenteBibliografica ?? '').toLowerCase().includes(q) ||
        (e.hallazgoOficial ?? '').toLowerCase().includes(q) ||
        coords.includes(q);
      if (!hit) return false;
    }

    return true;
  });
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calcularDeltaValores(a: number, b: number): {
  delta: number;
  variacionPct: number | null;
  textoPct: string;
} {
  const delta = b - a;
  if (a <= 0) {
    return {
      delta,
      variacionPct: null,
      textoPct: b > 0 ? 'N/D (base 0)' : '0.0%',
    };
  }
  const pct = (delta / a) * 100;
  const sign = pct > 0 ? '+' : '';
  return {
    delta,
    variacionPct: pct,
    textoPct: `${sign}${pct.toFixed(1)}%`,
  };
}
