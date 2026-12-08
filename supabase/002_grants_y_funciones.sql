-- ============================================================================
-- COMUNIDAD CONECTADA - MINA CERRO CORONA
-- Script 002: Permisos RLS (anon/authenticated), Funciones RPC y Storage
-- Ejecutar en Supabase SQL Editor después de 001_schema_and_seed.sql
-- ============================================================================

-- 1. Permisos de esquema y tablas (la seguridad real la sigue controlando RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT INSERT ON expedientes, evidencias, historial_estados, notificaciones TO anon;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 2. Función para registrar usuario en tabla `usuarios` tras Auth.signUp
-- Garantiza Regla 1: solo puede existir un administrador (rol_id = 1).
DROP FUNCTION IF EXISTS registrar_usuario_app(UUID, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, JSONB);

CREATE OR REPLACE FUNCTION registrar_usuario_app(
  p_auth_uid UUID,
  p_nombres VARCHAR,
  p_apellidos VARCHAR,
  p_correo VARCHAR DEFAULT NULL,
  p_celular VARCHAR DEFAULT NULL,
  p_grupo_codigo VARCHAR DEFAULT NULL,
  p_datos_acreditacion JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_usuario_id UUID;
  v_rol_id INT := 2;
  v_admin_existe BOOLEAN;
  v_grupo_id INT;
BEGIN
  SELECT EXISTS (SELECT 1 FROM usuarios WHERE rol_id = 1) INTO v_admin_existe;

  -- Si no existe administrador aún y el correo es el oficial administrativo, asigna rol 1
  IF NOT v_admin_existe AND LOWER(COALESCE(p_correo, '')) = 'admin@cerrocorona.pe' THEN
    v_rol_id := 1;
  END IF;

  INSERT INTO usuarios (auth_uid, rol_id, nombres, apellidos, correo, celular, verificado_contacto, activo)
  VALUES (
    p_auth_uid,
    v_rol_id,
    p_nombres,
    p_apellidos,
    NULLIF(LOWER(TRIM(COALESCE(p_correo, ''))), ''),
    NULLIF(TRIM(COALESCE(p_celular, '')), ''),
    TRUE,
    TRUE
  )
  ON CONFLICT (auth_uid) DO UPDATE
    SET nombres = EXCLUDED.nombres,
        apellidos = EXCLUDED.apellidos
  RETURNING id INTO v_usuario_id;

  IF p_grupo_codigo IS NOT NULL AND p_grupo_codigo <> '' THEN
    SELECT id INTO v_grupo_id FROM tipos_grupo_interes WHERE codigo = p_grupo_codigo;
    IF v_grupo_id IS NOT NULL THEN
      INSERT INTO perfiles_usuario (usuario_id, tipo_grupo_id, estado, datos_acreditacion)
      VALUES (v_usuario_id, v_grupo_id, 'Pendiente de aprobación', COALESCE(p_datos_acreditacion, '{}'::jsonb))
      ON CONFLICT (usuario_id, tipo_grupo_id) DO NOTHING;
    END IF;
  END IF;

  RETURN jsonb_build_object('usuario_id', v_usuario_id, 'rol_id', v_rol_id);
END;
$$;

-- 3. Función RPC para crear expediente anónimo de forma segura con RLS activo
DROP FUNCTION IF EXISTS crear_expediente_anonimo(VARCHAR, VARCHAR, VARCHAR, TEXT, VARCHAR, VARCHAR, DATE, JSONB, VARCHAR, VARCHAR);

CREATE OR REPLACE FUNCTION crear_expediente_anonimo(
  p_grupo_codigo VARCHAR,
  p_tipo_caso_codigo VARCHAR,
  p_asunto VARCHAR,
  p_descripcion TEXT,
  p_lugar_comunidad VARCHAR,
  p_area_nombre VARCHAR,
  p_fecha_acontecimiento DATE,
  p_datos_especificos JSONB DEFAULT '{}'::jsonb,
  p_contacto_opcional VARCHAR DEFAULT NULL,
  p_credencial_plana VARCHAR DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_codigo VARCHAR;
  v_credencial VARCHAR;
  v_grupo_id INT;
  v_tipo_id INT;
  v_estado_id INT;
  v_area_id INT;
  v_exp_id UUID;
BEGIN
  SELECT id INTO v_grupo_id FROM tipos_grupo_interes WHERE codigo = p_grupo_codigo;
  SELECT id INTO v_tipo_id FROM tipos_caso WHERE codigo = p_tipo_caso_codigo;
  SELECT id INTO v_estado_id FROM estados WHERE codigo = 'RECIBIDO';
  SELECT id INTO v_area_id FROM areas WHERE nombre = p_area_nombre LIMIT 1;

  IF v_area_id IS NULL THEN
    SELECT id INTO v_area_id FROM areas WHERE codigo = 'GGDS' LIMIT 1;
  END IF;

  v_codigo := generar_codigo_expediente();
  v_credencial := COALESCE(NULLIF(TRIM(p_credencial_plana), ''), 'KEY-' || SUBSTR(UPPER(MD5(RANDOM()::TEXT)), 1, 7));

  INSERT INTO expedientes (
    codigo_expediente,
    credencial_anonima_hash,
    modalidad,
    grupo_interes_id,
    tipo_caso_id,
    estado_id,
    area_id,
    asunto,
    descripcion,
    lugar_comunidad,
    fecha_acontecimiento,
    datos_especificos_grupo,
    contacto_opcional_anonimo,
    etapa_actual,
    conformidad_reclamante
  )
  VALUES (
    v_codigo,
    ENCODE(DIGEST(UPPER(v_credencial), 'sha256'), 'hex'),
    'anonima',
    v_grupo_id,
    v_tipo_id,
    v_estado_id,
    v_area_id,
    p_asunto,
    p_descripcion,
    p_lugar_comunidad,
    p_fecha_acontecimiento,
    COALESCE(p_datos_especificos, '{}'::jsonb),
    p_contacto_opcional,
    1,
    'Pendiente'
  )
  RETURNING id INTO v_exp_id;

  INSERT INTO historial_estados (expediente_id, estado_nuevo_id, comentario, actor_tipo)
  VALUES (v_exp_id, v_estado_id, 'Caso presentado bajo modalidad anónima segura.', 'ANONIMO');

  RETURN jsonb_build_object(
    'id', v_exp_id,
    'codigo_expediente', v_codigo,
    'credencial_privada', v_credencial
  );
END;
$$;

-- 4. Actualizar consulta anónima (DROP previo para evitar error 42P13 por cambio de nombre de parámetro)
DROP FUNCTION IF EXISTS consultar_expediente_anonimo(character varying, text);

CREATE OR REPLACE FUNCTION consultar_expediente_anonimo(
  p_codigo VARCHAR,
  p_credencial_plana TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_exp RECORD;
  v_respuestas JSONB;
  v_hash TEXT := ENCODE(DIGEST(UPPER(TRIM(p_credencial_plana)), 'sha256'), 'hex');
BEGIN
  SELECT e.id, e.codigo_expediente, e.asunto, e.etapa_actual, e.fecha_registro,
         e.conformidad_reclamante,
         es.codigo AS estado_codigo, es.nombre AS estado_nombre,
         nc.codigo AS criticidad_codigo, tg.codigo AS grupo_codigo, tg.nombre AS grupo_nombre,
         tc.codigo AS tipo_caso
  INTO v_exp
  FROM expedientes e
  JOIN estados es ON es.id = e.estado_id
  JOIN tipos_grupo_interes tg ON tg.id = e.grupo_interes_id
  JOIN tipos_caso tc ON tc.id = e.tipo_caso_id
  LEFT JOIN niveles_criticidad nc ON nc.id = e.criticidad_id
  WHERE e.modalidad = 'anonima'
    AND UPPER(e.codigo_expediente) = UPPER(TRIM(p_codigo))
    AND (e.credencial_anonima_hash = v_hash OR e.credencial_anonima_hash = UPPER(TRIM(p_credencial_plana)));

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(JSONB_AGG(JSONB_BUILD_OBJECT(
    'id', r.id,
    'etapa', r.etapa,
    'asunto', r.asunto,
    'contenido', r.contenido,
    'fecha_emision', r.fecha_emision
  ) ORDER BY r.fecha_emision), '[]'::jsonb)
  INTO v_respuestas
  FROM respuestas r
  WHERE r.expediente_id = v_exp.id AND r.visible_reclamante = TRUE;

  RETURN JSONB_BUILD_OBJECT(
    'id', v_exp.id,
    'codigo_expediente', v_exp.codigo_expediente,
    'asunto', v_exp.asunto,
    'etapa_actual', v_exp.etapa_actual,
    'estado_codigo', v_exp.estado_codigo,
    'estado', v_exp.estado_nombre,
    'criticidad', v_exp.criticidad_codigo,
    'grupo_codigo', v_exp.grupo_codigo,
    'grupo', v_exp.grupo_nombre,
    'tipo_caso', v_exp.tipo_caso,
    'conformidad_reclamante', v_exp.conformidad_reclamante,
    'fecha_registro', v_exp.fecha_registro,
    'respuestas', v_respuestas
  );
END;
$$;

-- Permisos de ejecución para RPCs
GRANT EXECUTE ON FUNCTION registrar_usuario_app(UUID, VARCHAR, VARCHAR, VARCHAR, VARCHAR, VARCHAR, JSONB) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION crear_expediente_anonimo(VARCHAR, VARCHAR, VARCHAR, TEXT, VARCHAR, VARCHAR, DATE, JSONB, VARCHAR, VARCHAR) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION consultar_expediente_anonimo(VARCHAR, TEXT) TO anon, authenticated;

-- 5. Bucket de Storage para evidencias y documentos
INSERT INTO storage.buckets (id, name, public)
VALUES ('evidencias', 'evidencias', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "usuarios_suben_evidencias" ON storage.objects;
CREATE POLICY "usuarios_suben_evidencias" ON storage.objects
  FOR INSERT TO authenticated, anon
  WITH CHECK (bucket_id = 'evidencias');

DROP POLICY IF EXISTS "usuarios_leen_evidencias_propias_o_admin" ON storage.objects;
CREATE POLICY "usuarios_leen_evidencias_propias_o_admin" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'evidencias');
