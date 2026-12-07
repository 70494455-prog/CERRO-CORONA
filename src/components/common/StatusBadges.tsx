import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { ETAPAS_FLUJOGRAMA, NIVELES_CRITICIDAD, getEstadoMeta } from '../../data/catalogs';
import type {
  EstadoExpedienteCodigo,
  EstadoPerfil,
  Expediente,
  NivelCriticidadCodigo,
} from '../../types/domain';
import { calcularEstadoPlazo } from '../../utils/deadlines';

export const EstadoBadge: React.FC<{ estado: EstadoExpedienteCodigo }> = ({ estado }) => {
  const meta = getEstadoMeta(estado);
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.colorClass}`}>
      {meta.nombre}
    </span>
  );
};

export const CriticidadBadge: React.FC<{ criticidad?: NivelCriticidadCodigo }> = ({ criticidad }) => {
  if (!criticidad) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-500">
        Sin asignar
      </span>
    );
  }
  const meta = NIVELES_CRITICIDAD[criticidad];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}>
      <ShieldAlert className="h-3 w-3" />
      {meta.codigo} · {meta.nombre} ({meta.plazoDias}d)
    </span>
  );
};

export const PerfilEstadoBadge: React.FC<{ estado: EstadoPerfil }> = ({ estado }) => {
  const map: Record<EstadoPerfil, string> = {
    'Pendiente de aprobación': 'bg-amber-50 text-amber-800 border-amber-200',
    Aprobado: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rechazado: 'bg-rose-50 text-rose-700 border-rose-200',
    Suspendido: 'bg-slate-200 text-slate-700 border-slate-300',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${map[estado]}`}>
      {estado}
    </span>
  );
};

export const PlazoBadge: React.FC<{ expediente: Expediente }> = ({ expediente }) => {
  const info = calcularEstadoPlazo(expediente);
  if (info.estado === 'cerrado') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Cerrado
      </span>
    );
  }
  if (info.estado === 'vencido') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
        <AlertTriangle className="h-3.5 w-3.5" />
        {info.etiqueta}
      </span>
    );
  }
  if (info.estado === 'por_vencer') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        <Clock className="h-3.5 w-3.5" />
        {info.etiqueta}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700">
      <Clock className="h-3.5 w-3.5" />
      {info.etiqueta}
    </span>
  );
};

export const FlujogramaResumen: React.FC<{
  etapaActual: 1 | 2 | 3;
  estado: EstadoExpedienteCodigo;
  modoDetallado?: boolean;
}> = ({ etapaActual, estado, modoDetallado = false }) => {
  const finalizado = estado === 'CERRADO' || estado === 'ARCHIVADO';

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          Flujograma de Atención del Expediente
        </h4>
        <span className="text-xs text-slate-500">Procedimiento SSYMA-P03.11-F04</span>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {ETAPAS_FLUJOGRAMA.map((item) => {
          const completada = finalizado || etapaActual > item.etapa;
          const activa = !finalizado && etapaActual === item.etapa;
          return (
            <div
              key={item.etapa}
              className={`relative rounded-lg border p-3 transition-all ${
                completada
                  ? 'border-emerald-200 bg-emerald-50/60'
                  : activa
                    ? 'border-amber-400 bg-white shadow-sm ring-1 ring-amber-300/60'
                    : 'border-slate-200 bg-white/60 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    completada
                      ? 'bg-emerald-600 text-white'
                      : activa
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {completada ? '✓' : item.etapa}
                </span>
                <span className="text-[11px] font-medium text-slate-500">{item.plazoTexto}</span>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-800">{item.titulo}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.resumenUsuario}</p>
              {modoDetallado && (
                <ul className="mt-2 space-y-1 border-t border-slate-200/70 pt-2 text-[11px] text-slate-500">
                  {item.actividadesProcedimiento.map((act) => (
                    <li key={act} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-slate-400" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
