-- ============================================================================
-- COMUNIDAD CONECTADA - MINA CERRO CORONA
-- Script 006: Registro seguro de evidencias (identificadas y anónimas) + Storage
-- Ejecutar en Supabase SQL Editor
-- ============================================================================

DROP FUNCTION IF EXISTS registrar_evidencia_anonima(UUID, VARCHAR, TEXT, VARCHAR, VARCHAR, TEXT);

CREATE OR REPLACE FUNCTION registrar_evidencia_anonima(
  p_expediente_id UUID,
  p_codigo VARCHAR,
  p_credencial_plana TEXT,
  p_tipo VARCHAR,
  p_nombre_archivo VARCHAR,
  p_ruta_storage TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_hash TEXT := ENCODE(DIGEST(UPPER(TRIM(p_credencial_plana)), 'sha256'), 'hex');
  v_valido BOOLEAN;
  v_ev_id UUID;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM expedientes
    WHERE id = p_expediente_id
      AND modalidad = 'anonima'
      AND UPPER(codigo_expediente) = UPPER(TRIM(p_codigo))
      AND credencial_anonima_hash = v_hash
  ) INTO v_valido;

  IF NOT v_valido THEN
    RAISE EXCEPTION 'Expediente anónimo no válido para adjuntar evidencia';
  END IF;

  INSERT INTO evidencias (expediente_id, tipo, nombre_archivo, ruta_storage, origen)
  VALUES (p_expediente_id, p_tipo, p_nombre_archivo, p_ruta_storage, 'usuario')
  RETURNING id INTO v_ev_id;

  RETURN v_ev_id;
END;
$$;

GRANT EXECUTE ON FUNCTION registrar_evidencia_anonima(UUID, VARCHAR, TEXT, VARCHAR, VARCHAR, TEXT) TO anon, authenticated;

-- Asegurar políticas de Storage en bucket 'evidencias'
DROP POLICY IF EXISTS "usuarios_suben_evidencias" ON storage.objects;
CREATE POLICY "usuarios_suben_evidencias" ON storage.objects
  FOR INSERT TO authenticated, anon
  WITH CHECK (bucket_id = 'evidencias');

DROP POLICY IF EXISTS "usuarios_leen_evidencias_propias_o_admin" ON storage.objects;
CREATE POLICY "usuarios_leen_evidencias_propias_o_admin" ON storage.objects
  FOR SELECT TO authenticated, anon
  USING (bucket_id = 'evidencias');
