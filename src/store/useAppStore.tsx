import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_CONFIG,
  DEMO_AUDITORIA,
  DEMO_EXPEDIENTES,
  DEMO_NOTIFICACIONES,
  DEMO_PERFILES,
  DEMO_SOLICITUDES_PERFIL,
  DEMO_USUARIOS,
} from '../data/seedDemo';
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
    // Fallback to seed data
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
  evidencias?: Array<{ tipo: EvidenciaAdjunta['tipo']; nombreArchivo: string; tamanoTexto: string; previewUrl?: string }>;
}

interface AppContextValue extends PersistedState {
  currentUser: Usuario | null;
  login: (identificador: string, password: string) => { ok: boolean; error?: string };
  loginByUserId: (userId: string) => void;
  logout: () => void;
  registerUsuario: (input: {
    nombres: string;
    apellidos: string;
    correo?: string;
    celular?: string;
    password: string;
    grupoInicial?: GrupoInteresCodigo;
    datosAcreditacion?: Record<string, string>;
  }) => { ok: boolean; error?: string; userId?: string };
  solicitarPerfil: (
    usuarioId: string,
    grupoCodigo: GrupoInteresCodigo,
    datosAcreditacion: Record<string, string>
  ) => { ok: boolean; error?: string };
  resolverPerfil: (perfilId: string, nuevoEstado: EstadoPerfil, comentario: string) => void;
  crearExpediente: (input: CrearExpedienteInput) => {
    ok: boolean;
    error?: string;
    expediente?: Expediente;
  };
  consultarAnonimo: (codigo: string, credencial: string) => Expediente | null;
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
    evidencia: { tipo: EvidenciaAdjunta['tipo']; nombreArchivo: string; tamanoTexto: string; origen: 'usuario' | 'administrador' }
  ) => void;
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

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentUser = state.usuarios.find((u) => u.id === state.currentUserId) ?? null;

  const login: AppContextValue['login'] = (identificador, password) => {
    const clean = identificador.trim().toLowerCase();
    const user = state.usuarios.find(
      (u) => u.correo?.toLowerCase() === clean || u.celular === identificador.trim()
    );
    if (!user) return { ok: false, error: 'No se encontró una cuenta con ese correo o celular.' };
    if (user.passwordHash !== password) return { ok: false, error: 'Contraseña incorrecta.' };
    if (!user.activo) return { ok: false, error: 'Esta cuenta se encuentra deshabilitada.' };
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    return { ok: true };
  };

  const loginByUserId: AppContextValue['loginByUserId'] = (userId) => {
    setState((prev) => ({ ...prev, currentUserId: userId }));
  };

  const logout = () => setState((prev) => ({ ...prev, currentUserId: null }));

  const registerUsuario: AppContextValue['registerUsuario'] = (input) => {
    const correoClean = input.correo?.trim().toLowerCase() || undefined;
    const celularClean = input.celular?.trim() || undefined;
    if (!correoClean && !celularClean) {
      return { ok: false, error: 'Debe ingresar correo electrónico o número de celular.' };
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
      rol: 'USUARIO', // Regla 1: Nunca se crea un segundo administrador
      nombres: input.nombres.trim(),
      apellidos: input.apellidos.trim(),
      correo: correoClean,
      celular: celularClean,
      passwordHash: input.password,
      verificado: true,
      activo: true,
      fechaRegistro: now,
    };

    const newPerfiles: PerfilUsuario[] = [];
    const newNotifs: NotificacionItem[] = [
      {
        id: uid('not'),
        usuarioId: newUserId,
        evento: 'Confirmación de registro',
        canal: correoClean ? 'correo' : 'sms',
        mensaje: `Bienvenido(a) ${newUser.nombres}. Su cuenta fue creada y verificada correctamente.`,
        leida: false,
        fechaEnvio: now,
      },
    ];

    if (input.grupoInicial) {
      newPerfiles.push({
        id: uid('perf'),
        usuarioId: newUserId,
        grupoCodigo: input.grupoInicial,
        estado: 'Pendiente de aprobación',
        datosAcreditacion: input.datosAcreditacion ?? {},
        fechaSolicitud: now,
      });
    }

    const audit: AuditoriaItem = {
      id: uid('aud'),
      modulo: 'Usuarios',
      accion: 'Registro de nuevo usuario',
      entidad: 'usuarios',
      entidadId: newUserId,
      actor: `${newUser.nombres} ${newUser.apellidos}`,
      detalle: `Registro vía ${correoClean ? 'correo' : 'celular'}${input.grupoInicial ? ` con solicitud de perfil ${input.grupoInicial}` : ''}.`,
      fechaAccion: now,
    };

    setState((prev) => ({
      ...prev,
      usuarios: [...prev.usuarios, newUser],
      perfiles: [...prev.perfiles, ...newPerfiles],
      notificaciones: [newNotifs[0], ...prev.notificaciones],
      auditoria: [audit, ...prev.auditoria],
      currentUserId: newUserId,
    }));

    return { ok: true, userId: newUserId };
  };

  const solicitarPerfil: AppContextValue['solicitarPerfil'] = (usuarioId, grupoCodigo, datosAcreditacion) => {
    const existing = state.perfiles.find((p) => p.usuarioId === usuarioId && p.grupoCodigo === grupoCodigo);
    if (existing && existing.estado !== 'Rechazado') {
      return { ok: false, error: `Ya tiene una solicitud o perfil en estado "${existing.estado}" para este grupo.` };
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
      auditoria: [
        {
          id: uid('aud'),
          modulo: 'Perfiles',
          accion: 'Solicitud de perfil de grupo de interés',
          entidad: 'perfiles_usuario',
          entidadId: perfil.id,
          actor: currentUser ? `${currentUser.nombres} ${currentUser.apellidos}` : 'Usuario',
          detalle: `Solicitud de perfil ${grupoCodigo}`,
          fechaAccion: now,
        },
        ...prev.auditoria,
      ],
    }));
    return { ok: true };
  };

  const resolverPerfil: AppContextValue['resolverPerfil'] = (perfilId, nuevoEstado, comentario) => {
    const target = state.perfiles.find((p) => p.id === perfilId);
    if (!target) return;
    const now = new Date().toISOString();

    const hist: SolicitudAprobacionPerfil = {
      id: uid('sol-p'),
      perfilUsuarioId: perfilId,
      estadoAnterior: target.estado,
      estadoNuevo: nuevoEstado,
      comentario,
      revisadoPor: 'Administrador Cerro Corona',
      fechaEvento: now,
    };

    const notif: NotificacionItem = {
      id: uid('not'),
      usuarioId: target.usuarioId,
      evento: `Perfil ${nuevoEstado}`,
      canal: 'plataforma',
      mensaje: `Su solicitud de perfil (${target.grupoCodigo}) cambió a estado: ${nuevoEstado}. ${comentario ? `Obs.: ${comentario}` : ''}`,
      leida: false,
      fechaEnvio: now,
    };

    const audit: AuditoriaItem = {
      id: uid('aud'),
      modulo: 'Perfiles',
      accion: `Cambio de estado de perfil a ${nuevoEstado}`,
      entidad: 'perfiles_usuario',
      entidadId: perfilId,
      actor: 'Administrador Cerro Corona',
      detalle: `${target.grupoCodigo}: ${target.estado} -> ${nuevoEstado}. ${comentario}`,
      fechaAccion: now,
    };

    setState((prev) => ({
      ...prev,
      perfiles: prev.perfiles.map((p) =>
        p.id === perfilId
          ? { ...p, estado: nuevoEstado, observacionAdmin: comentario, fechaResolucion: now }
          : p
      ),
      solicitudesPerfil: [hist, ...prev.solicitudesPerfil],
      notificaciones: [notif, ...prev.notificaciones],
      auditoria: [audit, ...prev.auditoria],
    }));
  };

  const crearExpediente: AppContextValue['crearExpediente'] = (input) => {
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
    const codigoExpediente = generarCodigoExpediente(existingCodes);
    const credencialAnonima = input.modalidad === 'anonima' ? generarCredencialAnonima() : undefined;
    const expId = uid('exp');

    const evidencias: EvidenciaAdjunta[] = (input.evidencias ?? []).map((ev) => ({
      id: uid('ev'),
      expedienteId: expId,
      tipo: ev.tipo,
      nombreArchivo: ev.nombreArchivo,
      tamanoTexto: ev.tamanoTexto,
      previewUrl: ev.previewUrl,
      origen: 'usuario',
      fechaCarga: now,
    }));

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

    const notif: NotificacionItem = {
      id: uid('not'),
      expedienteId: expId,
      codigoExpediente,
      usuarioId: nuevo.usuarioId,
      evento: 'Recepción de caso',
      canal: 'plataforma',
      mensaje: `Expediente ${codigoExpediente} registrado correctamente. Plazo Etapa 1: 48 horas.`,
      leida: false,
      fechaEnvio: now,
    };

    const audit: AuditoriaItem = {
      id: uid('aud'),
      modulo: 'Expedientes',
      accion: `Nuevo expediente ${input.tipoCaso}`,
      entidad: 'expedientes',
      entidadId: codigoExpediente,
      actor: nombrePublico,
      detalle: `Grupo: ${input.grupoCodigo} | Modalidad: ${input.modalidad}`,
      fechaAccion: now,
    };

    setState((prev) => ({
      ...prev,
      expedientes: [nuevo, ...prev.expedientes],
      notificaciones: [notif, ...prev.notificaciones],
      auditoria: [audit, ...prev.auditoria],
    }));

    return { ok: true, expediente: nuevo };
  };

  const consultarAnonimo: AppContextValue['consultarAnonimo'] = (codigo, credencial) => {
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
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const nuevoEstado: EstadoExpedienteCodigo = 'REGISTRADO';
      const respuestas = [...target.respuestas];
      if (payload.enviarAcuse) {
        respuestas.push({
          id: uid('resp'),
          etapa: 1,
          asunto: `Acuse de recibo - Expediente ${target.codigoExpediente}`,
          contenido: payload.esQuejaOReclamo
            ? `Su caso fue verificado por la Gerencia de Gestión y Desarrollo Social, registrado en la matriz SSYMA-P03.11-F04 y derivado al área: ${payload.areaInvolucrada}.`
            : `Su comunicación fue derivada conforme al lineamiento de comunicaciones externas al área: ${payload.areaInvolucrada}.`,
          revisionLegalAplicada: false,
          constanciaRecepcionCodigo: `ACU-${Date.now().toString().slice(-6)}`,
          fechaEmision: now,
        });
      }

      return {
        ...prev,
        expedientes: prev.expedientes.map((e) =>
          e.id === expedienteId
            ? {
                ...e,
                tipoCaso: payload.tipoCaso,
                areaInvolucrada: payload.areaInvolucrada,
                responsableAsignado: payload.responsableAsignado,
                etapaActual: 2,
                estado: nuevoEstado,
                fechaLimiteEtapa2: sumarHoras(now, prev.config.plazoEtapa2Horas, prev.config.tipoCalculoPlazo),
                respuestas,
                historialEstados: [
                  ...e.historialEstados,
                  {
                    id: uid('hist'),
                    estadoAnterior: e.estado,
                    estadoNuevo: nuevoEstado,
                    comentario: payload.comentario || `Etapa 1 completada. Derivado a ${payload.areaInvolucrada}.`,
                    actor: 'Administrador Cerro Corona',
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: 'Cambio de estado',
            canal: 'plataforma',
            mensaje: `Su expediente ${target.codigoExpediente} pasó a etapa de Investigación y Plan de Acción (${payload.areaInvolucrada}).`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Asignaciones',
            accion: 'Cierre de Etapa 1 y derivación a área',
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: `Área: ${payload.areaInvolucrada} | Responsable: ${payload.responsableAsignado}`,
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
  };

  const registrarInvestigacionYCriticidad: AppContextValue['registrarInvestigacionYCriticidad'] = (
    expedienteId,
    payload
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const plazoDias = obtenerPlazoDiasPorCriticidad(payload.criticidad, prev.config);
      const fechaLimiteResolucion = sumarDias(now, plazoDias, prev.config.tipoCalculoPlazo);
      const nuevoEstado: EstadoExpedienteCodigo = 'EN_INVESTIGACION';

      return {
        ...prev,
        expedientes: prev.expedientes.map((e) =>
          e.id === expedienteId
            ? {
                ...e,
                etapaActual: 2,
                estado: nuevoEstado,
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
                    estadoNuevo: nuevoEstado,
                    comentario: `Criticidad ${payload.criticidad} asignada (${plazoDias} días ${prev.config.tipoCalculoPlazo}).`,
                    actor: 'Administrador Cerro Corona',
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Investigación',
            accion: `Asignación de criticidad ${payload.criticidad}`,
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: `Plazo máximo: ${plazoDias} días (${prev.config.tipoCalculoPlazo})`,
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
  };

  const guardarPlanAccion: AppContextValue['guardarPlanAccion'] = (expedienteId, payload) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const nuevoEstado: EstadoExpedienteCodigo = 'EN_EJECUCION';
      return {
        ...prev,
        expedientes: prev.expedientes.map((e) =>
          e.id === expedienteId
            ? {
                ...e,
                etapaActual: 3,
                estado: nuevoEstado,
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
                    estadoNuevo: nuevoEstado,
                    comentario: `Plan de acción registrado (${payload.actividades.length} actividades) y en ejecución.`,
                    actor: 'Administrador Cerro Corona',
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: 'Plan de acción en ejecución',
            canal: 'plataforma',
            mensaje: `Se aprobó el plan de acción para su expediente ${target.codigoExpediente}.`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Plan de acción',
            accion: 'Registro / actualización de plan de acción',
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: `${payload.actividades.length} actividades definidas`,
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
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
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const nuevoEstado: EstadoExpedienteCodigo = payload.solicitarConformidad
        ? 'PENDIENTE_CONFORMIDAD'
        : 'RESPUESTA_ENVIADA';

      return {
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
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: 'Respuesta emitida',
            canal: 'correo',
            mensaje: `Se emitió respuesta formal para el expediente ${target.codigoExpediente}: ${payload.asunto}.`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Respuestas',
            accion: 'Emisión de carta de respuesta',
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: payload.asunto,
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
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
                historialEstados: [
                  ...e.historialEstados,
                  {
                    id: uid('hist'),
                    estadoAnterior: e.estado,
                    estadoNuevo: e.estado,
                    comentario: `Ampliación de plazo (+${diasAdicionales} días): ${justificacion}`,
                    actor: 'Administrador Cerro Corona',
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: 'Notificación de ampliación de plazo',
            canal: 'correo',
            mensaje: `Se amplió en ${diasAdicionales} días el plazo del expediente ${target.codigoExpediente}. Motivo: ${justificacion}`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Seguimiento',
            accion: `Ampliación de plazo (+${diasAdicionales} días)`,
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: justificacion,
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
  };

  const cambiarEstadoExpediente: AppContextValue['cambiarEstadoExpediente'] = (
    expedienteId,
    nuevoEstado,
    comentario
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const isClosed = nuevoEstado === 'CERRADO' || nuevoEstado === 'ARCHIVADO';
      return {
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
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: isClosed ? 'Cierre del expediente' : 'Cambio de estado',
            canal: 'plataforma',
            mensaje: `Expediente ${target.codigoExpediente} cambió de estado a ${nuevoEstado}.`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Expedientes',
            accion: `Cambio de estado a ${nuevoEstado}`,
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: comentario || 'Actualización administrativa',
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
  };

  const agregarEvidencia: AppContextValue['agregarEvidencia'] = (expedienteId, evidencia) => {
    const now = new Date().toISOString();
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
                  ...evidencia,
                  fechaCarga: now,
                },
              ],
            }
          : e
      ),
    }));
  };

  const registrarConformidad: AppContextValue['registrarConformidad'] = (expedienteId, conforme, comentario) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      const nuevoEstado: EstadoExpedienteCodigo = conforme ? 'CERRADO' : 'PENDIENTE_CONFORMIDAD';
      return {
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
                    comentario: conforme
                      ? 'Reclamante registró conformidad. Expediente cerrado.'
                      : `Reclamante registró disconformidad: ${comentario ?? 'Solicita revisión'}`,
                    actor: target.solicitanteNombrePublico,
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
      };
    });
  };

  const solicitarApelacion: AppContextValue['solicitarApelacion'] = (
    expedienteId,
    fundamentos,
    documentosAdicionales
  ) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target) return prev;
      return {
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
                historialEstados: [
                  ...e.historialEstados,
                  {
                    id: uid('hist'),
                    estadoAnterior: e.estado,
                    estadoNuevo: 'EN_APELACION',
                    comentario: `Solicitud de segunda revisión / apelación registrada.`,
                    actor: target.solicitanteNombrePublico,
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: 'Solicitud de apelación',
            canal: 'plataforma',
            mensaje: `Se registró la apelación del expediente ${target.codigoExpediente}.`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Apelaciones',
            accion: 'Registro de apelación por reclamante',
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: target.solicitanteNombrePublico,
            detalle: fundamentos.slice(0, 120),
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
  };

  const resolverApelacion: AppContextValue['resolverApelacion'] = (expedienteId, payload) => {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.expedientes.find((e) => e.id === expedienteId);
      if (!target || !target.apelacion) return prev;
      const finalizada = payload.estado === 'Resuelta';
      const nuevoEstadoExp: EstadoExpedienteCodigo = finalizada ? 'CERRADO' : 'EN_APELACION';
      return {
        ...prev,
        expedientes: prev.expedientes.map((e) =>
          e.id === expedienteId && e.apelacion
            ? {
                ...e,
                estado: nuevoEstadoExp,
                fechaCierre: finalizada ? now : e.fechaCierre,
                apelacion: {
                  ...e.apelacion,
                  estado: payload.estado,
                  comiteConvocado: payload.comiteConvocado,
                  areasConvocadas: payload.areasConvocadas,
                  analisis: payload.analisis,
                  decision: payload.decision,
                  informeFinal: payload.informeFinal,
                  fechaResolucion: finalizada ? now : e.apelacion.fechaResolucion,
                },
                respuestas: finalizada
                  ? [
                      ...e.respuestas,
                      {
                        id: uid('resp'),
                        etapa: 3,
                        asunto: `Resolución de Apelación (${payload.decision ?? 'Emitida'})`,
                        contenido: payload.informeFinal || payload.analisis,
                        revisionLegalAplicada: true,
                        constanciaRecepcionCodigo: `APEL-${Date.now().toString().slice(-6)}`,
                        fechaEmision: now,
                      },
                    ]
                  : e.respuestas,
                historialEstados: [
                  ...e.historialEstados,
                  {
                    id: uid('hist'),
                    estadoAnterior: e.estado,
                    estadoNuevo: nuevoEstadoExp,
                    comentario: `Apelación ${payload.estado}${payload.decision ? ` - Decisión: ${payload.decision}` : ''}`,
                    actor: 'Comité de Quejas y Reclamos',
                    fechaCambio: now,
                  },
                ],
              }
            : e
        ),
        notificaciones: [
          {
            id: uid('not'),
            expedienteId,
            codigoExpediente: target.codigoExpediente,
            usuarioId: target.usuarioId,
            evento: 'Resultado de apelación',
            canal: 'correo',
            mensaje: `Actualización de apelación en expediente ${target.codigoExpediente}: ${payload.estado}.`,
            leida: false,
            fechaEnvio: now,
          },
          ...prev.notificaciones,
        ],
        auditoria: [
          {
            id: uid('aud'),
            modulo: 'Apelaciones',
            accion: `Gestión de apelación (${payload.estado})`,
            entidad: 'expedientes',
            entidadId: target.codigoExpediente,
            actor: 'Administrador Cerro Corona',
            detalle: payload.decision ? `Decisión: ${payload.decision}` : payload.analisis.slice(0, 100),
            fechaAccion: now,
          },
          ...prev.auditoria,
        ],
      };
    });
  };

  const actualizarConfiguracion: AppContextValue['actualizarConfiguracion'] = (config) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      config,
      auditoria: [
        {
          id: uid('aud'),
          modulo: 'Configuración',
          accion: 'Actualización de parámetros del sistema',
          entidad: 'configuraciones',
          entidadId: 'global',
          actor: 'Administrador Cerro Corona',
          detalle: `Cálculo de plazos: ${config.tipoCalculoPlazo} | N1:${config.plazoN1Dias}d N2:${config.plazoN2Dias}d N3:${config.plazoN3Dias}d`,
          fechaAccion: now,
        },
        ...prev.auditoria,
      ],
    }));
  };

  const marcarNotificacionLeida: AppContextValue['marcarNotificacionLeida'] = (id) => {
    setState((prev) => ({
      ...prev,
      notificaciones: prev.notificaciones.map((n) => (n.id === id ? { ...n, leida: true } : n)),
    }));
  };

  const resetearDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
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
        login,
        loginByUserId,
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
