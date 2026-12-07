import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  FileText,
  HardHat,
  Image as ImageIcon,
  Lock,
  ShieldCheck,
  Upload,
  Users,
  Briefcase,
} from 'lucide-react';
import { AREAS_CERRO_CORONA, GRUPOS_INTERES, TIPOS_CASO, getGrupoMeta } from '../../data/catalogs';
import { useAppStore } from '../../store/useAppStore';
import type {
  EvidenciaAdjunta,
  Expediente,
  GrupoInteresCodigo,
  ModalidadCaso,
  TipoCasoCodigo,
} from '../../types/domain';

interface Props {
  modoInicial?: ModalidadCaso;
  grupoInicial?: GrupoInteresCodigo;
  onSuccess?: (expediente: Expediente) => void;
  onCancelar?: () => void;
}

const GRUPO_ICON: Record<string, React.ReactNode> = {
  COMUNIDAD: <Users className="h-5 w-5" />,
  TRABAJADORES: <HardHat className="h-5 w-5" />,
  CONTRATISTAS: <Briefcase className="h-5 w-5" />,
};

export const CasoFormPorGrupo: React.FC<Props> = ({
  modoInicial = 'identificada',
  grupoInicial,
  onSuccess,
  onCancelar,
}) => {
  const { currentUser, perfiles, crearExpediente, config } = useAppStore();

  const gruposActivosHoy = useMemo(() => GRUPOS_INTERES.filter((g) => g.habilitadoHoy), []);

  const perfilesAprobados = useMemo(() => {
    if (!currentUser) return [];
    return perfiles.filter((p) => p.usuarioId === currentUser.id && p.estado === 'Aprobado');
  }, [currentUser, perfiles]);

  const [modalidad, setModalidad] = useState<ModalidadCaso>(
    currentUser && perfilesAprobados.length > 0 ? modoInicial : 'anonima'
  );

  const defaultGrupo: GrupoInteresCodigo = useMemo(() => {
    if (grupoInicial) return grupoInicial;
    if (modalidad === 'identificada' && perfilesAprobados.length > 0) {
      return perfilesAprobados[0].grupoCodigo;
    }
    return 'COMUNIDAD';
  }, [grupoInicial, modalidad, perfilesAprobados]);

  const [grupoCodigo, setGrupoCodigo] = useState<GrupoInteresCodigo>(defaultGrupo);
  const [tipoCaso, setTipoCaso] = useState<TipoCasoCodigo>('RECLAMO');
  const [asunto, setAsunto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [lugarComunidad, setLugarComunidad] = useState('');
  const [areaInvolucrada, setAreaInvolucrada] = useState('No estoy seguro / Derivar a Gestión Social');
  const [fechaAcontecimiento, setFechaAcontecimiento] = useState(new Date().toISOString().slice(0, 10));
  const [datosEspecificos, setDatosEspecificos] = useState<Record<string, string>>({});
  const [contactoOpcional, setContactoOpcional] = useState('');
  const [evidencias, setEvidencias] = useState<
    Array<{ tipo: EvidenciaAdjunta['tipo']; nombreArchivo: string; tamanoTexto: string; previewUrl?: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<Expediente | null>(null);
  const [copied, setCopied] = useState(false);

  const grupoMeta = getGrupoMeta(grupoCodigo);

  const perfilAprobadoActual = perfilesAprobados.find((p) => p.grupoCodigo === grupoCodigo);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, tipo: EvidenciaAdjunta['tipo']) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const tamanoTexto = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          setEvidencias((prev) => [
            ...prev,
            {
              tipo: 'fotografia',
              nombreArchivo: file.name,
              tamanoTexto,
              previewUrl: typeof reader.result === 'string' ? reader.result : undefined,
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        setEvidencias((prev) => [
          ...prev,
          { tipo, nombreArchivo: file.name, tamanoTexto },
        ]);
      }
    });
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (modalidad === 'identificada' && !perfilAprobadoActual) {
      setError('Necesita tener el perfil aprobado por el administrador para enviar un caso identificado con este grupo.');
      return;
    }

    for (const campo of grupoMeta.camposFormularioCaso) {
      if (campo.required && !datosEspecificos[campo.key]?.trim()) {
        setError(`Complete el campo requerido del grupo ${grupoMeta.nombre}: "${campo.label}".`);
        return;
      }
    }

    if (!asunto.trim() || !descripcion.trim() || !lugarComunidad.trim()) {
      setError('Complete el asunto, la descripción detallada y el lugar o comunidad relacionada.');
      return;
    }

    const res = crearExpediente({
      modalidad,
      grupoCodigo,
      tipoCaso,
      asunto,
      descripcion,
      lugarComunidad,
      areaInvolucrada:
        areaInvolucrada === 'No estoy seguro / Derivar a Gestión Social'
          ? 'Gerencia de Gestión y Desarrollo Social'
          : areaInvolucrada,
      fechaAcontecimiento,
      datosEspecificosGrupo: datosEspecificos,
      contactoOpcionalAnonimo: modalidad === 'anonima' ? contactoOpcional.trim() || undefined : undefined,
      evidencias,
    });

    if (!res.ok || !res.expediente) {
      setError(res.error ?? 'No se pudo registrar el expediente.');
      return;
    }

    setCreado(res.expediente);
    onSuccess?.(res.expediente);
  };

  if (creado) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Registro exitoso · {creado.fichaCodigo}
            </span>
            <h3 className="mt-1 text-xl font-bold text-slate-900">
              Expediente generado correctamente
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Su caso ha ingresado a la <strong>Etapa 1: Atención y registro</strong> (plazo máximo: 48 horas).
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Código Único de Expediente</p>
              <p className="mt-1 font-mono text-xl font-bold tracking-wider text-slate-900">
                {creado.codigoExpediente}
              </p>
            </div>
            {creado.credencialAnonima && (
              <div>
                <p className="text-xs font-medium text-amber-700">Credencial Privada Anónima</p>
                <p className="mt-1 font-mono text-xl font-bold tracking-wider text-amber-700">
                  {creado.credencialAnonima}
                </p>
              </div>
            )}
          </div>

          {creado.credencialAnonima && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <span>
                Guarde ambos códigos: son la única llave para consultar el estado y respuestas de su caso anónimo.
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `Código: ${creado.codigoExpediente} | Credencial: ${creado.credencialAnonima}`
                  );
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 font-semibold text-white hover:bg-amber-700"
              >
                <Copy className="h-3.5 w-3.5" />
                {copied ? 'Copiado' : 'Copiar acceso'}
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setCreado(null);
              setAsunto('');
              setDescripcion('');
              setDatosEspecificos({});
              setEvidencias([]);
            }}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Registrar otro caso
          </button>
          {onCancelar && (
            <button
              type="button"
              onClick={onCancelar}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Volver al seguimiento
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Selector de Modalidad */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">1. Modalidad de presentación</h3>
            <p className="text-xs text-slate-500">
              Puede registrar el caso con su cuenta aprobada o de forma anónima con código privado de seguimiento.
            </p>
          </div>
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              disabled={!currentUser}
              onClick={() => setModalidad('identificada')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                modalidad === 'identificada'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-40'
              }`}
            >
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Identificada
            </button>
            <button
              type="button"
              onClick={() => setModalidad('anonima')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                modalidad === 'anonima'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="h-4 w-4 text-amber-600" />
              Anónima
            </button>
          </div>
        </div>

        {modalidad === 'identificada' && currentUser && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs text-emerald-900">
            <strong>Titular verificado:</strong> {currentUser.nombres} {currentUser.apellidos} ·{' '}
            {currentUser.correo ?? currentUser.celular}
          </div>
        )}

        {modalidad === 'anonima' && (
          <div className="mt-4 space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
            <p>
              <strong>Protección de identidad:</strong> No solicitaremos sus datos personales. Al enviar, recibirá un{' '}
              <strong>Código de Expediente</strong> y una <strong>Credencial Privada</strong> para hacer seguimiento.
            </p>
            <div>
              <label className="block font-medium text-amber-950">
                Canal de contacto opcional (solo si desea recibir avisos de respuesta)
              </label>
              <input
                type="text"
                value={contactoOpcional}
                onChange={(e) => setContactoOpcional(e.target.value)}
                placeholder="Opcional: correo alternativo o número de contacto"
                className="mt-1 w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Selector de los 3 Grupos de Interés */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-base font-bold text-slate-900">2. Seleccione el Grupo de Interés</h3>
        <p className="text-xs text-slate-500">
          El formulario se adapta automáticamente según la perspectiva y requerimientos del grupo seleccionado.
        </p>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {gruposActivosHoy.map((grupo) => {
            const selected = grupoCodigo === grupo.codigo;
            const aprobado = perfilesAprobados.some((p) => p.grupoCodigo === grupo.codigo);
            const disabledIdentificado = modalidad === 'identificada' && !aprobado;

            return (
              <button
                key={grupo.codigo}
                type="button"
                onClick={() => {
                  setGrupoCodigo(grupo.codigo);
                  setDatosEspecificos({});
                }}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                  selected
                    ? 'border-amber-500 bg-amber-50/50 ring-2 ring-amber-400/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      selected ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {GRUPO_ICON[grupo.codigo]}
                  </div>
                  {modalidad === 'identificada' && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        aprobado ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {aprobado ? 'Perfil aprobado' : 'Sin aprobar'}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-bold text-slate-900">{grupo.nombre}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{grupo.resumen}</p>
                {disabledIdentificado && (
                  <p className="mt-2 text-[11px] font-medium text-rose-600">
                    Requiere aprobación para envío identificado (o cambie a modalidad Anónima).
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {/* Guía contextual del grupo seleccionado */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          <span className="font-semibold text-slate-900">Enfoque para {grupoMeta.nombre}:</span> {grupoMeta.enfoque}
        </div>
      </div>

      {/* Formulario Dinámico del Grupo + Datos Generales */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            3. Detalle del caso · Formulario {grupoMeta.nombre}
          </h3>
          <p className="text-xs text-slate-500">Complete los datos para iniciar la atención en el flujograma.</p>
        </div>

        {/* Tipo de caso */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Tipo de caso
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {TIPOS_CASO.map((t) => (
              <button
                key={t.codigo}
                type="button"
                onClick={() => setTipoCaso(t.codigo)}
                title={t.descripcion}
                className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold transition ${
                  tipoCaso === t.codigo
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t.nombre}
              </button>
            ))}
          </div>
        </div>

        {/* Campos específicos del grupo */}
        <div className="grid gap-4 rounded-xl border border-amber-200/80 bg-amber-50/30 p-4 md:grid-cols-3">
          {grupoMeta.camposFormularioCaso.map((campo) => (
            <div key={campo.key}>
              <label className="block text-xs font-semibold text-slate-700">
                {campo.label} {campo.required && <span className="text-rose-600">*</span>}
              </label>
              {campo.type === 'select' ? (
                <select
                  value={datosEspecificos[campo.key] ?? ''}
                  onChange={(e) => setDatosEspecificos((p) => ({ ...p, [campo.key]: e.target.value }))}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-amber-500 focus:outline-none"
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
                  value={datosEspecificos[campo.key] ?? ''}
                  onChange={(e) => setDatosEspecificos((p) => ({ ...p, [campo.key]: e.target.value }))}
                  placeholder={campo.placeholder}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-amber-500 focus:outline-none"
                />
              )}
            </div>
          ))}
        </div>

        {/* Campos estándar */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Asunto resumido <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              placeholder="Ej. Incremento de polvo en vía principal / Condición insegura en plataforma"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Lugar, frente o comunidad relacionada <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={lugarComunidad}
              onChange={(e) => setLugarComunidad(e.target.value)}
              placeholder="Ej. Caserío El Tingo / Planta de Procesos / Garita Norte"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Fecha del acontecimiento <span className="text-rose-600">*</span>
            </label>
            <input
              type="date"
              value={fechaAcontecimiento}
              onChange={(e) => setFechaAcontecimiento(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Área involucrada (si se conoce)
            </label>
            <select
              value={areaInvolucrada}
              onChange={(e) => setAreaInvolucrada(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="No estoy seguro / Derivar a Gestión Social">
                No estoy seguro / Derivar a Gerencia de Gestión y Desarrollo Social
              </option>
              {config.areasCatalogo.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Descripción detallada <span className="text-rose-600">*</span>
            </label>
            <textarea
              rows={4}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Describa qué ocurrió, cuándo, quiénes estuvieron presentes y qué solución o respuesta espera..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Evidencias */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-800">Documentos adjuntos, fotografías y evidencias</p>
              <p className="text-[11px] text-slate-500">
                Adjunte fotos del lugar, actas, cartas o archivos de respaldo.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <ImageIcon className="h-4 w-4 text-amber-600" />
                Subir fotografía
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'fotografia')}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                <Upload className="h-4 w-4 text-sky-600" />
                Adjuntar documento
                <input
                  type="file"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, 'documento')}
                />
              </label>
            </div>
          </div>

          {evidencias.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {evidencias.map((ev, idx) => (
                <div
                  key={`${ev.nombreArchivo}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                    <span className="truncate font-medium text-slate-800">{ev.nombreArchivo}</span>
                    <span className="text-slate-400">({ev.tamanoTexto})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEvidencias((p) => p.filter((_, i) => i !== idx))}
                    className="ml-2 text-rose-600 hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          {onCancelar && (
            <button
              type="button"
              onClick={onCancelar}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700"
          >
            Registrar Expediente ({grupoMeta.nombre})
          </button>
        </div>
      </div>
    </form>
  );
};
