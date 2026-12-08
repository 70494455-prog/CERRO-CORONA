-- ============================================================================
-- COMUNIDAD CONECTADA - MINA CERRO CORONA
-- Script 004: Políticas RLS de lectura para catálogos + verificación de seed
-- Ejecutar en Supabase SQL Editor
-- ============================================================================

-- 1. Habilitar lectura pública de catálogos (por si RLS fue activado en estas tablas)
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tipos_grupo_interes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tipos_caso ENABLE ROW LEVEL SECURITY;
ALTER TABLE categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE estados ENABLE ROW LEVEL SECURITY;
ALTER TABLE niveles_criticidad ENABLE ROW LEVEL SECURITY;
ALTER TABLE areas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "lectura_publica_roles" ON roles;
CREATE POLICY "lectura_publica_roles" ON roles FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "lectura_publica_grupos" ON tipos_grupo_interes;
CREATE POLICY "lectura_publica_grupos" ON tipos_grupo_interes FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "lectura_publica_tipos_caso" ON tipos_caso;
CREATE POLICY "lectura_publica_tipos_caso" ON tipos_caso FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "lectura_publica_categorias" ON categorias;
CREATE POLICY "lectura_publica_categorias" ON categorias FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "lectura_publica_estados" ON estados;
CREATE POLICY "lectura_publica_estados" ON estados FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "lectura_publica_criticidad" ON niveles_criticidad;
CREATE POLICY "lectura_publica_criticidad" ON niveles_criticidad FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "lectura_publica_areas" ON areas;
CREATE POLICY "lectura_publica_areas" ON areas FOR SELECT USING (TRUE);

-- Políticas de administración para catálogos
DROP POLICY IF EXISTS "admin_gestiona_areas" ON areas;
CREATE POLICY "admin_gestiona_areas" ON areas FOR ALL USING (es_administrador()) WITH CHECK (es_administrador());

-- 2. Asegurar datos semilla en catálogos (idempotente)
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
