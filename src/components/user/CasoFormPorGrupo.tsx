import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  CheckCircle2,
  Copy,
  FileText,
  HardHat,
  Image as ImageIcon,
  Landmark,
  Languages,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  Phone,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import { GRUPOS_INTERES, getGrupoMeta } from '../../data/catalogs';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAppStore } from '../../store/useAppStore';
import type {
  EvidenciaAdjunta,
  Expediente,
  GrupoInteresCodigo,
  ModalidadCaso,
  TipoCasoCodigo,
} from '../../types/domain';
import { TerritorioMapaPicker, type TerritorioSelection } from './TerritorioMapaPicker';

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
  PROVEEDORES: <Building2 className="h-5 w-5" />,
  AUTORIDADES: <Landmark className="h-5 w-5" />,
  OTROS: <Sparkles className="h-5 w-5" />,
};

const GRUPO_IMAGE: Record<string, string> = {
  COMUNIDAD: '/images/01_Fotografias/01_Originales_de_la_app/38_Experiencia_humana_comunidad.jpg',
  TRABAJADORES: '/images/01_Fotografias/01_Originales_de_la_app/40_Experiencia_humana_trabajadores.jpg',
  CONTRATISTAS: '/images/01_Fotografias/01_Originales_de_la_app/42_Experiencia_humana_contratistas.jpg',
  PROVEEDORES: '/images/01_Fotografias/01_Originales_de_la_app/41_Experiencia_humana_proveedores.jpg',
  AUTORIDADES: '/images/01_Fotografias/01_Originales_de_la_app/39_Experiencia_humana_organizaciones.jpg',
  OTROS: '/images/01_Fotografias/01_Originales_de_la_app/36_Experiencia_humana_otro_perfil.jpg',
};

const QUE_NECESITAS_OPCIONES: Array<{
  codigo: TipoCasoCodigo;
  emoji: string;
  titulo: string;
  subtitulo: string;
  ejemplo: string;
  img: string;
  preguntaTitulo: string;
  labelDescripcion: string;
}> = [
  {
    codigo: 'QUEJA',
    emoji: '💬',
    titulo: 'Queja · Algo me preocupa',
    subtitulo: 'Quiero expresar mi malestar.',
    ejemplo: 'Ej.: Me preocupa el polvo que llega a mi comunidad.',
    img: '/images/01_Fotografias/01_Originales_de_la_app/29_Queja.jpg',
    preguntaTitulo: 'Cuéntanos qué te preocupa',
    labelDescripcion: 'Describe qué situación te genera malestar',
  },
  {
    codigo: 'RECLAMO',
    emoji: '🤝',
    titulo: 'Reclamo · Necesito una solución',
    subtitulo: 'Tengo un problema que deseo resolver.',
    ejemplo: 'Ej.: Mi vivienda sufrió daños y necesito una solución.',
    img: '/images/01_Fotografias/01_Originales_de_la_app/30_Reclamo.jpg',
    preguntaTitulo: 'Cuéntanos qué problema necesitas resolver',
    labelDescripcion: 'Describe el daño o problema y la solución que esperas',
  },
  {
    codigo: 'CONSULTA',
    emoji: '❔',
    titulo: 'Consulta · Quiero información',
    subtitulo: 'Tengo una pregunta o duda.',
    ejemplo: 'Ej.: ¿Cuándo será la próxima reunión de mi comunidad?',
    img: '/images/01_Fotografias/01_Originales_de_la_app/31_Consulta.jpg',
    preguntaTitulo: 'Formula tu pregunta o consulta',
    labelDescripcion: 'Escribe tu duda o qué información necesitas conocer',
  },
  {
    codigo: 'REPORTE',
    emoji: '⚠️',
    titulo: 'Reporte · Quiero avisar de algo',
    subtitulo: 'Observé un hecho que quiero comunicar.',
    ejemplo: 'Ej.: Observé agua turbia en el canal o una condición insegura.',
    img: '/images/01_Fotografias/01_Originales_de_la_app/32_Incidente.jpg',
    preguntaTitulo: 'Detalla el hecho observado',
    labelDescripcion: 'Describe qué observaste y cuándo ocurrió',
  },
  {
    codigo: 'SUGERENCIAS',
    emoji: '💡',
    titulo: 'Sugerencia · Tengo una idea',
    subtitulo: 'Quiero proponer una mejora.',
    ejemplo: 'Ej.: Propongo mejorar el diálogo con las familias.',
    img: '/images/01_Fotografias/01_Originales_de_la_app/33_Sugerencia.jpg',
    preguntaTitulo: 'Propón una mejora',
    labelDescripcion: '¿Qué propones mejorar en tu comunidad o área? (No repitas lo que ya respondiste.)',
  },
  {
    codigo: 'SOLICITUD',
    emoji: '♡',
    titulo: 'Solicitud / No estoy seguro',
    subtitulo: 'Necesito una gestión o ayuda para clasificar mi caso.',
    ejemplo: 'Ej.: Quiero solicitar un apoyo o contar algo sin saber cómo clasificarlo.',
    img: '/images/01_Fotografias/01_Originales_de_la_app/34_Por_clasificar.jpg',
    preguntaTitulo: 'Cuéntanos tu solicitud o situación',
    labelDescripcion: 'Explica lo que necesitas y el equipo te ayudará a clasificarlo',
  },
];

const TEMAS_SOLICITUD: Array<{ id: string; label: string; icon: string; areaSugerida: string }> = [
  { id: 'agua', label: 'Mejoras para el agua y ambiente', icon: '/images/02_Iconos_3D/12_Agua.webp', areaSugerida: 'Medio Ambiente y Monitoreo Hídrico' },
  { id: 'ambiente', label: 'Polvo, ruido y cuidado ambiental', icon: '/images/02_Iconos_3D/13_Medio_ambiente.webp', areaSugerida: 'Medio Ambiente y Monitoreo Hídrico' },
  { id: 'obras', label: 'Proyectos y obras comunitarias', icon: '/images/02_Iconos_3D/16_Infraestructura.webp', areaSugerida: 'Gerencia de Gestión y Desarrollo Social' },
  { id: 'empleo', label: 'Empleo y capacitación local', icon: '/images/02_Iconos_3D/14_Empleo_local.webp', areaSugerida: 'Gestión Humana / Relaciones Laborales' },
  { id: 'salud', label: 'Salud y seguridad comunitaria / laboral', icon: '/images/02_Iconos_3D/17_Salud_y_seguridad.webp', areaSugerida: 'Seguridad y Salud Ocupacional (SOMMA)' },
  { id: 'dialogo', label: 'Mejorar el diálogo y compromisos', icon: '/images/02_Iconos_3D/15_Compromisos_sociales.webp', areaSugerida: 'Gerencia de Gestión y Desarrollo Social' },
  { id: 'tierras', label: 'Tierras, vías y propiedad', icon: '/images/02_Iconos_3D/18_Tierras.webp', areaSugerida: 'Gerencia de Gestión y Desarrollo Social' },
  { id: 'derechos', label: 'Respeto, trato y derechos humanos', icon: '/images/02_Iconos_3D/19_Derechos_humanos.webp', areaSugerida: 'Asuntos Legales y Cumplimiento' },
  { id: 'otro', label: 'Otro tema / No sé cómo clasificarlo', icon: '/images/02_Iconos_3D/20_Otros.webp', areaSugerida: 'Gerencia de Gestión y Desarrollo Social' },
];

const RECURSOS_SUGERENCIA = [
  'Capacitación',
  'Infraestructura',
  'Materiales',
  'Asistencia técnica',
  'Coordinación',
  'Información',
  'Otro (escribir)',
  'No sé',
];

export const CasoFormPorGrupo: React.FC<Props> = ({
  modoInicial = 'identificada',
  grupoInicial,
  onSuccess,
  onCancelar,
}) => {
  const { currentUser, perfiles, crearExpediente, config } = useAppStore();
  const { lang, t, translateViaApi } = useLanguage();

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
  const [tipoCaso, setTipoCaso] = useState<TipoCasoCodigo>('QUEJA');
  const [temaId, setTemaId] = useState<string>('otro');
  const [verTodosTemas, setVerTodosTemas] = useState(false);

  // Preguntas adaptativas según tipo de caso
  const [recursosElegidos, setRecursosElegidos] = useState<string[]>([]);
  const [recursoOtroTexto, setRecursoOtroTexto] = useState('');
  const [detalleTipoCaso, setDetalleTipoCaso] = useState<Record<string, string>>({});

  const [asunto, setAsunto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [areaInvolucrada, setAreaInvolucrada] = useState('No estoy seguro / Derivar a Gestión Social');
  const [fechaAcontecimiento, setFechaAcontecimiento] = useState(new Date().toISOString().slice(0, 10));
  const [datosEspecificos, setDatosEspecificos] = useState<Record<string, string>>({});
  const [contactoOpcional, setContactoOpcional] = useState('');
  const [mediosComunicacion, setMediosComunicacion] = useState<string[]>([]);
  const [medioOtroTexto, setMedioOtroTexto] = useState('');
  const [datoContactoComunicacion, setDatoContactoComunicacion] = useState('');
  const [horarioContacto, setHorarioContacto] = useState('Cualquier horario');
  const [territorio, setTerritorio] = useState<TerritorioSelection>({
    region: '',
    provincia: '',
    distrito: '',
    localidad: '',
    noAplica: false,
    resumenTexto: '',
  });
  const [evidencias, setEvidencias] = useState<
    Array<{
      tipo: EvidenciaAdjunta['tipo'];
      nombreArchivo: string;
      tamanoTexto: string;
      previewUrl?: string;
      file?: File;
    }>
  >([]);

  // Voz, audio y traducción
  const [dictando, setDictando] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [traduciendo, setTraduciendo] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  // Bloqueo anti doble registro
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creado, setCreado] = useState<Expediente | null>(null);
  const [copied, setCopied] = useState(false);

  const grupoMeta = getGrupoMeta(grupoCodigo);
  const tipoMeta = QUE_NECESITAS_OPCIONES.find((o) => o.codigo === tipoCaso) ?? QUE_NECESITAS_OPCIONES[0];
  const temaMeta = TEMAS_SOLICITUD.find((t) => t.id === temaId) ?? TEMAS_SOLICITUD[TEMAS_SOLICITUD.length - 1];
  const perfilAprobadoActual = perfilesAprobados.find((p) => p.grupoCodigo === grupoCodigo);

  const temasVisibles = verTodosTemas ? TEMAS_SOLICITUD : TEMAS_SOLICITUD.slice(0, 5);

  const toggleRecurso = (r: string) => {
    setRecursosElegidos((prev) => (prev.includes(r) ? prev.filter((item) => item !== r) : [...prev, r]));
  };

  const handleToggleDictado = () => {
    setError(null);
    if (dictando && recognitionRef.current) {
      recognitionRef.current.stop();
      setDictando(false);
      setInterimText('');
      return;
    }

    type SRInstance = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: (ev: {
        resultIndex: number;
        results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
      }) => void;
      onerror: (ev: { error?: string }) => void;
      onend: () => void;
      start: () => void;
      stop: () => void;
    };

    const w = window as unknown as {
      SpeechRecognition?: new () => SRInstance;
      webkitSpeechRecognition?: new () => SRInstance;
    };

    const SR = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!SR) {
      setError('Tu navegador no soporta dictado directo por voz; usa Chrome/Edge o el micrófono del teclado de tu celular.');
      return;
    }

    const startWithLang = (langCode: string) => {
      try {
        const rec = new SR();
        rec.lang = langCode;
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 1;

        rec.onresult = (event) => {
          let finalChunk = '';
          let interimChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            const transcript = res[0]?.transcript ?? '';
            if (res.isFinal) {
              finalChunk += transcript + ' ';
            } else {
              interimChunk += transcript;
            }
          }
          setInterimText(interimChunk.trim());
          if (finalChunk.trim()) {
            setDescripcion((prev) => `${prev ? prev.trim() + ' ' : ''}${finalChunk.trim()}`.slice(0, 12000));
          }
        };

        rec.onerror = (ev) => {
          if (ev.error === 'language-not-supported' && langCode === 'es-PE') {
            startWithLang('es-ES');
            return;
          }
          if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
            setError('Permiso de micrófono denegado. Habilita el micrófono en la barra del navegador.');
          } else if (ev.error === 'audio-capture') {
            setError('No se detectó ningún micrófono conectado.');
          } else if (ev.error === 'no-speech') {
            setError('No se escuchó voz. Acércate al micrófono e intenta de nuevo.');
          } else if (ev.error && ev.error !== 'aborted') {
            setError(`Error de dictado por voz (${ev.error}).`);
          }
          setDictando(false);
          setInterimText('');
        };

        rec.onend = () => {
          setDictando(false);
          setInterimText('');
        };

        recognitionRef.current = rec;
        setDictando(true);
        rec.start();
      } catch {
        setDictando(false);
        setInterimText('');
        setError('No se pudo iniciar el micrófono. Verifica permisos HTTPS o del navegador.');
      }
    };

    startWithLang('es-PE');
  };

  const handleTraducirDescripcion = async (targetLang: 'es' | 'qu') => {
    if (!descripcion.trim() || traduciendo) return;
    setError(null);
    setTraduciendo(true);
    try {
      const from = targetLang === 'qu' ? 'es' : 'qu';
      const res = await translateViaApi(descripcion, from, targetLang);
      if (res.ok && res.translatedText) {
        setDescripcion(res.translatedText.slice(0, 12000));
      } else {
        setError(res.error ?? 'No se pudo traducir el texto.');
      }
    } finally {
      setTraduciendo(false);
    }
  };

  const handleEscucharIndicaciones = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const text = `${tipoMeta.titulo}. ${tipoMeta.labelDescripcion}. No incluyas datos privados de otras personas. Si no sabes algún detalle, puedes dejarlo sin responder.`;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'es-PE';
    window.speechSynthesis.speak(utter);
  };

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
              file,
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        setEvidencias((prev) => [...prev, { tipo, nombreArchivo: file.name, tamanoTexto, file }]);
      }
    });
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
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

    if (!asunto.trim() && !descripcion.trim()) {
      setError('Escriba al menos un asunto resumido o una descripción de su caso.');
      return;
    }

    const requiereDatoContacto = mediosComunicacion.some((m) => m !== 'Portal web / Plataforma');
    const contactoFinal = datoContactoComunicacion.trim() || contactoOpcional.trim();
    if (modalidad === 'identificada' && requiereDatoContacto && !contactoFinal) {
      setError(
        'Por favor indique el número de celular, WhatsApp, correo o referencia de contacto para el medio seleccionado.'
      );
      return;
    }
    if (mediosComunicacion.includes('Otro') && !medioOtroTexto.trim()) {
      setError('Por favor especifique cuál es el otro medio de comunicación preferido.');
      return;
    }

    const mediosLista = mediosComunicacion
      .map((m) => (m === 'Otro' && medioOtroTexto.trim() ? `Otro (${medioOtroTexto.trim()})` : m))
      .filter(Boolean);

    const lugarFinal =
      territorio.resumenTexto ||
      datosEspecificos.comunidadOrigen ||
      datosEspecificos.areaOperativa ||
      'No especificado';

    const asuntoFinal =
      asunto.trim() || `${tipoMeta.titulo.split('·')[0].trim()} - ${temaMeta.label}`;

    const datosCombinados: Record<string, string> = {
      ...datosEspecificos,
      temaElegido: temaMeta.label,
      ...detalleTipoCaso,
      ...(recursosElegidos.length > 0
        ? {
            recursosNecesarios: [
              ...recursosElegidos,
              recursoOtroTexto ? `Detalle otro: ${recursoOtroTexto}` : '',
            ]
              .filter(Boolean)
              .join(', '),
          }
        : {}),
      ...(territorio.region ? { region: territorio.region } : {}),
      ...(territorio.provincia ? { provincia: territorio.provincia } : {}),
      ...(territorio.distrito ? { distrito: territorio.distrito } : {}),
      ...(territorio.localidad ? { localidad: territorio.localidad } : {}),
      ...(territorio.lat !== undefined && territorio.lng !== undefined
        ? { coordenadas: `${territorio.lat.toFixed(5)}, ${territorio.lng.toFixed(5)}` }
        : {}),
      ...(mediosLista.length > 0 ? { medioComunicacion: mediosLista.join(', ') } : {}),
      ...(contactoFinal ? { datoContactoComunicacion: contactoFinal } : {}),
      ...(horarioContacto && mediosLista.length > 0 ? { horarioContactoPreferido: horarioContacto } : {}),
    };

    setIsSubmitting(true);
    try {
      const res = await crearExpediente({
        modalidad,
        grupoCodigo,
        tipoCaso,
        asunto: asuntoFinal,
        descripcion: descripcion.trim() || asuntoFinal,
        lugarComunidad: lugarFinal,
        areaInvolucrada:
          areaInvolucrada === 'No estoy seguro / Derivar a Gestión Social'
            ? temaMeta.areaSugerida
            : areaInvolucrada,
        fechaAcontecimiento,
        datosEspecificosGrupo: datosCombinados,
        contactoOpcionalAnonimo: modalidad === 'anonima' ? contactoFinal || undefined : undefined,
        evidencias,
      });

      if (!res.ok || !res.expediente) {
        setError(res.error ?? 'No se pudo registrar el expediente.');
        return;
      }

      setCreado(res.expediente);
      onSuccess?.(res.expediente);
    } finally {
      setIsSubmitting(false);
    }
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
            {creado.datosEspecificosGrupo.medioComunicacion && (
            <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Medio de respuesta seleccionado:</span>{' '}
              {creado.datosEspecificosGrupo.medioComunicacion}
              {creado.datosEspecificosGrupo.datoContactoComunicacion && (
                <>
                  {' · '}
                  <strong>Contacto:</strong> {creado.datosEspecificosGrupo.datoContactoComunicacion}
                </>
              )}
              {creado.datosEspecificosGrupo.horarioContactoPreferido && (
                <>
                  {' · '}
                  <span className="text-slate-500">({creado.datosEspecificosGrupo.horarioContactoPreferido})</span>
                </>
              )}
            </div>
          )}

          {creado.credencialAnonima && (
              <div>
                <p className="text-xs font-medium text-amber-700">Credencial Privada Anónima</p>
                <p className="mt-1 font-mono text-xl font-bold tracking-wider text-amber-700">
                  {creado.credencialAnonima}
                </p>
              </div>
            )}
          </div>

          {creado.datosEspecificosGrupo.medioComunicacion && (
            <div className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Medio de respuesta seleccionado:</span>{' '}
              {creado.datosEspecificosGrupo.medioComunicacion}
              {creado.datosEspecificosGrupo.datoContactoComunicacion && (
                <>
                  {' · '}
                  <strong>Contacto:</strong> {creado.datosEspecificosGrupo.datoContactoComunicacion}
                </>
              )}
              {creado.datosEspecificosGrupo.horarioContactoPreferido && (
                <>
                  {' · '}
                  <span className="text-slate-500">({creado.datosEspecificosGrupo.horarioContactoPreferido})</span>
                </>
              )}
            </div>
          )}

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
              setDetalleTipoCaso({});
              setRecursosElegidos([]);
              setMediosComunicacion([]);
              setMedioOtroTexto('');
              setDatoContactoComunicacion('');
              setHorarioContacto('Cualquier horario');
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
      {/* 1. Modalidad y Grupo */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">1. Modalidad y Grupo de Interés</h3>
            <p className="text-xs text-slate-500">
              Elige si deseas registrarlo con tu cuenta aprobada o de manera anónima.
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

        {modalidad === 'anonima' && (
          <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900">
            <p>
              <strong>Protección de identidad:</strong> No solicitaremos sus datos personales. Recibirá un código único
              y una credencial privada para seguimiento.
            </p>
            <input
              type="text"
              value={contactoOpcional}
              onChange={(e) => setContactoOpcional(e.target.value)}
              placeholder="Opcional: correo alternativo o celular solo para avisos de respuesta"
              className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs text-slate-800"
            />
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-3">
          {gruposActivosHoy.map((grupo) => {
            const selected = grupoCodigo === grupo.codigo;
            const aprobado = perfilesAprobados.some((p) => p.grupoCodigo === grupo.codigo);
            return (
              <button
                key={grupo.codigo}
                type="button"
                onClick={() => {
                  setGrupoCodigo(grupo.codigo);
                  setDatosEspecificos({});
                }}
                className={`flex flex-col items-start overflow-hidden rounded-xl border text-left transition ${
                  selected
                    ? 'border-amber-500 bg-amber-50/50 ring-2 ring-amber-400/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {GRUPO_IMAGE[grupo.codigo] && (
                  <img src={GRUPO_IMAGE[grupo.codigo]} alt={grupo.nombre} className="h-24 w-full object-cover" />
                )}
                <div className="w-full p-3.5">
                  <div className="flex w-full items-center justify-between">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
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
                  <p className="mt-2.5 text-sm font-bold text-slate-900">
                    {lang === 'qu' ? t(`group_${grupo.codigo}`, grupo.nombre) : grupo.nombre}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{grupo.resumen}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. ¿Qué necesitas hacer? */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">2. ¿Qué necesitas hacer?</h3>
          <p className="text-xs text-slate-500">
            Elige la opción que mejor describa tu situación. Fotografías institucionales de referencia; no representan casos ni solicitantes reales.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUE_NECESITAS_OPCIONES.map((op) => {
            const active = tipoCaso === op.codigo;
            return (
              <button
                key={op.codigo}
                type="button"
                onClick={() => setTipoCaso(op.codigo)}
                className={`group flex flex-col overflow-hidden rounded-2xl border text-left transition ${
                  active
                    ? 'border-amber-600 bg-amber-50/50 ring-2 ring-amber-400/40'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="relative h-24 w-full overflow-hidden bg-slate-100">
                  <img
                    src={op.img}
                    alt={op.titulo}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2 py-0.5 text-sm shadow">
                    {op.emoji}
                  </span>
                </div>
                <div className="p-3.5">
                  <p className="text-sm font-bold text-slate-900">{op.titulo}</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">{op.subtitulo}</p>
                  <p className="mt-1.5 text-[11px] italic text-slate-500">{op.ejemplo}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. ¿De qué trata tu solicitud? */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">3. ¿De qué trata tu solicitud?</h3>
            <p className="text-xs text-slate-500">
              Elige un tema si lo reconoces. Si no, podemos ayudarte a clasificarlo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setVerTodosTemas((v) => !v)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {verTodosTemas ? 'Ver temas principales' : 'Ver todos los temas'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {temasVisibles.map((t) => {
            const selected = temaId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemaId(t.id)}
                className={`flex flex-col items-center rounded-xl border p-3 text-center transition ${
                  selected
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <img src={t.icon} alt={t.label} className="h-12 w-12 object-contain" />
                <span className="mt-2 text-xs font-semibold leading-snug">{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs text-slate-700">
          <strong>Tema elegido:</strong> {temaMeta.label}
        </div>
      </div>

      {/* 4. Más preguntas sobre tu caso (adaptadas levemente por tipo de caso + grupo de interés) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
        <div>
          <h3 className="text-base font-bold text-slate-900">4. Más preguntas sobre tu caso</h3>
          <p className="text-xs text-slate-500">
            Elige una respuesta. Si no está en la lista, marca Otro. Si no sabes, puedes dejarla en blanco.
          </p>
        </div>

        {/* Pregunta especial para Sugerencia o Solicitud */}
        {(tipoCaso === 'SUGERENCIAS' || tipoCaso === 'SOLICITUD') && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
            <p className="text-xs font-bold text-slate-900">
              ¿Qué se necesita para hacerla realidad? (opcional) — Marca todas las opciones que correspondan
            </p>
            <div className="flex flex-wrap gap-2">
              {RECURSOS_SUGERENCIA.map((rec) => {
                const checked = recursosElegidos.includes(rec);
                return (
                  <button
                    key={rec}
                    type="button"
                    onClick={() => toggleRecurso(rec)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      checked
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {checked ? '✓ ' : ''}
                    {rec}
                  </button>
                );
              })}
            </div>
            {recursosElegidos.includes('Otro (escribir)') && (
              <input
                type="text"
                value={recursoOtroTexto}
                onChange={(e) => setRecursoOtroTexto(e.target.value)}
                placeholder="Especifica qué otro recurso se necesita..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            )}
          </div>
        )}

        {/* Variación leve para Queja / Reclamo / Reporte / Consulta */}
        {tipoCaso === 'QUEJA' && (
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿Con qué frecuencia ocurre? (opcional)</label>
              <select
                value={detalleTipoCaso.frecuencia ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, frecuencia: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Elegir (opcional)</option>
                <option value="Ocurrió una vez">Ocurrió una vez</option>
                <option value="Ocurre varias veces por semana">Ocurre varias veces por semana</option>
                <option value="Es continuo / todos los días">Es continuo / todos los días</option>
                <option value="No sé">No sé</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿Desde cuándo te preocupa?</label>
              <input
                type="text"
                value={detalleTipoCaso.desdeCuando ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, desdeCuando: e.target.value }))}
                placeholder="Ej. Desde hace 2 semanas / Hoy por la mañana"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
        )}

        {tipoCaso === 'RECLAMO' && (
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿Qué tipo de afectación directa ocurrió?</label>
              <select
                value={detalleTipoCaso.tipoAfectacionReclamo ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, tipoAfectacionReclamo: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Elegir (opcional)</option>
                <option value="Daño material / vivienda / predio">Daño material / vivienda / predio</option>
                <option value="Recurso hídrico o ambiental">Recurso hídrico o ambiental</option>
                <option value="Incumplimiento de acuerdo o contrato">Incumplimiento de acuerdo o contrato</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿Qué solución esperas recibir?</label>
              <input
                type="text"
                value={detalleTipoCaso.solucionEsperada ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, solucionEsperada: e.target.value }))}
                placeholder="Ej. Inspección técnica y reparación"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
        )}

        {tipoCaso === 'REPORTE' && (
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿El hecho sigue ocurriendo ahora?</label>
              <select
                value={detalleTipoCaso.sigueOcurriendo ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, sigueOcurriendo: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Elegir (opcional)</option>
                <option value="Sí, continúa ahora">Sí, continúa ahora</option>
                <option value="Ya pasó, pero dejó efectos">Ya pasó, pero dejó efectos</option>
                <option value="No sé">No sé</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿Hubo personas o áreas expuestas?</label>
              <input
                type="text"
                value={detalleTipoCaso.expuestos ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, expuestos: e.target.value }))}
                placeholder="Ej. Transeúntes, canal de riego, trabajadores..."
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>
        )}

        {tipoCaso === 'CONSULTA' && (
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Tipo de información solicitada</label>
              <select
                value={detalleTipoCaso.tipoConsulta ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, tipoConsulta: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Elegir (opcional)</option>
                <option value="Fechas de reuniones o mesas de diálogo">Fechas de reuniones o mesas de diálogo</option>
                <option value="Monitoreos de agua o ambiente">Monitoreos de agua o ambiente</option>
                <option value="Convocatorias de empleo o proveedores">Convocatorias de empleo o proveedores</option>
                <option value="Otro">Otro</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">¿Cómo prefieres la respuesta?</label>
              <select
                value={detalleTipoCaso.medioRespuestaConsulta ?? ''}
                onChange={(e) => setDetalleTipoCaso((p) => ({ ...p, medioRespuestaConsulta: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="Por la plataforma">Por la plataforma</option>
                <option value="Correo / WhatsApp">Correo / WhatsApp</option>
                <option value="Reunión presencial">Reunión presencial</option>
              </select>
            </div>
          </div>
        )}

        {/* Campos específicos del grupo de interés */}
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                />
              )}
            </div>
          ))}
        </div>

        {/* Asunto, Fecha, Área */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Título o asunto breve <span className="text-slate-400 font-normal">(opcional si completas la descripción)</span>
            </label>
            <input
              type="text"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              placeholder="Ej. Polvo en vía de acceso / Propuesta de capacitación"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Fecha del hecho</label>
            <input
              type="date"
              value={fechaAcontecimiento}
              onChange={(e) => setFechaAcontecimiento(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-700">Área involucrada (si se conoce)</label>
            <select
              value={areaInvolucrada}
              onChange={(e) => setAreaInvolucrada(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="No estoy seguro / Derivar a Gestión Social">
                No estoy seguro / Derivar automáticamente según tema ({temaMeta.areaSugerida})
              </option>
              {config.areasCatalogo.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Descripción del hecho con Voz y Audio */}
        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">{tipoMeta.preguntaTitulo}</p>
              <p className="text-xs text-slate-600">{tipoMeta.labelDescripcion}</p>
              <p className="text-[11px] text-slate-400">
                No incluyas datos privados de otras personas. Si no sabes algún detalle, puedes dejarlo sin responder.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleToggleDictado}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  dictando
                    ? 'border-rose-600 bg-rose-600 text-white animate-pulse'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {dictando ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-amber-600" />}
                {dictando ? t('voice_stop') : t('voice_dictate')}
              </button>
              <button
                type="button"
                onClick={handleEscucharIndicaciones}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Volume2 className="h-3.5 w-3.5 text-sky-600" />
                {t('voice_listen')}
              </button>
              <button
                type="button"
                disabled={traduciendo || !descripcion.trim()}
                onClick={() => handleTraducirDescripcion(lang === 'qu' ? 'es' : 'qu')}
                title="Traducir descripción usando MyMemory API (ES ↔ QU)"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                <Languages className="h-3.5 w-3.5 text-amber-700" />
                {traduciendo
                  ? 'Traduciendo...'
                  : lang === 'qu'
                    ? 'Traducir a Español'
                    : 'Traducir a Quechua'}
              </button>
            </div>
          </div>

          {interimText && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs italic text-amber-900">
              🎙 Escuchando: “{interimText}”
            </p>
          )}

          <textarea
            rows={4}
            maxLength={12000}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Tu descripción..."
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm focus:border-slate-900 focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500">
            <span>También puedes usar el micrófono del teclado de tu celular.</span>
            <span>{descripcion.length.toLocaleString('es-PE')} / 12 000 caracteres</span>
          </div>
        </div>
      </div>

      {/* 5. Explora tu territorio + Mapa interactivo */}
      <TerritorioMapaPicker value={territorio} onChange={setTerritorio} />

      {/* 6. Evidencias */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-800">Documentos adjuntos, fotografías y evidencias</p>
            <p className="text-xs text-slate-500">
              Adjunte fotos del lugar, actas, cartas o archivos de respaldo (opcional).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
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
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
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
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2 truncate">
                  {ev.previewUrl ? (
                    <img src={ev.previewUrl} alt={ev.nombreArchivo} className="h-9 w-9 shrink-0 rounded object-cover" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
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

      {/* 7. Medio por donde la empresa se comunicará contigo */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            CONTACTO Y RESPUESTA
          </span>
          <h4 className="mt-0.5 text-base font-bold text-slate-900">
            ¿Por qué medio deseas que la empresa se comunique contigo?
          </h4>
          <p className="text-xs text-slate-500">
            Elige uno o más canales para recibir el acuse de recibo, coordinaciones o la respuesta formal a tu caso.
            {modalidad === 'anonima' && ' En modalidad anónima puedes elegir solo el Portal web o indicar un contacto alternativo opcional.'}
          </p>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { id: 'WhatsApp', label: 'WhatsApp', icon: <MessageCircle className="h-4 w-4 text-emerald-600" /> },
            { id: 'Teléfono / Llamada', label: 'Teléfono / Llamada', icon: <Phone className="h-4 w-4 text-sky-600" /> },
            { id: 'Correo electrónico', label: 'Correo electrónico', icon: <Mail className="h-4 w-4 text-amber-600" /> },
            { id: 'SMS', label: 'SMS (Mensaje de texto)', icon: <MessageSquare className="h-4 w-4 text-indigo-600" /> },
            { id: 'Carta / Visita presencial', label: 'Carta / Visita presencial', icon: <MapPin className="h-4 w-4 text-rose-600" /> },
            { id: 'Portal web / Plataforma', label: 'Solo Portal web', icon: <ShieldCheck className="h-4 w-4 text-slate-600" /> },
            { id: 'Otro', label: 'Otro medio', icon: <Sparkles className="h-4 w-4 text-violet-600" /> },
          ].map((canal) => {
            const active = mediosComunicacion.includes(canal.id);
            return (
              <button
                key={canal.id}
                type="button"
                onClick={() =>
                  setMediosComunicacion((prev) =>
                    prev.includes(canal.id) ? prev.filter((item) => item !== canal.id) : [...prev, canal.id]
                  )
                }
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'border-amber-500 bg-amber-50 text-amber-950 ring-1 ring-amber-400'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="shrink-0">{canal.icon}</span>
                <span>{canal.label}</span>
              </button>
            );
          })}
        </div>

        {mediosComunicacion.includes('Otro') && (
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Especifica el otro medio de comunicación
            </label>
            <input
              type="text"
              value={medioOtroTexto}
              onChange={(e) => setMedioOtroTexto(e.target.value)}
              placeholder="Ej: Radio comunitaria, mediante presidente de comunidad, etc."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-800"
            />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                Número de celular / WhatsApp, correo o referencia de contacto
              </label>
              {currentUser && modalidad === 'identificada' && (currentUser.celular || currentUser.correo) && (
                <div className="flex flex-wrap gap-1.5">
                  {currentUser.celular && (
                    <button
                      type="button"
                      onClick={() => setDatoContactoComunicacion(currentUser.celular || '')}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-amber-100 hover:text-amber-900"
                    >
                      Usar mi celular ({currentUser.celular})
                    </button>
                  )}
                  {currentUser.correo && (
                    <button
                      type="button"
                      onClick={() =>
                        setDatoContactoComunicacion((prev) =>
                          prev && prev !== currentUser.correo
                            ? `${prev} / ${currentUser.correo}`
                            : currentUser.correo || ''
                        )
                      }
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-amber-100 hover:text-amber-900"
                    >
                      Usar mi correo
                    </button>
                  )}
                </div>
              )}
            </div>
            <input
              type="text"
              value={datoContactoComunicacion}
              onChange={(e) => setDatoContactoComunicacion(e.target.value)}
              placeholder={
                mediosComunicacion.includes('Correo electrónico') &&
                !mediosComunicacion.includes('WhatsApp') &&
                !mediosComunicacion.includes('Teléfono / Llamada')
                  ? 'Ej: tu.nombre@correo.com'
                  : mediosComunicacion.includes('Carta / Visita presencial') &&
                      mediosComunicacion.length === 1
                    ? 'Ej: Sector / Caserío, referencia de vivienda o local comunal'
                    : 'Ej: 987 654 321 (WhatsApp / teléfono) o tu.nombre@correo.com'
              }
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Horario preferido (opcional)</label>
            <select
              value={horarioContacto}
              onChange={(e) => setHorarioContacto(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs text-slate-800"
            >
              <option value="Cualquier horario">Cualquier horario</option>
              <option value="Mañana (8:00 a 12:00)">Mañana (8:00 a 12:00)</option>
              <option value="Tarde (14:00 a 18:00)">Tarde (14:00 a 18:00)</option>
              <option value="Fines de semana">Fines de semana</option>
            </select>
          </div>
        </div>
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
            disabled={isSubmitting}
            onClick={onCancelar}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-xl bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Registrando expediente...' : `Registrar Expediente (${grupoMeta.nombre})`}
        </button>
      </div>
    </form>
  );
};
