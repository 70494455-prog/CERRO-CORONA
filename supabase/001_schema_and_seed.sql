-- ============================================================================
-- COMUNIDAD CONECTADA - MINA CERRO CORONA
-- Esquema PostgreSQL / Supabase (Secciones 14, 15 y 16 del Documento Técnico)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. USUARIOS Y PERFILES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(30) UNIQUE NOT NULL, -- 'ADMINISTRADOR', 'USUARIO'
  nombre VARCHAR(80) NOT NULL,
  descripcion TEXT
);

CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid UUID UNIQUE,
  rol_id INT NOT NULL REFERENCES roles(id),
  nombres VARCHAR(120) NOT NULL,
  apellidos VARCHAR(120) NOT NULL,
  correo VARCHAR(180) UNIQUE,
  celular VARCHAR(30) UNIQUE,
  verificado_contacto BOOLEAN NOT NULL DEFAULT FALSE,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_contacto_usuario CHECK (correo IS NOT NULL OR celular IS NOT NULL)
);

-- Regla de negocio 1: Existirá una única cuenta con rol de administrador
CREATE UNIQUE INDEX IF NOT EXISTS uq_unico_administrador
  ON usuarios (rol_id)
  WHERE rol_id = 1;

CREATE TABLE IF NOT EXISTS tipos_grupo_interes (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(40) UNIQUE NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  descripcion TEXT,
  habilitado_hoy BOOLEAN NOT NULL DEFAULT TRUE,
  orden INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS perfiles_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo_grupo_id INT NOT NULL REFERENCES tipos_grupo_interes(id),
  estado VARCHAR(40) NOT NULL DEFAULT 'Pendiente de aprobación'
    CHECK (estado IN ('Pendiente de aprobación', 'Aprobado', 'Rechazado', 'Suspendido')),
  datos_acreditacion JSONB NOT NULL DEFAULT '{}'::jsonb,
  observacion_admin TEXT,
  fecha_solicitud TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fecha_resolucion TIMESTAMPTZ,
  UNIQUE (usuario_id, tipo_grupo_id)
);

CREATE TABLE IF NOT EXISTS solicitudes_aprobacion_perfil (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  perfil_usuario_id UUID NOT NULL REFERENCES perfiles_usuario(id) ON DELETE CASCADE,
  estado_anterior VARCHAR(40),
  estado_nuevo VARCHAR(40) NOT NULL,
  comentario TEXT,
  revisado_por UUID REFERENCES usuarios(id),
  fecha_evento TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. GESTIÓN DE EXPEDIENTES Y CATÁLOGOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tipos_caso (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(30) UNIQUE NOT NULL,
  nombre VARCHAR(80) NOT NULL
);

CREATE TABLE IF NOT EXISTS categorias (
  id SERIAL PRIMARY KEY,
  grupo_interes_id INT REFERENCES tipos_grupo_interes(id),
  nombre VARCHAR(120) NOT NULL
);

CREATE TABLE IF NOT EXISTS estados (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(40) UNIQUE NOT NULL,
  nombre VARCHAR(80) NOT NULL,
  etapa INT NOT NULL CHECK (etapa IN (1, 2, 3)),
  orden INT NOT NULL
);

CREATE TABLE IF NOT EXISTS niveles_criticidad (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(10) UNIQUE NOT NULL, -- N1, N2, N3
  nombre VARCHAR(60) NOT NULL,        -- Crítico, Moderado, Normal
  plazo_dias INT NOT NULL
);

CREATE TABLE IF NOT EXISTS areas (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(30) UNIQUE NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  responsable_defecto VARCHAR(140)
);

CREATE TABLE IF NOT EXISTS expedientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_expediente VARCHAR(30) UNIQUE NOT NULL,
  credencial_anonima_hash TEXT, -- Hash privado para consulta anónima segura
  modalidad VARCHAR(20) NOT NULL CHECK (modalidad IN ('identificada', 'anonima')),
  usuario_id UUID REFERENCES usuarios(id),
  perfil_usuario_id UUID REFERENCES perfiles_usuario(id),
  grupo_interes_id INT NOT NULL REFERENCES tipos_grupo_interes(id),
  tipo_caso_id INT NOT NULL REFERENCES tipos_caso(id),
  categoria_id INT REFERENCES categorias(id),
  estado_id INT NOT NULL REFERENCES estados(id),
  criticidad_id INT REFERENCES niveles_criticidad(id),
  area_id INT REFERENCES areas(id),
  asunto VARCHAR(220) NOT NULL,
  descripcion TEXT NOT NULL,
  lugar_comunidad VARCHAR(160),
  fecha_acontecimiento DATE NOT NULL,
  datos_especificos_grupo JSONB NOT NULL DEFAULT '{}'::jsonb,
  contacto_opcional_anonimo VARCHAR(180),
  etapa_actual INT NOT NULL DEFAULT 1 CHECK (etapa_actual IN (1, 2, 3)),
  fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  fecha_asignacion_criticidad TIMESTAMPTZ,
  fecha_limite_etapa1 TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '48 hours'),
  fecha_limite_etapa2 TIMESTAMPTZ,
  fecha_limite_resolucion TIMESTAMPTZ,
  es_queja_o_reclamo BOOLEAN NOT NULL DEFAULT TRUE,
  ficha_codigo VARCHAR(40) NOT NULL DEFAULT 'SSYMA-P03.11-F04',
  conformidad_reclamante VARCHAR(30) CHECK (conformidad_reclamante IN ('Pendiente', 'Conforme', 'Disconforme')),
  fecha_cierre TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 3. ATENCIÓN E INVESTIGACIÓN
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asignaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  area_id INT NOT NULL REFERENCES areas(id),
  responsable_nombre VARCHAR(140) NOT NULL,
  instrucciones TEXT,
  fecha_asignacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS investigaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  evaluacion_conjunta TEXT NOT NULL,
  hallazgos TEXT,
  es_procedente BOOLEAN DEFAULT TRUE,
  reunion_coordinada_fecha TIMESTAMPTZ,
  fecha_registro TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS planes_accion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  resumen TEXT NOT NULL,
  propuesta_solucion TEXT,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS actividades_plan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_accion_id UUID NOT NULL REFERENCES planes_accion(id) ON DELETE CASCADE,
  actividad VARCHAR(200) NOT NULL,
  descripcion TEXT,
  area_responsable VARCHAR(140) NOT NULL,
  responsable_asignado VARCHAR(140) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_limite DATE NOT NULL,
  estado_ejecucion VARCHAR(40) NOT NULL DEFAULT 'Pendiente'
    CHECK (estado_ejecucion IN ('Pendiente', 'En progreso', 'Completada', 'Observada')),
  observaciones TEXT
);

CREATE TABLE IF NOT EXISTS evidencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  actividad_plan_id UUID REFERENCES actividades_plan(id) ON DELETE SET NULL,
  tipo VARCHAR(40) NOT NULL CHECK (tipo IN ('documento', 'fotografia', 'acta', 'otro')),
  nombre_archivo VARCHAR(220) NOT NULL,
  ruta_storage TEXT NOT NULL,
  origen VARCHAR(30) NOT NULL DEFAULT 'usuario' CHECK (origen IN ('usuario', 'administrador')),
  fecha_carga TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. COMUNICACIONES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notificaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID REFERENCES expedientes(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  evento VARCHAR(80) NOT NULL,
  canal VARCHAR(30) NOT NULL DEFAULT 'plataforma' CHECK (canal IN ('plataforma', 'correo', 'sms', 'whatsapp')),
  mensaje TEXT NOT NULL,
  leida BOOLEAN NOT NULL DEFAULT FALSE,
  fecha_envio TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS respuestas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  etapa INT NOT NULL,
  asunto VARCHAR(200) NOT NULL,
  contenido TEXT NOT NULL,
  revision_legal_aplicada BOOLEAN NOT NULL DEFAULT FALSE,
  visible_reclamante BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_emision TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  codigo_formato VARCHAR(60),
  titulo VARCHAR(200) NOT NULL,
  ruta_storage TEXT NOT NULL,
  fecha_emision TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS constancias_recepcion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  codigo_constancia VARCHAR(60) UNIQUE NOT NULL,
  canal VARCHAR(40) NOT NULL,
  detalle TEXT,
  fecha_constancia TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. APELACIONES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS apelaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  fundamentos TEXT NOT NULL,
  estado VARCHAR(40) NOT NULL DEFAULT 'Registrada'
    CHECK (estado IN ('Registrada', 'En evaluación', 'Procedente', 'Improcedente', 'Resuelta')),
  fecha_solicitud TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS evaluaciones_apelacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  apelacion_id UUID NOT NULL REFERENCES apelaciones(id) ON DELETE CASCADE,
  comite_convocado BOOLEAN NOT NULL DEFAULT FALSE,
  areas_convocadas TEXT,
  procede_apelacion BOOLEAN,
  analisis TEXT NOT NULL,
  fecha_evaluacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS informes_apelacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  apelacion_id UUID NOT NULL REFERENCES apelaciones(id) ON DELETE CASCADE,
  decision VARCHAR(40) NOT NULL CHECK (decision IN ('Fundada', 'Infundada', 'Parcialmente fundada')),
  conclusion TEXT NOT NULL,
  fecha_informe TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. CONTROL, PLAZOS Y AUDITORÍA
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS historial_estados (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  estado_anterior_id INT REFERENCES estados(id),
  estado_nuevo_id INT NOT NULL REFERENCES estados(id),
  comentario TEXT,
  actor_tipo VARCHAR(30) NOT NULL DEFAULT 'ADMINISTRADOR',
  fecha_cambio TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plazos_atencion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expediente_id UUID NOT NULL REFERENCES expedientes(id) ON DELETE CASCADE,
  fecha_limite_anterior TIMESTAMPTZ NOT NULL,
  fecha_limite_nueva TIMESTAMPTZ NOT NULL,
  justificacion TEXT NOT NULL,
  notificado_reclamante BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_ampliacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auditoria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES usuarios(id),
  modulo VARCHAR(60) NOT NULL,
  accion VARCHAR(120) NOT NULL,
  entidad VARCHAR(60) NOT NULL,
  entidad_id TEXT,
  detalle JSONB DEFAULT '{}'::jsonb,
  fecha_accion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS configuraciones (
  clave VARCHAR(80) PRIMARY KEY,
  valor JSONB NOT NULL,
  descripcion TEXT,
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. FUNCIÓN DE CÓDIGO NO SECUENCIAL DE EXPEDIENTE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION generar_codigo_expediente()
RETURNS VARCHAR AS $$
DECLARE
  chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  res TEXT := 'CC-' || TO_CHAR(NOW(), 'YYYY') || '-';
  i INT;
BEGIN
  FOR i IN 1..6 LOOP
    res := res || SUBSTR(chars, FLOOR(RANDOM() * LENGTH(chars) + 1)::INT, 1);
  END LOOP;
  RETURN res;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 8. ROW LEVEL SECURITY (RLS) COMPLETO Y CONSULTA ANÓNIMA SEGURA
-- ----------------------------------------------------------------------------
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE perfiles_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE solicitudes_aprobacion_perfil ENABLE ROW LEVEL SECURITY;
ALTER TABLE expedientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE asignaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE investigaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE planes_accion ENABLE ROW LEVEL SECURITY;
ALTER TABLE actividades_plan ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE respuestas ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE constancias_recepcion ENABLE ROW LEVEL SECURITY;
ALTER TABLE apelaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluaciones_apelacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE informes_apelacion ENABLE ROW LEVEL SECURITY;
ALTER TABLE historial_estados ENABLE ROW LEVEL SECURITY;
ALTER TABLE plazos_atencion ENABLE ROW LEVEL SECURITY;
ALTER TABLE notificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;
ALTER TABLE configuraciones ENABLE ROW LEVEL SECURITY;

-- Nota: En Supabase, conectar auth.uid() con usuarios.auth_uid y rol_id = 1 para administrador.
CREATE OR REPLACE FUNCTION es_administrador()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM usuarios
    WHERE auth_uid = auth.uid() AND rol_id = 1 AND activo = TRUE
  );
$$ LANGUAGE sql SECURITY DEFINER;

CREATE POLICY "admin_o_propio_usuario" ON usuarios
  FOR ALL USING (es_administrador() OR auth_uid = auth.uid())
  WITH CHECK (es_administrador() OR auth_uid = auth.uid());

CREATE POLICY "usuario_sus_perfiles" ON perfiles_usuario
  FOR ALL USING (
    es_administrador() OR
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  )
  WITH CHECK (
    es_administrador() OR
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  );

CREATE POLICY "solicitudes_perfil_lectura" ON solicitudes_aprobacion_perfil
  FOR ALL USING (
    es_administrador() OR
    perfil_usuario_id IN (
      SELECT id FROM perfiles_usuario
      WHERE usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
    )
  );

CREATE POLICY "usuario_sus_expedientes" ON expedientes
  FOR SELECT USING (
    es_administrador() OR
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  );

CREATE POLICY "crear_expedientes" ON expedientes
  FOR INSERT WITH CHECK (
    modalidad = 'anonima' OR
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  );

CREATE POLICY "admin_actualiza_expedientes" ON expedientes
  FOR UPDATE USING (es_administrador())
  WITH CHECK (es_administrador());

CREATE POLICY "usuario_actualiza_conformidad_propia" ON expedientes
  FOR UPDATE USING (
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  )
  WITH CHECK (
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  );

-- Tablas internas solo administrador (o lectura del titular cuando corresponde)
CREATE POLICY "admin_asignaciones" ON asignaciones FOR ALL USING (es_administrador());
CREATE POLICY "admin_investigaciones" ON investigaciones FOR ALL USING (es_administrador());
CREATE POLICY "admin_planes_accion" ON planes_accion FOR ALL USING (es_administrador());
CREATE POLICY "admin_actividades_plan" ON actividades_plan FOR ALL USING (es_administrador());
CREATE POLICY "admin_documentos" ON documentos FOR ALL USING (es_administrador());
CREATE POLICY "admin_constancias" ON constancias_recepcion FOR ALL USING (es_administrador());
CREATE POLICY "admin_eval_apelacion" ON evaluaciones_apelacion FOR ALL USING (es_administrador());
CREATE POLICY "admin_informes_apelacion" ON informes_apelacion FOR ALL USING (es_administrador());
CREATE POLICY "admin_auditoria" ON auditoria FOR ALL USING (es_administrador());
CREATE POLICY "lectura_configuraciones" ON configuraciones FOR SELECT USING (TRUE);
CREATE POLICY "admin_configuraciones" ON configuraciones FOR ALL USING (es_administrador());

CREATE POLICY "evidencias_titular_o_admin" ON evidencias
  FOR ALL USING (
    es_administrador() OR
    expediente_id IN (SELECT id FROM expedientes WHERE usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid()))
  );

CREATE POLICY "respuestas_titular_o_admin" ON respuestas
  FOR ALL USING (
    es_administrador() OR
    (visible_reclamante = TRUE AND expediente_id IN (
      SELECT id FROM expedientes WHERE usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
    ))
  );

CREATE POLICY "apelaciones_titular_o_admin" ON apelaciones
  FOR ALL USING (
    es_administrador() OR
    expediente_id IN (SELECT id FROM expedientes WHERE usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid()))
  );

CREATE POLICY "historial_titular_o_admin" ON historial_estados
  FOR ALL USING (
    es_administrador() OR
    expediente_id IN (SELECT id FROM expedientes WHERE usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid()))
  );

CREATE POLICY "plazos_titular_o_admin" ON plazos_atencion
  FOR ALL USING (
    es_administrador() OR
    expediente_id IN (SELECT id FROM expedientes WHERE usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid()))
  );

CREATE POLICY "notificaciones_propias_o_admin" ON notificaciones
  FOR ALL USING (
    es_administrador() OR
    usuario_id IN (SELECT id FROM usuarios WHERE auth_uid = auth.uid())
  );

-- Consulta anónima segura (Sección 8.2: no expone datos personales ni internos)
CREATE OR REPLACE FUNCTION consultar_expediente_anonimo(
  p_codigo VARCHAR,
  p_credencial_hash TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_exp RECORD;
  v_respuestas JSONB;
BEGIN
  SELECT e.id, e.codigo_expediente, e.asunto, e.etapa_actual, e.fecha_registro,
         es.nombre AS estado_nombre, nc.codigo AS criticidad_codigo, tg.nombre AS grupo_nombre, tc.nombre AS tipo_caso
  INTO v_exp
  FROM expedientes e
  JOIN estados es ON es.id = e.estado_id
  JOIN tipos_grupo_interes tg ON tg.id = e.grupo_interes_id
  JOIN tipos_caso tc ON tc.id = e.tipo_caso_id
  LEFT JOIN niveles_criticidad nc ON nc.id = e.criticidad_id
  WHERE e.modalidad = 'anonima'
    AND UPPER(e.codigo_expediente) = UPPER(p_codigo)
    AND e.credencial_anonima_hash = p_credencial_hash;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT(
    'asunto', r.asunto,
    'contenido', r.contenido,
    'fecha_emision', r.fecha_emision
  ) ORDER BY r.fecha_emision), '[]'::jsonb)
  INTO v_respuestas
  FROM respuestas r
  WHERE r.expediente_id = v_exp.id AND r.visible_reclamante = TRUE;

  RETURN JSONB_BUILD_OBJECT(
    'codigo_expediente', v_exp.codigo_expediente,
    'asunto', v_exp.asunto,
    'etapa_actual', v_exp.etapa_actual,
    'estado', v_exp.estado_nombre,
    'criticidad', v_exp.criticidad_codigo,
    'grupo', v_exp.grupo_nombre,
    'tipo_caso', v_exp.tipo_caso,
    'fecha_registro', v_exp.fecha_registro,
    'respuestas', v_respuestas
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ----------------------------------------------------------------------------
-- 9. DATOS INICIALES (SEED)
-- ----------------------------------------------------------------------------
INSERT INTO roles (id, codigo, nombre, descripcion) VALUES
  (1, 'ADMINISTRADOR', 'Administrador', 'Única cuenta con permisos administrativos completos'),
  (2, 'USUARIO', 'Usuario', 'Cuenta de usuario externo o interno de grupo de interés')
ON CONFLICT (id) DO NOTHING;

INSERT INTO tipos_grupo_interes (id, codigo, nombre, descripcion, habilitado_hoy, orden) VALUES
  (1, 'COMUNIDAD', 'Comunidad y pobladores', 'Pobladores, caseríos y comunidades del área de influencia', TRUE, 1),
  (2, 'TRABAJADORES', 'Trabajadores', 'Personal directo en planilla de Mina Cerro Corona', TRUE, 2),
  (3, 'CONTRATISTAS', 'Contratistas', 'Empresas contratistas y personal destacado en operación', TRUE, 3),
  (4, 'PROVEEDORES', 'Proveedores', 'Proveedores de bienes y servicios', FALSE, 4),
  (5, 'AUTORIDADES', 'Organizaciones y autoridades', 'Autoridades locales, mesas de diálogo y organizaciones', FALSE, 5),
  (6, 'OTROS', 'Otros grupos de interés', 'Otros actores externos vinculados', FALSE, 6)
ON CONFLICT (id) DO NOTHING;

INSERT INTO tipos_caso (id, codigo, nombre) VALUES
  (1, 'SOLICITUD', 'Solicitud'),
  (2, 'QUEJA', 'Queja'),
  (3, 'CONSULTA', 'Consulta'),
  (4, 'REPORTE', 'Reporte'),
  (5, 'SUGERENCIAS', 'Sugerencias'),
  (6, 'RECLAMO', 'Reclamo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO niveles_criticidad (id, codigo, nombre, plazo_dias) VALUES
  (1, 'N1', 'Crítico', 15),
  (2, 'N2', 'Moderado', 30),
  (3, 'N3', 'Normal', 45)
ON CONFLICT (id) DO NOTHING;

INSERT INTO estados (id, codigo, nombre, etapa, orden) VALUES
  (1, 'RECIBIDO', 'Recibido', 1, 1),
  (2, 'EN_REVISION', 'En revisión', 1, 2),
  (3, 'REGISTRADO', 'Registrado', 1, 3),
  (4, 'EN_INVESTIGACION', 'En investigación', 2, 4),
  (5, 'EN_PLAN_ACCION', 'En elaboración del plan de acción', 2, 5),
  (6, 'EN_EJECUCION', 'En ejecución', 3, 6),
  (7, 'EN_ESPERA_INFO', 'En espera de información', 3, 7),
  (8, 'EN_PREPARACION_RESPUESTA', 'En preparación de respuesta', 3, 8),
  (9, 'RESPUESTA_ENVIADA', 'Respuesta enviada', 3, 9),
  (10, 'PENDIENTE_CONFORMIDAD', 'Pendiente de conformidad', 3, 10),
  (11, 'EN_APELACION', 'En apelación', 3, 11),
  (12, 'CERRADO', 'Cerrado', 3, 12),
  (13, 'ARCHIVADO', 'Archivado', 3, 13)
ON CONFLICT (id) DO NOTHING;

INSERT INTO areas (id, codigo, nombre, responsable_defecto) VALUES
  (1, 'GGDS', 'Gerencia de Gestión y Desarrollo Social', 'Jefatura de Relaciones Comunitarias'),
  (2, 'MEDIO_AMBIENTE', 'Medio Ambiente y Monitoreo Hídrico', 'Superintendencia Ambiental'),
  (3, 'SSYMA', 'Seguridad y Salud Ocupacional (SSYMA)', 'Gerencia de Seguridad'),
  (4, 'RRHH', 'Gestión Humana / Relaciones Laborales', 'Jefatura de Gestión Humana'),
  (5, 'CONTRATOS', 'Administración de Contratos y Logística', 'Superintendencia de Contratos'),
  (6, 'OPERACIONES', 'Operaciones Mina y Transporte', 'Superintendencia de Operaciones'),
  (7, 'LEGAL', 'Asuntos Legales y Cumplimiento', 'Gerencia Legal')
ON CONFLICT (id) DO NOTHING;

INSERT INTO configuraciones (clave, valor, descripcion) VALUES
  ('tipo_calculo_plazo', '"calendario"'::jsonb, 'Define si los plazos de 48h, 15, 30 y 45 días se calculan en días calendario o hábiles'),
  ('plazo_etapa_1_horas', '48'::jsonb, 'Plazo máximo Etapa 1: Atención y registro'),
  ('plazo_etapa_2_horas', '48'::jsonb, 'Plazo máximo Etapa 2: Investigación y plan de acción'),
  ('canal_notificacion_activo', '["plataforma", "correo"]'::jsonb, 'Canales autorizados para notificaciones')
ON CONFLICT (clave) DO NOTHING;
