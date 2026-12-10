import { supabase } from '../lib/supabase';
import type {
  ActividadPlan,
  AuditoriaItem,
  ConfiguracionSistema,
  EstadoExpedienteCodigo,
  EstadoPerfil,
  Expediente,
  GrupoInteresCodigo,
  NivelCriticidadCodigo,
  NotificacionItem,
  PerfilUsuario,
  TipoCasoCodigo,
  Usuario,
} from '../types/domain';

function toAuthEmail(identificador: string): { email: string; isPhone: boolean; rawPhone?: string } {
  const clean = identificador.trim();
  if (clean.includes('@')) {
    return { email: clean.toLowerCase(), isPhone: false };
  }
  const digits = clean.replace(/\D/g, '');
  return {
    email: `${digits}@celular.cerrocorona.local`,
    isPhone: true,
    rawPhone: digits,
  };
}

async function getCatalogIds() {
  if (!supabase) return null;
  const [grupos, tipos, estados, criticidades, areas] = await Promise.all([
    supabase.from('tipos_grupo_interes').select('id, codigo'),
    supabase.from('tipos_caso').select('id, codigo'),
    supabase.from('estados').select('id, codigo'),
    supabase.from('niveles_criticidad').select('id, codigo'),
    supabase.from('areas').select('id, nombre'),
  ]);
  return {
    grupoId: new Map((grupos.data ?? []).map((g) => [g.codigo, g.id])),
    tipoId: new Map((tipos.data ?? []).map((t) => [t.codigo, t.id])),
    estadoId: new Map((estados.data ?? []).map((e) => [e.codigo, e.id])),
    criticidadId: new Map((criticidades.data ?? []).map((c) => [c.codigo, c.id])),
    areaId: new Map((areas.data ?? []).map((a) => [a.nombre, a.id])),
  };
}

export async function sbTestConnection(): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('tipos_grupo_interes').select('id').limit(1);
  return !error;
}

export async function sbGetSessionUser(): Promise<Usuario | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  const authUid = data.session?.user?.id;
  if (!authUid) return null;

  const { data: row, error } = await supabase
    .from('usuarios')
    .select('id, rol_id, nombres, apellidos, correo, celular, verificado_contacto, activo, fecha_registro')
    .eq('auth_uid', authUid)
    .single();

  if (error || !row) return null;
  return {
    id: row.id,
    rol: row.rol_id === 1 ? 'ADMINISTRADOR' : 'USUARIO',
    nombres: row.nombres,
    apellidos: row.apellidos,
    correo: row.correo ?? undefined,
    celular: row.celular ?? undefined,
    passwordHash: '',
    verificado: row.verificado_contacto,
    activo: row.activo,
    fechaRegistro: row.fecha_registro,
  };
}

function translateAuthError(msg: string): string {
  const lower = msg.toLowerCase();
  if (lower.includes('rate limit')) {
    return 'Límite de correos de Supabase alcanzado (máx. ~2-4 por hora con Confirm email activo). En Supabase → Authentication → Providers → Email desactiva "Confirm email" y guarda para registrar cuentas sin límite.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Correo pendiente de confirmación en Supabase. Confirma el usuario en Authentication → Users o desactiva "Confirm email" en Providers → Email.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Credenciales inválidas o usuario aún no registrado/confirmado en Supabase Authentication.';
  }
  return msg;
}

export async function sbSignUp(input: {
  nombres: string;
  apellidos: string;
  correo?: string;
  celular?: string;
  password: string;
  grupoInicial?: GrupoInteresCodigo;
  datosAcreditacion?: Record<string, string>;
}): Promise<{ ok: boolean; error?: string; needsEmailConfirm?: boolean; usuario?: Usuario }> {
  if (!supabase) return { ok: false, error: 'Supabase no configurado.' };

  const authEmail = input.correo?.trim()
    ? input.correo.trim().toLowerCase()
    : `${(input.celular ?? '').replace(/\D/g, '')}@celular.cerrocorona.local`;

  const { data, error } = await supabase.auth.signUp({
    email: authEmail,
    password: input.password,
    options: {
      data: {
        nombres: input.nombres.trim(),
        apellidos: input.apellidos.trim(),
      },
    },
  });

  if (error || !data.user) {
    return {
      ok: false,
      error: translateAuthError(error?.message ?? 'No se pudo crear la cuenta en Supabase Auth.'),
    };
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc('registrar_usuario_app', {
    p_auth_uid: data.user.id,
    p_nombres: input.nombres.trim(),
    p_apellidos: input.apellidos.trim(),
    p_correo: input.correo?.trim().toLowerCase() ?? null,
    p_celular: input.celular?.trim() ?? null,
    p_grupo_codigo: input.grupoInicial ?? null,
    p_datos_acreditacion: input.datosAcreditacion ?? {},
  });

  if (rpcError) {
    return { ok: false, error: rpcError.message };
  }

  const usuario: Usuario = {
    id: rpcData?.usuario_id ?? data.user.id,
    rol: rpcData?.rol_id === 1 ? 'ADMINISTRADOR' : 'USUARIO',
    nombres: input.nombres.trim(),
    apellidos: input.apellidos.trim(),
    correo: input.correo?.trim().toLowerCase() || undefined,
    celular: input.celular?.trim() || undefined,
    passwordHash: '',
    verificado: true,
    activo: true,
    fechaRegistro: new Date().toISOString(),
  };

  return {
    ok: true,
    needsEmailConfirm: !data.session,
    usuario,
  };
}

export async function sbSignIn(identificador: string, password: string): Promise<{
  ok: boolean;
  error?: string;
  usuario?: Usuario;
}> {
  if (!supabase) return { ok: false, error: 'Supabase no configurado.' };
  const parsed = toAuthEmail(identificador);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.email,
    password,
  });

  if (error || !data.user) {
    return { ok: false, error: translateAuthError(error?.message ?? 'Credenciales inválidas.') };
  }

  const { data: row, error: userErr } = await supabase
    .from('usuarios')
    .select('id, rol_id, nombres, apellidos, correo, celular, verificado_contacto, activo, fecha_registro')
    .eq('auth_uid', data.user.id)
    .single();

  if (userErr || !row) {
    return { ok: false, error: userErr?.message ?? 'Perfil de usuario no encontrado en la base de datos.' };
  }

  return {
    ok: true,
    usuario: {
      id: row.id,
      rol: row.rol_id === 1 ? 'ADMINISTRADOR' : 'USUARIO',
      nombres: row.nombres,
      apellidos: row.apellidos,
      correo: row.correo ?? undefined,
      celular: row.celular ?? undefined,
      passwordHash: '',
      verificado: row.verificado_contacto,
      activo: row.activo,
      fechaRegistro: row.fecha_registro,
    },
  };
}

export async function sbSignOut(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}

export async function sbFetchAppData(isAdmin: boolean, usuarioId: string): Promise<{
  usuarios: Usuario[];
  perfiles: PerfilUsuario[];
  expedientes: Expediente[];
  notificaciones: NotificacionItem[];
  auditoria: AuditoriaItem[];
  config?: Partial<ConfiguracionSistema>;
} | null> {
  if (!supabase) return null;

  const [gruposRes, tiposRes, estadosRes, critRes, areasRes] = await Promise.all([
    supabase.from('tipos_grupo_interes').select('id, codigo'),
    supabase.from('tipos_caso').select('id, codigo'),
    supabase.from('estados').select('id, codigo'),
    supabase.from('niveles_criticidad').select('id, codigo'),
    supabase.from('areas').select('id, nombre'),
  ]);

  if (gruposRes.error || tiposRes.error || estadosRes.error) return null;

  const grupoById = new Map<number, GrupoInteresCodigo>(
    (gruposRes.data ?? []).map((g) => [g.id, g.codigo as GrupoInteresCodigo])
  );
  const tipoById = new Map<number, TipoCasoCodigo>(
    (tiposRes.data ?? []).map((t) => [t.id, t.codigo as TipoCasoCodigo])
  );
  const estadoById = new Map<number, EstadoExpedienteCodigo>(
    (estadosRes.data ?? []).map((e) => [e.id, e.codigo as EstadoExpedienteCodigo])
  );
  const critById = new Map<number, NivelCriticidadCodigo>(
    (critRes.data ?? []).map((c) => [c.id, c.codigo as NivelCriticidadCodigo])
  );
  const areaById = new Map<number, string>(
    (areasRes.data ?? []).map((a) => [a.id, a.nombre])
  );

  const usersQuery = isAdmin
    ? supabase.from('usuarios').select('id, rol_id, nombres, apellidos, correo, celular, verificado_contacto, activo, fecha_registro').order('fecha_registro', { ascending: false })
    : supabase.from('usuarios').select('id, rol_id, nombres, apellidos, correo, celular, verificado_contacto, activo, fecha_registro').eq('id', usuarioId);

  const perfilesQuery = isAdmin
    ? supabase.from('perfiles_usuario').select('*').order('fecha_solicitud', { ascending: false })
    : supabase.from('perfiles_usuario').select('*').eq('usuario_id', usuarioId).order('fecha_solicitud', { ascending: false });

  const expQuery = isAdmin
    ? supabase
        .from('expedientes')
        .select('*, evidencias(*), respuestas(*), historial_estados(*), plazos_atencion(*), investigaciones(*), planes_accion(*, actividades_plan(*)), apelaciones(*, evaluaciones_apelacion(*), informes_apelacion(*))')
        .order('fecha_registro', { ascending: false })
    : supabase
        .from('expedientes')
        .select('*, evidencias(*), respuestas(*), historial_estados(*), plazos_atencion(*), apelaciones(*)')
        .eq('usuario_id', usuarioId)
        .order('fecha_registro', { ascending: false });

  const notifsQuery = isAdmin
    ? supabase.from('notificaciones').select('*').order('fecha_envio', { ascending: false }).limit(50)
    : supabase.from('notificaciones').select('*').eq('usuario_id', usuarioId).order('fecha_envio', { ascending: false });

  const [uRes, pRes, eRes, nRes, aRes] = await Promise.all([
    usersQuery,
    perfilesQuery,
    expQuery,
    notifsQuery,
    isAdmin ? supabase.from('auditoria').select('*').order('fecha_accion', { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
  ]);

  const usuarios: Usuario[] = (uRes.data ?? []).map((r) => ({
    id: r.id,
    rol: r.rol_id === 1 ? 'ADMINISTRADOR' : 'USUARIO',
    nombres: r.nombres,
    apellidos: r.apellidos,
    correo: r.correo ?? undefined,
    celular: r.celular ?? undefined,
    passwordHash: '',
    verificado: r.verificado_contacto,
    activo: r.activo,
    fechaRegistro: r.fecha_registro,
  }));

  const userNameMap = new Map(usuarios.map((u) => [u.id, `${u.nombres} ${u.apellidos}`]));

  const perfiles: PerfilUsuario[] = (pRes.data ?? []).map((p) => ({
    id: p.id,
    usuarioId: p.usuario_id,
    grupoCodigo: grupoById.get(p.tipo_grupo_id) ?? 'COMUNIDAD',
    estado: p.estado as EstadoPerfil,
    datosAcreditacion: p.datos_acreditacion ?? {},
    observacionAdmin: p.observacion_admin ?? undefined,
    fechaSolicitud: p.fecha_solicitud,
    fechaResolucion: p.fecha_resolucion ?? undefined,
  }));

  const expedientes: Expediente[] = (eRes.data ?? []).map((row: Record<string, unknown>) => {
    const invArr = (row.investigaciones as Array<Record<string, unknown>> | undefined) ?? [];
    const paArr = (row.planes_accion as Array<Record<string, unknown>> | undefined) ?? [];
    const apelArr = (row.apelaciones as Array<Record<string, unknown>> | undefined) ?? [];
    const evArr = (row.evidencias as Array<Record<string, unknown>> | undefined) ?? [];
    const respArr = (row.respuestas as Array<Record<string, unknown>> | undefined) ?? [];
    const histArr = (row.historial_estados as Array<Record<string, unknown>> | undefined) ?? [];
    const ampArr = (row.plazos_atencion as Array<Record<string, unknown>> | undefined) ?? [];

    const inv = invArr[0];
    const pa = paArr[0];
    const apel = apelArr[0];

    return {
      id: String(row.id),
      codigoExpediente: String(row.codigo_expediente),
      modalidad: row.modalidad as 'identificada' | 'anonima',
      usuarioId: (row.usuario_id as string | null) ?? undefined,
      perfilUsuarioId: (row.perfil_usuario_id as string | null) ?? undefined,
      solicitanteNombrePublico:
        row.modalidad === 'anonima'
          ? 'Usuario Anónimo'
          : userNameMap.get(String(row.usuario_id)) ?? 'Usuario Registrado',
      grupoCodigo: grupoById.get(Number(row.grupo_interes_id)) ?? 'COMUNIDAD',
      tipoCaso: tipoById.get(Number(row.tipo_caso_id)) ?? 'SOLICITUD',
      asunto: String(row.asunto),
      descripcion: String(row.descripcion),
      lugarComunidad: String(row.lugar_comunidad ?? ''),
      areaInvolucrada: (areaById.get(Number(row.area_id)) ?? 'Gerencia de Gestión y Desarrollo Social').replace(/SSYMA/g, 'SOMMA'),
      fechaAcontecimiento: String(row.fecha_acontecimiento),
      datosEspecificosGrupo: (row.datos_especificos_grupo as Record<string, string>) ?? {},
      contactoOpcionalAnonimo: (row.contacto_opcional_anonimo as string | null) ?? undefined,
      fichaCodigo: String(row.ficha_codigo ?? 'SOMMA-P03.11-F04').replace(/SSYMA/g, 'SOMMA'),
      etapaActual: Number(row.etapa_actual ?? 1) as 1 | 2 | 3,
      estado: estadoById.get(Number(row.estado_id)) ?? 'RECIBIDO',
      criticidad: row.criticidad_id ? critById.get(Number(row.criticidad_id)) : undefined,
      fechaRegistro: String(row.fecha_registro),
      fechaAsignacionCriticidad: (row.fecha_asignacion_criticidad as string | null) ?? undefined,
      fechaLimiteEtapa1: String(row.fecha_limite_etapa1),
      fechaLimiteEtapa2: (row.fecha_limite_etapa2 as string | null) ?? undefined,
      fechaLimiteResolucion: (row.fecha_limite_resolucion as string | null) ?? undefined,
      fechaCierre: (row.fecha_cierre as string | null) ?? undefined,
      conformidadReclamante: (row.conformidad_reclamante as Expediente['conformidadReclamante']) ?? 'Pendiente',
      investigacion: inv
        ? {
            evaluacionConjunta: String(inv.evaluacion_conjunta),
            hallazgos: String(inv.hallazgos ?? ''),
            esQuejaOReclamo: Boolean(inv.es_procedente ?? true),
            fechaRegistro: String(inv.fecha_registro),
          }
        : undefined,
      planAccion: pa
        ? {
            id: String(pa.id),
            resumen: String(pa.resumen),
            propuestaSolucion: (pa.propuesta_solucion as string | null) ?? undefined,
            fechaCreacion: String(pa.fecha_creacion),
            actividades: ((pa.actividades_plan as Array<Record<string, unknown>>) ?? []).map((act) => ({
              id: String(act.id),
              actividad: String(act.actividad),
              descripcion: String(act.descripcion ?? ''),
              areaResponsable: String(act.area_responsable),
              responsableAsignado: String(act.responsable_asignado),
              fechaInicio: String(act.fecha_inicio),
              fechaLimite: String(act.fecha_limite),
              estadoEjecucion: act.estado_ejecucion as ActividadPlan['estadoEjecucion'],
              observaciones: (act.observaciones as string | null) ?? undefined,
            })),
          }
        : undefined,
      evidencias: evArr.map((ev) => ({
        id: String(ev.id),
        expedienteId: String(ev.expediente_id),
        tipo: ev.tipo as 'documento' | 'fotografia' | 'acta' | 'otro',
        nombreArchivo: String(ev.nombre_archivo),
        tamanoTexto: 'Archivo en Storage',
        origen: ev.origen as 'usuario' | 'administrador',
        rutaStorage: ev.ruta_storage ? String(ev.ruta_storage) : undefined,
        fechaCarga: String(ev.fecha_carga),
      })),
      respuestas: respArr.map((r) => ({
        id: String(r.id),
        etapa: Number(r.etapa) as 1 | 2 | 3,
        asunto: String(r.asunto),
        contenido: String(r.contenido),
        revisionLegalAplicada: Boolean(r.revision_legal_aplicada),
        fechaEmision: String(r.fecha_emision),
      })),
      historialEstados: histArr.map((h) => ({
        id: String(h.id),
        estadoAnterior: h.estado_anterior_id ? estadoById.get(Number(h.estado_anterior_id)) : undefined,
        estadoNuevo: estadoById.get(Number(h.estado_nuevo_id)) ?? 'RECIBIDO',
        comentario: String(h.comentario ?? ''),
        actor: String(h.actor_tipo ?? 'SISTEMA'),
        fechaCambio: String(h.fecha_cambio),
      })),
      ampliacionesPlazo: ampArr.map((a) => ({
        id: String(a.id),
        fechaLimiteAnterior: String(a.fecha_limite_anterior),
        fechaLimiteNueva: String(a.fecha_limite_nueva),
        justificacion: String(a.justificacion),
        notificadoReclamante: Boolean(a.notificado_reclamante),
        fechaAmpliacion: String(a.fecha_ampliacion),
      })),
      apelacion: apel
        ? {
            id: String(apel.id),
            fundamentos: String(apel.fundamentos),
            documentosAdicionales: [],
            estado: apel.estado as NonNullable<Expediente['apelacion']>['estado'],
            comiteConvocado: Boolean(((apel.evaluaciones_apelacion as Array<Record<string, unknown>>)?.[0]?.comite_convocado) ?? false),
            analisis: ((apel.evaluaciones_apelacion as Array<Record<string, unknown>>)?.[0]?.analisis as string | undefined) ?? undefined,
            decision: ((apel.informes_apelacion as Array<Record<string, unknown>>)?.[0]?.decision as NonNullable<Expediente['apelacion']>['decision']) ?? undefined,
            informeFinal: ((apel.informes_apelacion as Array<Record<string, unknown>>)?.[0]?.conclusion as string | undefined) ?? undefined,
            fechaSolicitud: String(apel.fecha_solicitud),
          }
        : undefined,
    };
  });

  const notificaciones: NotificacionItem[] = (nRes.data ?? []).map((n) => ({
    id: n.id,
    expedienteId: n.expediente_id ?? undefined,
    usuarioId: n.usuario_id ?? undefined,
    evento: n.evento,
    canal: n.canal,
    mensaje: n.mensaje,
    leida: n.leida,
    fechaEnvio: n.fecha_envio,
  }));

  const auditoria: AuditoriaItem[] = ((aRes.data ?? []) as Array<Record<string, unknown>>).map((a) => ({
    id: String(a.id),
    modulo: String(a.modulo),
    accion: String(a.accion),
    entidad: String(a.entidad),
    entidadId: String(a.entidad_id ?? ''),
    actor: 'Administrador',
    detalle: JSON.stringify(a.detalle ?? {}),
    fechaAccion: String(a.fecha_accion),
  }));

  return { usuarios, perfiles, expedientes, notificaciones, auditoria };
}

export async function sbSolicitarPerfil(
  usuarioId: string,
  grupoCodigo: GrupoInteresCodigo,
  datosAcreditacion: Record<string, string>
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no configurado.' };
  const cats = await getCatalogIds();
  const grupoId = cats?.grupoId.get(grupoCodigo);
  if (!grupoId) {
    if (!cats || cats.grupoId.size === 0) {
      return {
        ok: false,
        error:
          'Los catálogos (tipos_grupo_interes) no tienen registros visibles por RLS o están vacíos. Ejecuta supabase/004_politicas_catalogos.sql en tu SQL Editor de Supabase.',
      };
    }
    return { ok: false, error: 'Grupo de interés inválido.' };
  }

  const { error } = await supabase.from('perfiles_usuario').upsert(
    {
      usuario_id: usuarioId,
      tipo_grupo_id: grupoId,
      estado: 'Pendiente de aprobación',
      datos_acreditacion: datosAcreditacion,
      fecha_solicitud: new Date().toISOString(),
    },
    { onConflict: 'usuario_id,tipo_grupo_id' }
  );

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function sbResolverPerfil(
  perfilId: string,
  usuarioId: string,
  grupoCodigo: GrupoInteresCodigo,
  estadoAnterior: EstadoPerfil,
  nuevoEstado: EstadoPerfil,
  comentario: string
): Promise<void> {
  if (!supabase) return;
  const now = new Date().toISOString();
  await supabase
    .from('perfiles_usuario')
    .update({ estado: nuevoEstado, observacion_admin: comentario, fecha_resolucion: now })
    .eq('id', perfilId);

  await supabase.from('solicitudes_aprobacion_perfil').insert({
    perfil_usuario_id: perfilId,
    estado_anterior: estadoAnterior,
    estado_nuevo: nuevoEstado,
    comentario,
  });

  await supabase.from('notificaciones').insert({
    usuario_id: usuarioId,
    evento: `Perfil ${nuevoEstado}`,
    canal: 'plataforma',
    mensaje: `Su solicitud de perfil (${grupoCodigo}) cambió a estado: ${nuevoEstado}. ${comentario}`,
  });

  await supabase.from('auditoria').insert({
    modulo: 'Perfiles',
    accion: `Cambio de estado de perfil a ${nuevoEstado}`,
    entidad: 'perfiles_usuario',
    entidad_id: perfilId,
    detalle: { grupoCodigo, estadoAnterior, nuevoEstado, comentario },
  });
}

export async function sbCrearExpedienteIdentificado(input: {
  usuarioId: string;
  perfilUsuarioId: string;
  codigoExpediente: string;
  grupoCodigo: GrupoInteresCodigo;
  tipoCaso: TipoCasoCodigo;
  asunto: string;
  descripcion: string;
  lugarComunidad: string;
  areaInvolucrada: string;
  fechaAcontecimiento: string;
  datosEspecificos: Record<string, string>;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no configurado.' };
  const cats = await getCatalogIds();
  if (!cats) return { ok: false, error: 'No se pudieron cargar catálogos.' };

  const grupoId = cats.grupoId.get(input.grupoCodigo);
  const tipoId = cats.tipoId.get(input.tipoCaso);
  const estadoId = cats.estadoId.get('RECIBIDO');
  const areaId = cats.areaId.get(input.areaInvolucrada) ?? cats.areaId.get('Gerencia de Gestión y Desarrollo Social');

  const { data, error } = await supabase
    .from('expedientes')
    .insert({
      codigo_expediente: input.codigoExpediente,
      modalidad: 'identificada',
      usuario_id: input.usuarioId,
      perfil_usuario_id: input.perfilUsuarioId,
      grupo_interes_id: grupoId,
      tipo_caso_id: tipoId,
      estado_id: estadoId,
      area_id: areaId,
      asunto: input.asunto,
      descripcion: input.descripcion,
      lugar_comunidad: input.lugarComunidad,
      fecha_acontecimiento: input.fechaAcontecimiento,
      datos_especificos_grupo: input.datosEspecificos,
      etapa_actual: 1,
      conformidad_reclamante: 'Pendiente',
    })
    .select('id')
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? 'Error al insertar expediente.' };

  await supabase.from('historial_estados').insert({
    expediente_id: data.id,
    estado_nuevo_id: estadoId,
    comentario: `Caso presentado (${input.grupoCodigo})`,
    actor_tipo: 'USUARIO',
  });

  await supabase.from('notificaciones').insert({
    expediente_id: data.id,
    usuario_id: input.usuarioId,
    evento: 'Recepción de caso',
    canal: 'plataforma',
    mensaje: `Expediente ${input.codigoExpediente} registrado correctamente.`,
  });

  return { ok: true, id: data.id };
}

export async function sbCrearExpedienteAnonimo(payload: {
  grupoCodigo: GrupoInteresCodigo;
  tipoCaso: TipoCasoCodigo;
  asunto: string;
  descripcion: string;
  lugarComunidad: string;
  areaNombre: string;
  fechaAcontecimiento: string;
  datosEspecificos: Record<string, string>;
  contactoOpcional?: string;
}): Promise<{ id: string; codigoExpediente: string; credencialPrivada: string } | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('crear_expediente_anonimo', {
    p_grupo_codigo: payload.grupoCodigo,
    p_tipo_caso_codigo: payload.tipoCaso,
    p_asunto: payload.asunto,
    p_descripcion: payload.descripcion,
    p_lugar_comunidad: payload.lugarComunidad,
    p_area_nombre: payload.areaNombre,
    p_fecha_acontecimiento: payload.fechaAcontecimiento,
    p_datos_especificos: payload.datosEspecificos,
    p_contacto_opcional: payload.contactoOpcional ?? null,
    p_credencial_plana: null,
  });

  if (error || !data) return null;
  return {
    id: data.id,
    codigoExpediente: data.codigo_expediente,
    credencialPrivada: data.credencial_privada,
  };
}

export async function sbConsultarAnonimo(codigo: string, credencial: string): Promise<Expediente | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('consultar_expediente_anonimo', {
    p_codigo: codigo,
    p_credencial_plana: credencial,
  });
  if (error || !data) return null;

  return {
    id: data.id,
    codigoExpediente: data.codigo_expediente,
    modalidad: 'anonima',
    solicitanteNombrePublico: 'Usuario Anónimo',
    grupoCodigo: data.grupo_codigo,
    tipoCaso: data.tipo_caso,
    asunto: data.asunto,
    descripcion: 'Consulta protegida (los detalles internos no se exponen públicamente).',
    lugarComunidad: 'Protegido',
    areaInvolucrada: 'Gerencia de Gestión y Desarrollo Social',
    fechaAcontecimiento: String(data.fecha_registro).slice(0, 10),
    datosEspecificosGrupo: {},
    fichaCodigo: 'SOMMA-P03.11-F04',
    etapaActual: data.etapa_actual,
    estado: data.estado_codigo,
    criticidad: data.criticidad ?? undefined,
    fechaRegistro: data.fecha_registro,
    fechaLimiteEtapa1: data.fecha_registro,
    conformidadReclamante: data.conformidad_reclamante ?? 'Pendiente',
    evidencias: [],
    respuestas: (data.respuestas ?? []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      etapa: Number(r.etapa) as 1 | 2 | 3,
      asunto: String(r.asunto),
      contenido: String(r.contenido),
      revisionLegalAplicada: false,
      fechaEmision: String(r.fecha_emision),
    })),
    historialEstados: [],
    ampliacionesPlazo: [],
  };
}

export async function sbActualizarEtapa1(
  expedienteId: string,
  codigoExpediente: string,
  usuarioId: string | undefined,
  payload: {
    tipoCaso: TipoCasoCodigo;
    areaInvolucrada: string;
    responsableAsignado: string;
    esQuejaOReclamo: boolean;
    enviarAcuse: boolean;
    comentario: string;
    fechaLimiteEtapa2: string;
  }
): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const estadoId = cats.estadoId.get('REGISTRADO');
  const tipoId = cats.tipoId.get(payload.tipoCaso);
  const areaId = cats.areaId.get(payload.areaInvolucrada);

  await supabase
    .from('expedientes')
    .update({
      tipo_caso_id: tipoId,
      area_id: areaId,
      es_queja_o_reclamo: payload.esQuejaOReclamo,
      etapa_actual: 2,
      estado_id: estadoId,
      fecha_limite_etapa2: payload.fechaLimiteEtapa2,
    })
    .eq('id', expedienteId);

  if (areaId) {
    await supabase.from('asignaciones').insert({
      expediente_id: expedienteId,
      area_id: areaId,
      responsable_nombre: payload.responsableAsignado,
      instrucciones: payload.comentario,
    });
  }

  if (payload.enviarAcuse) {
    await supabase.from('respuestas').insert({
      expediente_id: expedienteId,
      etapa: 1,
      asunto: `Acuse de recibo - Expediente ${codigoExpediente}`,
      contenido: `Caso derivado al área: ${payload.areaInvolucrada}.`,
      revision_legal_aplicada: false,
      visible_reclamante: true,
    });
  }

  await supabase.from('historial_estados').insert({
    expediente_id: expedienteId,
    estado_nuevo_id: estadoId,
    comentario: payload.comentario || `Etapa 1 completada. Derivado a ${payload.areaInvolucrada}`,
    actor_tipo: 'ADMINISTRADOR',
  });

  if (usuarioId) {
    await supabase.from('notificaciones').insert({
      expediente_id: expedienteId,
      usuario_id: usuarioId,
      evento: 'Cambio de estado',
      canal: 'plataforma',
      mensaje: `Expediente ${codigoExpediente} pasó a Etapa 2 (${payload.areaInvolucrada}).`,
    });
  }
}

export async function sbRegistrarInvestigacion(
  expedienteId: string,
  payload: {
    criticidad: NivelCriticidadCodigo;
    evaluacionConjunta: string;
    hallazgos: string;
    fechaLimiteResolucion: string;
  }
): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const critId = cats.criticidadId.get(payload.criticidad);
  const estadoId = cats.estadoId.get('EN_INVESTIGACION');

  await supabase
    .from('expedientes')
    .update({
      etapa_actual: 2,
      estado_id: estadoId,
      criticidad_id: critId,
      fecha_asignacion_criticidad: new Date().toISOString(),
      fecha_limite_resolucion: payload.fechaLimiteResolucion,
    })
    .eq('id', expedienteId);

  await supabase.from('investigaciones').insert({
    expediente_id: expedienteId,
    evaluacion_conjunta: payload.evaluacionConjunta,
    hallazgos: payload.hallazgos,
    es_procedente: true,
  });

  await supabase.from('historial_estados').insert({
    expediente_id: expedienteId,
    estado_nuevo_id: estadoId,
    comentario: `Criticidad ${payload.criticidad} asignada.`,
    actor_tipo: 'ADMINISTRADOR',
  });
}

export async function sbGuardarPlanAccion(
  expedienteId: string,
  payload: {
    resumen: string;
    propuestaSolucion: string;
    actividades: ActividadPlan[];
  }
): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const estadoId = cats.estadoId.get('EN_EJECUCION');

  await supabase
    .from('expedientes')
    .update({ etapa_actual: 3, estado_id: estadoId })
    .eq('id', expedienteId);

  const { data: pa } = await supabase
    .from('planes_accion')
    .insert({
      expediente_id: expedienteId,
      resumen: payload.resumen,
      propuesta_solucion: payload.propuestaSolucion,
    })
    .select('id')
    .single();

  if (pa && payload.actividades.length > 0) {
    await supabase.from('actividades_plan').insert(
      payload.actividades.map((a) => ({
        plan_accion_id: pa.id,
        actividad: a.actividad,
        descripcion: a.descripcion,
        area_responsable: a.areaResponsable,
        responsable_asignado: a.responsableAsignado,
        fecha_inicio: a.fechaInicio,
        fecha_limite: a.fechaLimite,
        estado_ejecucion: a.estadoEjecucion,
        observaciones: a.observaciones ?? null,
      }))
    );
  }
}

export async function sbEmitirRespuesta(
  expedienteId: string,
  usuarioId: string | undefined,
  codigoExpediente: string,
  payload: {
    etapa: 1 | 2 | 3;
    asunto: string;
    contenido: string;
    revisionLegalAplicada: boolean;
    solicitarConformidad: boolean;
  }
): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const estadoCode: EstadoExpedienteCodigo = payload.solicitarConformidad
    ? 'PENDIENTE_CONFORMIDAD'
    : 'RESPUESTA_ENVIADA';
  const estadoId = cats.estadoId.get(estadoCode);

  await supabase.from('expedientes').update({ estado_id: estadoId }).eq('id', expedienteId);
  await supabase.from('respuestas').insert({
    expediente_id: expedienteId,
    etapa: payload.etapa,
    asunto: payload.asunto,
    contenido: payload.contenido,
    revision_legal_aplicada: payload.revisionLegalAplicada,
    visible_reclamante: true,
  });

  if (usuarioId) {
    await supabase.from('notificaciones').insert({
      expediente_id: expedienteId,
      usuario_id: usuarioId,
      evento: 'Respuesta emitida',
      canal: 'correo',
      mensaje: `Respuesta emitida para ${codigoExpediente}: ${payload.asunto}`,
    });
  }
}

export async function sbCambiarEstado(
  expedienteId: string,
  nuevoEstado: EstadoExpedienteCodigo,
  comentario: string
): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const estadoId = cats.estadoId.get(nuevoEstado);
  const isClosed = nuevoEstado === 'CERRADO' || nuevoEstado === 'ARCHIVADO';

  await supabase
    .from('expedientes')
    .update({
      estado_id: estadoId,
      ...(isClosed ? { fecha_cierre: new Date().toISOString() } : {}),
    })
    .eq('id', expedienteId);

  await supabase.from('historial_estados').insert({
    expediente_id: expedienteId,
    estado_nuevo_id: estadoId,
    comentario,
    actor_tipo: 'ADMINISTRADOR',
  });
}

export async function sbRegistrarConformidad(expedienteId: string, conforme: boolean): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const estadoId = cats.estadoId.get(conforme ? 'CERRADO' : 'PENDIENTE_CONFORMIDAD');

  await supabase
    .from('expedientes')
    .update({
      conformidad_reclamante: conforme ? 'Conforme' : 'Disconforme',
      estado_id: estadoId,
      ...(conforme ? { fecha_cierre: new Date().toISOString() } : {}),
    })
    .eq('id', expedienteId);
}

export async function sbSolicitarApelacion(expedienteId: string, fundamentos: string): Promise<void> {
  if (!supabase) return;
  const cats = await getCatalogIds();
  if (!cats) return;
  const estadoId = cats.estadoId.get('EN_APELACION');

  await supabase
    .from('expedientes')
    .update({ conformidad_reclamante: 'Disconforme', estado_id: estadoId })
    .eq('id', expedienteId);

  await supabase.from('apelaciones').insert({
    expediente_id: expedienteId,
    fundamentos,
    estado: 'Registrada',
  });
}

export async function sbMarcarNotificacionLeida(id: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('notificaciones').update({ leida: true }).eq('id', id);
}

export async function sbSubirYRegistrarEvidencia(payload: {
  expedienteId: string;
  tipo: 'documento' | 'fotografia' | 'acta' | 'otro';
  nombreArchivo: string;
  origen: 'usuario' | 'administrador';
  file?: File;
  anonimoAuth?: { codigo: string; credencial: string };
}): Promise<{ ok: boolean; rutaStorage?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no configurado.' };

  const safeName = payload.nombreArchivo.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${payload.expedienteId}/${Date.now()}-${safeName}`;
  let rutaFinal = `local://${safeName}`;

  if (payload.file) {
    const { error: upErr } = await supabase.storage
      .from('evidencias')
      .upload(storagePath, payload.file, { upsert: false });

    if (upErr) {
      return { ok: false, error: `Error subiendo archivo a Storage: ${upErr.message}` };
    }
    rutaFinal = storagePath;
  }

  if (payload.anonimoAuth) {
    const { error: rpcErr } = await supabase.rpc('registrar_evidencia_anonima', {
      p_expediente_id: payload.expedienteId,
      p_codigo: payload.anonimoAuth.codigo,
      p_credencial_plana: payload.anonimoAuth.credencial,
      p_tipo: payload.tipo,
      p_nombre_archivo: payload.nombreArchivo,
      p_ruta_storage: rutaFinal,
    });
    if (rpcErr) return { ok: false, error: rpcErr.message };
    return { ok: true, rutaStorage: rutaFinal };
  }

  const { error: insErr } = await supabase.from('evidencias').insert({
    expediente_id: payload.expedienteId,
    tipo: payload.tipo,
    nombre_archivo: payload.nombreArchivo,
    ruta_storage: rutaFinal,
    origen: payload.origen,
  });

  if (insErr) return { ok: false, error: insErr.message };
  return { ok: true, rutaStorage: rutaFinal };
}

export async function sbObtenerUrlEvidencia(rutaStorage?: string): Promise<string | null> {
  if (!supabase || !rutaStorage || rutaStorage.startsWith('local://')) return null;
  const { data, error } = await supabase.storage
    .from('evidencias')
    .createSignedUrl(rutaStorage, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
