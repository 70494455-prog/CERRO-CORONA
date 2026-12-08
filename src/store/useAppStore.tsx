import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_CONFIG,
  DEMO_AUDITORIA,
  DEMO_EXPEDIENTES,
  DEMO_NOTIFICACIONES,
  DEMO_PERFILES,
  DEMO_SOLICITUDES_PERFIL,
  DEMO_USUARIOS,
} from '../data/seedDemo';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  sbActualizarEtapa1,
  sbCambiarEstado,
  sbConsultarAnonimo,
  sbCrearExpedienteAnonimo,
  sbCrearExpedienteIdentificado,
  sbEmitirRespuesta,
  sbFetchAppData,
  sbGetSessionUser,
  sbGuardarPlanAccion,
  sbMarcarNotificacionLeida,
  sbRegistrarConformidad,
  sbRegistrarInvestigacion,
  sbResolverPerfil,
  sbSignIn,
  sbSignOut,
  sbSignUp,
  sbSolicitarApelacion,
  sbSolicitarPerfil,
  sbSubirYRegistrarEvidencia,
  sbTestConnection,
} from '../services/supabaseService';
import {
  generarCodigoExpediente,
  generarCredencialAnonima,
  obtenerPlazoDiasPorCriticidad,
  sumarDias,
  sumarHoras,
} from '../utils/deadlines';
import type {
  ActividadPlan,
  AuditoriaItem,
  ConfiguracionSistema,
  EstadoExpedienteCodigo,
  EstadoPerfil,
  EvidenciaAdjunta,
  Expediente,
  GrupoInteresCodigo,
  ModalidadCaso,
  NivelCriticidadCodigo,
  NotificacionItem,
  PerfilUsuario,
  SolicitudAprobacionPerfil,
  TipoCasoCodigo,
  Usuario,
} from '../types/domain';

interface PersistedState {
  usuarios: Usuario[];
  perfiles: PerfilUsuario[];
  solicitudesPerfil: SolicitudAprobacionPerfil[];
  expedientes: Expediente[];
  notificaciones: NotificacionItem[];
  auditoria: AuditoriaItem[];
  config: ConfiguracionSistema;
  currentUserId: string | null;
}

const STORAGE_KEY = 'cc_comunidad_conectada_v1';
export const ADMIN_EMAIL = 'admin@cerrocorona.pe';
export const ADMIN_PASSWORD = 'SOCIOLOGIA_2026';

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.usuarios) && Array.isArray(parsed.expedientes)) {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return {
    usuarios: DEMO_USUARIOS,
    perfiles: DEMO_PERFILES,
    solicitudesPerfil: DEMO_SOLICITUDES_PERFIL,
    expedientes: DEMO_EXPEDIENTES,
    notificaciones: DEMO_NOTIFICACIONES,
    auditoria: DEMO_AUDITORIA,
    config: DEFAULT_CONFIG,
    currentUserId: null,
  };
}

export interface CrearExpedienteInput {
  modalidad: ModalidadCaso;
  grupoCodigo: GrupoInteresCodigo;
  tipoCaso: TipoCasoCodigo;
  asunto: string;
  descripcion: string;
  lugarComunidad: string;
  areaInvolucrada: string;
  fechaAcontecimiento: string;
  datosEspecificosGrupo: Record<string, string>;
  contactoOpcionalAnonimo?: string;
  evidencias?: Array<{
    tipo: EvidenciaAdjunta['tipo'];
    nombreArchivo: string;
    tamanoTexto: string;
    previewUrl?: string;
    file?: File;
  }>;
}

interface AppContextValue extends PersistedState {
  currentUser: Usuario | null;
  supabaseOnline: boolean;
  liveSession: boolean;
  cargandoSync: boolean;
  refrescarDesdeSupabase: () => Promise<void>;
  login: (identificador: string, password: string) => Promise<{ ok: boolean; error?: string; info?: string }>;
  loginDemoUser: (userId: string) => void;
  logout: () => Promise<void>;
  registerUsuario: (input: {
    nombres: string;
    apellidos: string;
    correo?: string;
    celular?: string;
    password: string;
    grupoInicial?: GrupoInteresCodigo;
    datosAcreditacion?: Record<string, string>;
  }) => Promise<{ ok: boolean; error?: string; info?: string; userId?: string }>;
  solicitarPerfil: (
    usuarioId: string,
    grupoCodigo: GrupoInteresCodigo,
    datosAcreditacion: Record<string, string>
  ) => Promise<{ ok: boolean; error?: string }>;
  resolverPerfil: (perfilId: string, nuevoEstado: EstadoPerfil, comentario: string) => void;
  crearExpediente: (input: CrearExpedienteInput) => Promise<{
    ok: boolean;
    error?: string;
    expediente?: Expediente;
  }>;
  consultarAnonimo: (codigo: string, credencial: string) => Promise<Expediente | null>;
  actualizarEtapa1: (
    expedienteId: string,
    payload: {
      tipoCaso: TipoCasoCodigo;
      areaInvolucrada: string;
      responsableAsignado: string;
      esQuejaOReclamo: boolean;
      enviarAcuse: boolean;
      comentario: string;
    }
  ) => void;
  registrarInvestigacionYCriticidad: (
    expedienteId: string,
    payload: {
      criticidad: NivelCriticidadCodigo;
      evaluacionConjunta: string;
      hallazgos: string;
      reunionCoordinada?: string;
    }
  ) => void;
  guardarPlanAccion: (
    expedienteId: string,
    payload: {
      resumen: string;
      propuestaSolucion: string;
      actividades: ActividadPlan[];
    }
  ) => void;
  actualizarEstadoActividad: (
    expedienteId: string,
    actividadId: string,
    estadoEjecucion: ActividadPlan['estadoEjecucion'],
    observaciones?: string
  ) => void;
  emitirRespuesta: (
    expedienteId: string,
    payload: {
      etapa: 1 | 2 | 3;
      asunto: string;
      contenido: string;
      revisionLegalAplicada: boolean;
      solicitarConformidad: boolean;
    }
  ) => void;
  ampliarPlazo: (
    expedienteId: string,
    diasAdicionales: number,
    justificacion: string
  ) => void;
  cambiarEstadoExpediente: (
    expedienteId: string,
    nuevoEstado: EstadoExpedienteCodigo,
    comentario: string
  ) => void;
  agregarEvidencia: (
    expedienteId: string,
    evidencia: {
      tipo: EvidenciaAdjunta['tipo'];
      nombreArchivo: string;
      tamanoTexto: string;
      origen: 'usuario' | 'administrador';
      previewUrl?: string;
      file?: File;
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  registrarConformidad: (expedienteId: string, conforme: boolean, comentario?: string) => void;
  solicitarApelacion: (expedienteId: string, fundamentos: string, documentosAdicionales: string[]) => void;
  resolverApelacion: (
    expedienteId: string,
    payload: {
      estado: 'En evaluación' | 'Procedente' | 'Improcedente' | 'Resuelta';
      comiteConvocado: boolean;
      areasConvocadas?: string;
      analisis: string;
      decision?: 'Fundada' | 'Infundada' | 'Parcialmente fundada';
      informeFinal?: string;
    }
  ) => void;
  actualizarConfiguracion: (config: ConfiguracionSistema) => void;
  marcarNotificacionLeida: (id: string) => void;
  resetearDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [supabaseOnline, setSupabaseOnline] = useState(false);
  const [liveSession, setLiveSession] = useState(false);
  const [liveUser, setLiveUser] = useState<Usuario | null>(null);
  const [cargandoSync, setCargandoSync] = useState(false);
  const creatingExpRef = useRef(false);

  const cargarDesdeSupabase = async (usuario: Usuario) => {
    setCargandoSync(true);
    try {
      const data = await sbFetchAppData(usuario.rol === 'ADMINISTRADOR', usuario.id);
      if (data) {
        setLiveUser(usuario);
        setLiveSession(true);
        setState((prev) => ({
          ...prev,
          usuarios: data.usuarios.length > 0 ? data.usuarios : [usuario],
          perfiles: data.perfiles,
          expedientes: data.expedientes,
          notificaciones: data.notificaciones,
          auditoria: data.auditoria,
          currentUserId: usuario.id,
        }));
      }
    } finally {
      setCargandoSync(false);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    (async () => {
      const ok = await sbTestConnection();
      setSupabaseOnline(ok);
      if (ok) {
        const sessionUser = await sbGetSessionUser();
        if (sessionUser) {
          await cargarDesdeSupabase(sessionUser);
        }
      }
    })();
  }, []);

  useEffect(() => {
    if (liveSession) return; // No sobreescribir demo local con datos de sesión en vivo
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, liveSession]);

  const currentUser = liveSession
    ? liveUser
    : state.usuarios.find((u) => u.id === state.currentUserId) ?? null;

  const refrescarDesdeSupabase = async () => {
    if (liveSession && liveUser) {
      await cargarDesdeSupabase(liveUser);
    }
  };

  const login: AppContextValue['login'] = async (identificador, password) => {
    const clean = identificador.trim().toLowerCase();

    // Validación estricta de contraseña del Administrador Único
    if (clean === ADMIN_EMAIL && password !== ADMIN_PASSWORD) {
      return { ok: false, error: 'Contraseña de administrador incorrecta.' };
    }

    if (supabaseOnline) {
      const res = await sbSignIn(identificador, password);
      if (res.ok && res.usuario) {
        if (res.usuario.rol === 'ADMINISTRADOR' && password !== ADMIN_PASSWORD) {
          await sbSignOut();
          return { ok: false, error: 'Contraseña de administrador incorrecta.' };
        }
        await cargarDesdeSupabase(res.usuario);
        return { ok: true };
      }

      // Primer ingreso del Administrador en Supabase con la contraseña oficial SOCIOLOGIA_2026
      if (clean === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
        const boot = await sbSignUp({
          nombres: 'Gestión Social',
          apellidos: 'Cerro Corona',
          correo: ADMIN_EMAIL,
          password: ADMIN_PASSWORD,
        });
        if (boot.ok) {
          if (boot.needsEmailConfirm) {
            return {
              ok: false,
              info: 'Cuenta de Administrador creada en Supabase. Confirma el usuario admin@cerrocorona.pe en Supabase → Authentication → Users (o desactiva "Confirm email" en Providers → Email) e inicia sesión nuevamente.',
            };
          }
          const retry = await sbSignIn(ADMIN_EMAIL, ADMIN_PASSWORD);
          if (retry.ok && retry.usuario) {
            await cargarDesdeSupabase(retry.usuario);
            return { ok: true };
          }
          return { ok: false, error: retry.error };
        }
        return {
          ok: false,
          error:
            boot.error ??
            'No se pudo crear o iniciar la cuenta de Administrador en Supabase. Verifica Authentication → Providers → Email (Confirm email = OFF) o créala en Authentication → Users con clave SOCIOLOGIA_2026.',
        };
      }

      return { ok: false, error: res.error ?? 'No se pudo iniciar sesión en Supabase.' };
    }

    // Fallback demo local
    const user = state.usuarios.find(
      (u) => u.correo?.toLowerCase() === clean || u.celular === identificador.trim()
    );
    if (!user) return { ok: false, error: 'No se encontró una cuenta con ese correo o celular.' };
    if (user.passwordHash !== password) return { ok: false, error: 'Contraseña incorrecta.' };
    if (!user.activo) return { ok: false, error: 'Esta cuenta se encuentra deshabilitada.' };
    setLiveSession(false);
    setLiveUser(null);
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    return { ok: true };
  };

  const loginDemoUser: AppContextValue['loginDemoUser'] = (userId) => {
    // Seguridad: nunca permitir acceso rápido al administrador sin contraseña
    const target = DEMO_USUARIOS.find((u) => u.id === userId);
    if (!target || target.rol === 'ADMINISTRADOR') return;
    setLiveSession(false);
    setLiveUser(null);
    setState({
      usuarios: DEMO_USUARIOS,
      perfiles: DEMO_PERFILES,
      solicitudesPerfil: DEMO_SOLICITUDES_PERFIL,
      expedientes: DEMO_EXPEDIENTES,
      notificaciones: DEMO_NOTIFICACIONES,
      auditoria: DEMO_AUDITORIA,
      config: DEFAULT_CONFIG,
      currentUserId: userId,
    });
  };

  const logout: AppContextValue['logout'] = async () => {
    if (liveSession) {
      await sbSignOut();
      setLiveSession(false);
      setLiveUser(null);
      setState(loadInitialState());
      return;
    }
    setState((prev) => ({ ...prev, currentUserId: null }));
  };

  const registerUsuario: AppContextValue['registerUsuario'] = async (input) => {
    const correoClean = input.correo?.trim().toLowerCase() || undefined;
    const celularClean = input.celular?.trim() || undefined;
    if (!correoClean && !celularClean) {
      return { ok: false, error: 'Debe ingresar correo electrónico o número de celular.' };
    }
    if (correoClean === ADMIN_EMAIL) {
      return { ok: false, error: 'Ese correo está reservado para la cuenta única de Administrador.' };
    }

    if (supabaseOnline) {
      const res = await sbSignUp({
        nombres: input.nombres,
        apellidos: input.apellidos,
        correo: correoClean,
        celular: celularClean,
        password: input.password,
        grupoInicial: input.grupoInicial,
        datosAcreditacion: input.datosAcreditacion,
      });
      if (!res.ok) return { ok: false, error: res.error };

      if (res.needsEmailConfirm) {
        return {
          ok: true,
          info: '¡Usuario guardado en Supabase! Revisa tu correo para confirmar la cuenta (o desactiva "Confirm email" en Supabase Auth para ingresar directo). Ya puedes ver el registro en la tabla usuarios.',
        };
      }
      if (res.usuario) {
        await cargarDesdeSupabase(res.usuario);
        return { ok: true, userId: res.usuario.id };
      }
    }

    const duplicate = state.usuarios.find(
      (u) => (correoClean && u.correo?.toLowerCase() === correoClean) || (celularClean && u.celular === celularClean)
    );
    if (duplicate) {
      return { ok: false, error: 'Ya existe una cuenta registrada con ese correo o celular.' };
    }

    const now = new Date().toISOString();
    const newUserId = uid('usr');
    const newUser: Usuario = {
      id: newUserId,
      rol: 'USUARIO',
      nombres: input.nombres.trim(),
      apellidos: input.apellidos.trim(),
      correo: correoClean,
      celular: celularClean,
      passwordHash: input.password,
      verificado: true,
      activo: true,
      fechaRegistro: now,
    };

    const newPerfiles: PerfilUsuario[] = input.grupoInicial
      ? [
          {
            id: uid('perf'),
            usuarioId: newUserId,
            grupoCodigo: input.grupoInicial,
            estado: 'Pendiente de aprobación',
            datosAcreditacion: input.datosAcreditacion ?? {},
            fechaSolicitud: now,
          },
        ]
      : [];

    setState((prev) => ({
      ...prev,
      usuarios: [...prev.usuarios, newUser],
      perfiles: [...prev.perfiles, ...newPerfiles],
      currentUserId: newUserId,
    }));

    return { ok: true, userId: newUserId };
  };

  const solicitarPerfil: AppContextValue['solicitarPerfil'] = async (
    usuarioId,
    grupoCodigo,
    datosAcreditacion
  ) => {
    const existing = state.perfiles.find((p) => p.usuarioId === usuarioId && p.grupoCodigo === grupoCodigo);
    if (existing && existing.estado !== 'Rechazado') {
      return { ok: false, error: `Ya tiene una solicitud o perfil en estado "${existing.estado}" para este grupo.` };
    }

    if (liveSession) {
      const res = await sbSolicitarPerfil(usuarioId, grupoCodigo, datosAcreditacion);
      if (!res.ok) return res;
      if (liveUser) await cargarDesdeSupabase(liveUser);
      return { ok: true };
    }

    const now = new Date().toISOString();
    const perfil: PerfilUsuario = {
      id: existing ? existing.id : uid('perf'),
      usuarioId,
      grupoCodigo,
      estado: 'Pendiente de aprobación',
      datosAcreditacion,
      fechaSolicitud: now,
    };

    setState((prev) => ({
      ...prev,
      perfiles: existing
        ? prev.perfiles.map((p) => (p.id === existing.id ? perfil : p))
        : [perfil, ...prev.perfiles],
    }));
    return { ok: true };
  };

  const resolverPerfil: AppContextValue['resolverPerfil'] = (perfilId, nuevoEstado, comentario) => {
    const target = state.perfiles.find((p) => p.id === perfilId);
    if (!target) return;
    const now = new Date().toISOString();

    if (liveSession) {
      void sbResolverPerfil(
        perfilId,
        target.usuarioId,
        target.grupoCodigo,
        target.estado,
        nuevoEstado,
        comentario
      ).then(() => refrescarDesdeSupabase());
    }

    const hist: SolicitudAprobacionPerfil = {
      id: uid('sol-p'),
      perfilUsuarioId: perfilId,
      estadoAnterior: target.estado,
      estadoNuevo: nuevoEstado,
      comentario,
      revisadoPor: 'Administrador Cerro Corona',
      fechaEvento: now,
    };

    setState((prev) => ({
      ...prev,
      perfiles: prev.perfiles.map((p) =>
        p.id === perfilId
          ? { ...p, estado: nuevoEstado, observacionAdmin: comentario, fechaResolucion: now }
          : p
      ),
      solicitudesPerfil: [hist, ...prev.solicitudesPerfil],
    }));
  };

  const crearExpediente: AppContextValue['crearExpediente'] = async (input) => {
    if (creatingExpRef.current) {
      return { ok: false, error: 'El expediente ya se está registrando, espere un momento.' };
    }
    creatingExpRef.current = true;
    try {
      let perfilId: string | undefined;
      let nombrePublico = 'Usuario Anónimo';

      if (input.modalidad === 'identificada') {
        if (!currentUser) {
          return { ok: false, error: 'Debe iniciar sesión para presentar un caso identificado.' };
        }
        const approvedProfile = state.perfiles.find(
          (p) =>
            p.usuarioId === currentUser.id &&
            p.grupoCodigo === input.grupoCodigo &&
            p.estado === 'Aprobado'
        );
        if (!approvedProfile) {
          return {
            ok: false,
            error:
              'Su perfil para este grupo de interés aún no está Aprobado por el administrador. Puede esperar la aprobación o usar la modalidad Anónima.',
          };
        }
        perfilId = approvedProfile.id;
        nombrePublico = `${currentUser.nombres} ${currentUser.apellidos}`;
      }

      const now = new Date().toISOString();
      const existingCodes = new Set(state.expedientes.map((e) => e.codigoExpediente));
      let codigoExpediente = generarCodigoExpediente(existingCodes);
      let credencialAnonima = input.modalidad === 'anonima' ? generarCredencialAnonima() : undefined;
      let expId = uid('exp');

      let guardoEnSupabase = false;
      if (input.modalidad === 'anonima' && supabaseOnline) {
        const sbAnon = await sbCrearExpedienteAnonimo({
          grupoCodigo: input.grupoCodigo,
          tipoCaso: input.tipoCaso,
          asunto: input.asunto.trim(),
          descripcion: input.descripcion.trim(),
          lugarComunidad: input.lugarComunidad.trim(),
          areaNombre: input.areaInvolucrada || 'Gerencia de Gestión y Desarrollo Social',
          fechaAcontecimiento: input.fechaAcontecimiento,
          datosEspecificos: input.datosEspecificosGrupo,
          contactoOpcional: input.contactoOpcionalAnonimo,
        });
        if (sbAnon) {
          expId = sbAnon.id;
          codigoExpediente = sbAnon.codigoExpediente;
          credencialAnonima = sbAnon.credencialPrivada;
          guardoEnSupabase = true;
        }
      } else if (input.modalidad === 'identificada' && liveSession && currentUser && perfilId) {
        const sbIdent = await sbCrearExpedienteIdentificado({
          usuarioId: currentUser.id,
          perfilUsuarioId: perfilId,
          codigoExpediente,
          grupoCodigo: input.grupoCodigo,
          tipoCaso: input.tipoCaso,
          asunto: input.asunto.trim(),
          descripcion: input.descripcion.trim(),
          lugarComunidad: input.lugarComunidad.trim(),
          areaInvolucrada: input.areaInvolucrada || 'Gerencia de Gestión y Desarrollo Social',
          fechaAcontecimiento: input.fechaAcontecimiento,
          datosEspecificos: input.datosEspecificosGrupo,
        });
        if (!sbIdent.ok) {
          return { ok: false, error: sbIdent.error ?? 'Error guardando en Supabase.' };
        }
        if (sbIdent.id) expId = sbIdent.id;
        guardoEnSupabase = true;
      }

      const evidencias: EvidenciaAdjunta[] = [];
      for (const ev of input.evidencias ?? []) {
        let rutaStorage: string | undefined;
        if (guardoEnSupabase) {
          const up = await sbSubirYRegistrarEvidencia({
            expedienteId: expId,
            tipo: ev.tipo,
            nombreArchivo: ev.nombreArchivo,
            origen: 'usuario',
            file: ev.file,
            anonimoAuth:
              input.modalidad === 'anonima' && credencialAnonima
                ? { codigo: codigoExpediente, credencial: credencialAnonima }
                : undefined,
          });
          if (up.ok) rutaStorage = up.rutaStorage;
        }
        evidencias.push({
          id: uid('ev'),
          expedienteId: expId,
          tipo: ev.tipo,
          nombreArchivo: ev.nombreArchivo,
          tamanoTexto: ev.tamanoTexto,
          previewUrl: ev.previewUrl,
          rutaStorage,
          origen: 'usuario',
          fechaCarga: now,
        });
      }

      const nuevo: Expediente = {
        id: expId,
        codigoExpediente,
        credencialAnonima,
        modalidad: input.modalidad,
        usuarioId: input.modalidad === 'identificada' ? currentUser?.id : undefined,
        perfilUsuarioId: perfilId,
        solicitanteNombrePublico: nombrePublico,
        grupoCodigo: input.grupoCodigo,
        tipoCaso: input.tipoCaso,
        asunto: input.asunto.trim(),
        descripcion: input.descripcion.trim(),
        lugarComunidad: input.lugarComunidad.trim(),
        areaInvolucrada: input.areaInvolucrada || 'Gerencia de Gestión y Desarrollo Social',
        fechaAcontecimiento: input.fechaAcontecimiento,
        datosEspecificosGrupo: input.datosEspecificosGrupo,
        contactoOpcionalAnonimo: input.contactoOpcionalAnonimo,
        fichaCodigo: 'SSYMA-P03.11-F04',
        etapaActual: 1,
        estado: 'RECIBIDO',
        fechaRegistro: now,
        fechaLimiteEtapa1: sumarHoras(now, state.config.plazoEtapa1Horas, state.config.tipoCalculoPlazo),
        conformidadReclamante: 'Pendiente',
        evidencias,
        respuestas: [],
        historialEstados: [
          {
            id: uid('hist'),
            estadoNuevo: 'RECIBIDO',
            comentario:
              input.modalidad === 'anonima'
                ? 'Caso presentado bajo modalidad anónima segura.'
                : `Caso presentado por ${nombrePublico} (${input.grupoCodigo}).`,
            actor: nombrePublico,
            fechaCambio: now,
          },
        ],
        ampliacionesPlazo: [],
      };

      setState((prev) => {
        const exists = prev.expedientes.some(
          (e) => e.id === nuevo.id || e.codigoExpediente === nuevo.codigoExpediente
        );
        if (exists) return prev;
        return {
          ...prev,
          expedientes: [nuevo, ...prev.expedientes],
        };
      });

      return { ok: true, expediente: nuevo };
    } finally {
      creatingExpRef.current = false;
    }
  };

  const consultarAnonimo: AppContextValue['consultarAnonimo'] = async (codigo, credencial) => {
    if (supabaseOnline) {
      const sbFound = await sbConsultarAnonimo(codigo, credencial);
      if (sbFound) return sbFound;
    }
    const codeClean = codigo.trim().toUpperCase();
    const credClean = credencial.trim().toUpperCase();
    return (
      state.expedientes.find(
        (e) =>
          e.modalidad === 'anonima' &&
          e.codigoExpediente.toUpperCase() === codeClean &&
          (e.credencialAnonima ?? '').toUpperCase() === credClean
      ) ?? null
    );
  };

  const actualizarEtapa1: AppContextValue['actualizarEtapa1'] = (expedienteId, payload) => {
    const now = new Date().toISOString();
    const target = state.expedientes.find((e) => e.id === expedienteId);
    if (!target) return;
    const fechaLimiteEtapa2 = sumarHoras(now, state.config.plazoEtapa2Horas, state.config.tipoCalculoPlazo);

    if (liveSession) {
      void sbActualizarEtapa1(expedienteId, target.codigoExpediente, target.usuarioId, {
        ...payload,
        fechaLimiteEtapa2,
      });
    }

    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              tipoCaso: payload.tipoCaso,
              areaInvolucrada: payload.areaInvolucrada,
              responsableAsignado: payload.responsableAsignado,
              etapaActual: 2,
              estado: 'REGISTRADO',
              fechaLimiteEtapa2,
              respuestas: payload.enviarAcuse
                ? [
                    ...e.respuestas,
                    {
                      id: uid('resp'),
                      etapa: 1,
                      asunto: `Acuse de recibo - Expediente ${target.codigoExpediente}`,
                      contenido: `Caso derivado al área: ${payload.areaInvolucrada}.`,
                      revisionLegalAplicada: false,
                      constanciaRecepcionCodigo: `ACU-${Date.now().toString().slice(-6)}`,
                      fechaEmision: now,
                    },
                  ]
                : e.respuestas,
              historialEstados: [
                ...e.historialEstados,
                {
                  id: uid('hist'),
                  estadoAnterior: e.estado,
                  estadoNuevo: 'REGISTRADO',
                  comentario: payload.comentario || `Etapa 1 completada. Derivado a ${payload.areaInvolucrada}.`,
                  actor: 'Administrador Cerro Corona',
                  fechaCambio: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const registrarInvestigacionYCriticidad: AppContextValue['registrarInvestigacionYCriticidad'] = (
    expedienteId,
    payload
  ) => {
    const now = new Date().toISOString();
    const plazoDias = obtenerPlazoDiasPorCriticidad(payload.criticidad, state.config);
    const fechaLimiteResolucion = sumarDias(now, plazoDias, state.config.tipoCalculoPlazo);

    if (liveSession) {
      void sbRegistrarInvestigacion(expedienteId, {
        ...payload,
        fechaLimiteResolucion,
      });
    }

    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              etapaActual: 2,
              estado: 'EN_INVESTIGACION',
              criticidad: payload.criticidad,
              fechaAsignacionCriticidad: now,
              fechaLimiteResolucion,
              investigacion: {
                evaluacionConjunta: payload.evaluacionConjunta,
                hallazgos: payload.hallazgos,
                esQuejaOReclamo: true,
                reunionCoordinada: payload.reunionCoordinada,
                fechaRegistro: now,
              },
              historialEstados: [
                ...e.historialEstados,
                {
                  id: uid('hist'),
                  estadoAnterior: e.estado,
                  estadoNuevo: 'EN_INVESTIGACION',
                  comentario: `Criticidad ${payload.criticidad} asignada (${plazoDias} días).`,
                  actor: 'Administrador Cerro Corona',
                  fechaCambio: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const guardarPlanAccion: AppContextValue['guardarPlanAccion'] = (expedienteId, payload) => {
    const now = new Date().toISOString();
    if (liveSession) {
      void sbGuardarPlanAccion(expedienteId, payload);
    }

    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              etapaActual: 3,
              estado: 'EN_EJECUCION',
              planAccion: {
                id: e.planAccion?.id ?? uid('pa'),
                resumen: payload.resumen,
                propuestaSolucion: payload.propuestaSolucion,
                actividades: payload.actividades,
                fechaCreacion: e.planAccion?.fechaCreacion ?? now,
              },
              historialEstados: [
                ...e.historialEstados,
                {
                  id: uid('hist'),
                  estadoAnterior: e.estado,
                  estadoNuevo: 'EN_EJECUCION',
                  comentario: `Plan de acción registrado (${payload.actividades.length} actividades).`,
                  actor: 'Administrador Cerro Corona',
                  fechaCambio: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const actualizarEstadoActividad: AppContextValue['actualizarEstadoActividad'] = (
    expedienteId,
    actividadId,
    estadoEjecucion,
    observaciones
  ) => {
    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) => {
        if (e.id !== expedienteId || !e.planAccion) return e;
        return {
          ...e,
          planAccion: {
            ...e.planAccion,
            actividades: e.planAccion.actividades.map((a) =>
              a.id === actividadId ? { ...a, estadoEjecucion, observaciones: observaciones ?? a.observaciones } : a
            ),
          },
        };
      }),
    }));
  };

  const emitirRespuesta: AppContextValue['emitirRespuesta'] = (expedienteId, payload) => {
    const now = new Date().toISOString();
    const target = state.expedientes.find((e) => e.id === expedienteId);
    if (!target) return;
    if (liveSession) {
      void sbEmitirRespuesta(expedienteId, target.usuarioId, target.codigoExpediente, payload);
    }
    const nuevoEstado: EstadoExpedienteCodigo = payload.solicitarConformidad
      ? 'PENDIENTE_CONFORMIDAD'
      : 'RESPUESTA_ENVIADA';

    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              etapaActual: 3,
              estado: nuevoEstado,
              conformidadReclamante: payload.solicitarConformidad ? 'Pendiente' : e.conformidadReclamante,
              respuestas: [
                ...e.respuestas,
                {
                  id: uid('resp'),
                  etapa: payload.etapa,
                  asunto: payload.asunto,
                  contenido: payload.contenido,
                  revisionLegalAplicada: payload.revisionLegalAplicada,
                  constanciaRecepcionCodigo: `RESP-${Date.now().toString().slice(-6)}`,
                  fechaEmision: now,
                },
              ],
              historialEstados: [
                ...e.historialEstados,
                {
                  id: uid('hist'),
                  estadoAnterior: e.estado,
                  estadoNuevo: nuevoEstado,
                  comentario: `Respuesta emitida: ${payload.asunto}`,
                  actor: 'Administrador Cerro Corona',
                  fechaCambio: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const ampliarPlazo: AppContextValue['ampliarPlazo'] = (expedienteId, diasAdicionales, justificacion) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const baseDate = target.fechaLimiteResolucion ?? target.fechaLimiteEtapa2 ?? target.fechaLimiteEtapa1;
      const nuevaFecha = sumarDias(baseDate, diasAdicionales, prev.config.tipoCalculoPlazo);
      return {
        ...prev,
        expedientes: prev.expedientes.map((e) =>
          e.id === expedienteId
            ? {
                ...e,
                fechaLimiteResolucion: nuevaFecha,
                ampliacionesPlazo: [
                  ...e.ampliacionesPlazo,
                  {
                    id: uid('amp'),
                    fechaLimiteAnterior: baseDate,
                    fechaLimiteNueva: nuevaFecha,
                    justificacion,
                    notificadoReclamante: true,
                    fechaAmpliacion: now,
                  },
                ],
              }
            : e
        ),
      };
    });
  };

  const cambiarEstadoExpediente: AppContextValue['cambiarEstadoExpediente'] = (
    expedienteId,
    nuevoEstado,
    comentario
  ) => {
    const now = new Date().toISOString();
    if (liveSession) {
      void sbCambiarEstado(expedienteId, nuevoEstado, comentario);
    }
    const isClosed = nuevoEstado === 'CERRADO' || nuevoEstado === 'ARCHIVADO';
    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              estado: nuevoEstado,
              fechaCierre: isClosed ? e.fechaCierre ?? now : e.fechaCierre,
              historialEstados: [
                ...e.historialEstados,
                {
                  id: uid('hist'),
                  estadoAnterior: e.estado,
                  estadoNuevo: nuevoEstado,
                  comentario: comentario || `Estado actualizado a ${nuevoEstado}`,
                  actor: 'Administrador Cerro Corona',
                  fechaCambio: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const agregarEvidencia: AppContextValue['agregarEvidencia'] = async (expedienteId, evidencia) => {
    const now = new Date().toISOString();
    let rutaStorage: string | undefined;

    if (liveSession) {
      const res = await sbSubirYRegistrarEvidencia({
        expedienteId,
        tipo: evidencia.tipo,
        nombreArchivo: evidencia.nombreArchivo,
        origen: evidencia.origen,
        file: evidencia.file,
      });
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'No se pudo guardar la evidencia en Supabase.' };
      }
      rutaStorage = res.rutaStorage;
    }

    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              evidencias: [
                ...e.evidencias,
                {
                  id: uid('ev'),
                  expedienteId,
                  tipo: evidencia.tipo,
                  nombreArchivo: evidencia.nombreArchivo,
                  tamanoTexto: evidencia.tamanoTexto,
                  origen: evidencia.origen,
                  previewUrl: evidencia.previewUrl,
                  rutaStorage,
                  fechaCarga: now,
                },
              ],
            }
          : e
      ),
    }));
    return { ok: true };
  };

  const registrarConformidad: AppContextValue['registrarConformidad'] = (expedienteId, conforme, comentario) => {
    const now = new Date().toISOString();
    if (liveSession) {
      void sbRegistrarConformidad(expedienteId, conforme);
    }
    const nuevoEstado: EstadoExpedienteCodigo = conforme ? 'CERRADO' : 'PENDIENTE_CONFORMIDAD';
    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              conformidadReclamante: conforme ? 'Conforme' : 'Disconforme',
              estado: nuevoEstado,
              fechaCierre: conforme ? now : e.fechaCierre,
              historialEstados: [
                ...e.historialEstados,
                {
                  id: uid('hist'),
                  estadoAnterior: e.estado,
                  estadoNuevo: nuevoEstado,
                  comentario: conforme ? 'Conformidad registrada.' : comentario ?? 'Disconformidad registrada.',
                  actor: e.solicitanteNombrePublico,
                  fechaCambio: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const solicitarApelacion: AppContextValue['solicitarApelacion'] = (
    expedienteId,
    fundamentos,
    documentosAdicionales
  ) => {
    const now = new Date().toISOString();
    if (liveSession) {
      void sbSolicitarApelacion(expedienteId, fundamentos);
    }
    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId
          ? {
              ...e,
              conformidadReclamante: 'Disconforme',
              estado: 'EN_APELACION',
              apelacion: {
                id: uid('apel'),
                fundamentos,
                documentosAdicionales,
                estado: 'Registrada',
                comiteConvocado: false,
                fechaSolicitud: now,
              },
            }
          : e
      ),
    }));
  };

  const resolverApelacion: AppContextValue['resolverApelacion'] = (expedienteId, payload) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      expedientes: prev.expedientes.map((e) =>
        e.id === expedienteId && e.apelacion
          ? {
              ...e,
              estado: payload.estado === 'Resuelta' ? 'CERRADO' : 'EN_APELACION',
              fechaCierre: payload.estado === 'Resuelta' ? now : e.fechaCierre,
              apelacion: {
                ...e.apelacion,
                ...payload,
                fechaResolucion: payload.estado === 'Resuelta' ? now : e.apelacion.fechaResolucion,
              },
            }
          : e
      ),
    }));
  };

  const actualizarConfiguracion: AppContextValue['actualizarConfiguracion'] = (config) => {
    setState((prev) => ({ ...prev, config }));
  };

  const marcarNotificacionLeida: AppContextValue['marcarNotificacionLeida'] = (id) => {
    if (liveSession) void sbMarcarNotificacionLeida(id);
    setState((prev) => ({
      ...prev,
      notificaciones: prev.notificaciones.map((n) => (n.id === id ? { ...n, leida: true } : n)),
    }));
  };

  const resetearDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setLiveSession(false);
    setLiveUser(null);
    setState({
      usuarios: DEMO_USUARIOS,
      perfiles: DEMO_PERFILES,
      solicitudesPerfil: DEMO_SOLICITUDES_PERFIL,
      expedientes: DEMO_EXPEDIENTES,
      notificaciones: DEMO_NOTIFICACIONES,
      auditoria: DEMO_AUDITORIA,
      config: DEFAULT_CONFIG,
      currentUserId: null,
    });
  };

  return (
    <AppContext.Provider
      value={{
        ...state,
        currentUser,
        supabaseOnline,
        liveSession,
        cargandoSync,
        refrescarDesdeSupabase,
        login,
        loginDemoUser,
        logout,
        registerUsuario,
        solicitarPerfil,
        resolverPerfil,
        crearExpediente,
        consultarAnonimo,
        actualizarEtapa1,
        registrarInvestigacionYCriticidad,
        guardarPlanAccion,
        actualizarEstadoActividad,
        emitirRespuesta,
        ampliarPlazo,
        cambiarEstadoExpediente,
        agregarEvidencia,
        registrarConformidad,
        solicitarApelacion,
        resolverApelacion,
        actualizarConfiguracion,
        marcarNotificacionLeida,
        resetearDemo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore debe usarse dentro de AppProvider');
  return ctx;
}
