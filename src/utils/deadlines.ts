import type { ConfiguracionSistema, Expediente, NivelCriticidadCodigo, TipoCalculoPlazo } from '../types/domain';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generarCodigoExpediente(existentes: Set<string> = new Set()): string {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 25; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    const candidate = `CC-${year}-${suffix}`;
    if (!existentes.has(candidate)) return candidate;
  }
  return `CC-${year}-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export function generarCredencialAnonima(): string {
  let a = '';
  let b = '';
  for (let i = 0; i < 4; i++) a += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  for (let i = 0; i < 3; i++) b += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return `KEY-${a}-${b}`;
}

export function sumarHoras(fechaIso: string, horas: number, tipo: TipoCalculoPlazo): string {
  const date = new Date(fechaIso);
  if (tipo === 'calendario') {
    date.setHours(date.getHours() + horas);
    return date.toISOString();
  }
  // En días hábiles: cada 24h equivale a 1 día hábil (saltando sábados y domingos)
  const diasHabiles = Math.ceil(horas / 24);
  return sumarDias(fechaIso, diasHabiles, 'habiles');
}

export function sumarDias(fechaIso: string, dias: number, tipo: TipoCalculoPlazo): string {
  const date = new Date(fechaIso);
  if (tipo === 'calendario') {
    date.setDate(date.getDate() + dias);
    return date.toISOString();
  }
  let agregados = 0;
  while (agregados < dias) {
    date.setDate(date.getDate() + 1);
    const day = date.getDay();
    if (day !== 0 && day !== 6) {
      agregados++;
    }
  }
  return date.toISOString();
}

export function obtenerPlazoDiasPorCriticidad(
  criticidad: NivelCriticidadCodigo,
  config: ConfiguracionSistema
): number {
  if (criticidad === 'N1') return config.plazoN1Dias;
  if (criticidad === 'N2') return config.plazoN2Dias;
  return config.plazoN3Dias;
}

export interface EstadoPlazoInfo {
  fechaObjetivo: string;
  diasTranscurridos: number;
  diasRestantes: number;
  estado: 'en_plazo' | 'por_vencer' | 'vencido' | 'cerrado';
  etiqueta: string;
}

export function calcularEstadoPlazo(expediente: Expediente): EstadoPlazoInfo {
  const fechaInicio = new Date(expediente.fechaAsignacionCriticidad ?? expediente.fechaRegistro);
  const ahora = new Date();
  const msPorDia = 1000 * 60 * 60 * 24;
  const diasTranscurridos = Math.max(0, Math.floor((ahora.getTime() - fechaInicio.getTime()) / msPorDia));

  const fechaObjetivo =
    expediente.fechaLimiteResolucion ??
    (expediente.etapaActual === 2 && expediente.fechaLimiteEtapa2
      ? expediente.fechaLimiteEtapa2
      : expediente.fechaLimiteEtapa1);

  if (expediente.estado === 'CERRADO' || expediente.estado === 'ARCHIVADO') {
    return {
      fechaObjetivo,
      diasTranscurridos,
      diasRestantes: 0,
      estado: 'cerrado',
      etiqueta: 'Cerrado',
    };
  }

  const target = new Date(fechaObjetivo);
  const diasRestantes = Math.ceil((target.getTime() - ahora.getTime()) / msPorDia);

  if (diasRestantes < 0) {
    return {
      fechaObjetivo,
      diasTranscurridos,
      diasRestantes,
      estado: 'vencido',
      etiqueta: `Vencido hace ${Math.abs(diasRestantes)} d`,
    };
  }

  if (diasRestantes <= 2) {
    return {
      fechaObjetivo,
      diasTranscurridos,
      diasRestantes,
      estado: 'por_vencer',
      etiqueta: diasRestantes === 0 ? 'Vence hoy' : `Vence en ${diasRestantes} d`,
    };
  }

  return {
    fechaObjetivo,
    diasTranscurridos,
    diasRestantes,
    estado: 'en_plazo',
    etiqueta: `${diasRestantes} d restantes`,
  };
}

export function formatearFecha(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatearFechaHora(iso?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
