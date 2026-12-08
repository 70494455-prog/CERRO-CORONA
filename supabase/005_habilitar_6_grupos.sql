-- ============================================================================
-- COMUNIDAD CONECTADA - MINA CERRO CORONA
-- Script 005: Habilitar los 6 grupos de interés completos
-- Ejecutar en Supabase SQL Editor
-- ============================================================================

UPDATE tipos_grupo_interes
SET habilitado_hoy = TRUE
WHERE codigo IN ('COMUNIDAD', 'TRABAJADORES', 'CONTRATISTAS', 'PROVEEDORES', 'AUTORIDADES', 'OTROS');
