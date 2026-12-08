-- ============================================================================
-- COMUNIDAD CONECTADA - MINA CERRO CORONA
-- Script 003: Verificación de datos semilla + sincronización del Administrador
-- Ejecutar en Supabase SQL Editor
-- ============================================================================

-- 1. Asegurar catálogos semilla (idempotente)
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

-- 2. Sincronizar cualquier usuario ya creado en auth.users hacia public.usuarios
INSERT INTO public.usuarios (auth_uid, rol_id, nombres, apellidos, correo, verificado_contacto, activo)
SELECT
  au.id,
  CASE
    WHEN LOWER(au.email) = 'admin@cerrocorona.pe'
     AND NOT EXISTS (SELECT 1 FROM public.usuarios WHERE rol_id = 1)
    THEN 1
    ELSE 2
  END,
  COALESCE(au.raw_user_meta_data->>'nombres', CASE WHEN LOWER(au.email) = 'admin@cerrocorona.pe' THEN 'Gestión Social' ELSE 'Usuario' END),
  COALESCE(au.raw_user_meta_data->>'apellidos', CASE WHEN LOWER(au.email) = 'admin@cerrocorona.pe' THEN 'Cerro Corona' ELSE 'Registrado' END),
  LOWER(au.email),
  TRUE,
  TRUE
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.usuarios u WHERE u.auth_uid = au.id)
ON CONFLICT DO NOTHING;
