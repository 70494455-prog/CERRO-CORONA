# Comunidad Conectada – Mina Cerro Corona

Sistema web multiplataforma (PWA) para la gestión integral de solicitudes, quejas, consultas, reportes, sugerencias y reclamos de Mina Cerro Corona.

## Alcance implementado

- **Panel Administrativo completo** (`src/components/admin/AdminPanel.tsx` y `src/components/admin/AdminExpedienteDetail.tsx`):
  - Dashboard con KPIs, cumplimiento de plazos, tiempo promedio y desglose por grupo, criticidad y tipo.
  - Gestión de Expedientes en 3 etapas (`48h` Etapa 1, `48h` Etapa 2 con asignación N1/N2/N3 de `15/30/45 días`, Etapa 3 con Plan de Acción, Ampliación de Plazos, Evidencias, Respuestas oficiales y Cierre).
  - Bandeja de aprobación de perfiles de grupos de interés (`Pendiente de aprobación`, `Aprobado`, `Rechazado`, `Suspendido`).
  - Directorio de usuarios, gestión de apelaciones, matriz de seguimiento `SSYMA-P03.11-F04` exportable a CSV, configuración de plazos (días calendario vs. hábiles) y auditoría.
- **3 Grupos de Interés operativos con formularios diferenciados** (`src/components/user/CasoFormPorGrupo.tsx`):
  1. **Comunidad y pobladores**
  2. **Trabajadores**
  3. **Contratistas**
- **Portal de Usuario y Modalidad Anónima** (`src/components/auth/AuthPortal.tsx`, `src/components/user/UserPortal.tsx`, `src/components/user/ConsultaAnonimaView.tsx`):
  - Registro e inicio de sesión por correo o celular, garantía de cuenta única de Administrador, solicitud de múltiples perfiles y seguimiento con flujograma resumido, conformidad y apelación.
  - Presentación anónima con código único no secuencial y credencial privada de consulta segura.
- **Base de datos PostgreSQL / Supabase** (`supabase/001_schema_and_seed.sql`):
  - Esquema completo de la Sección 15, índice único para administrador, políticas RLS y catálogos semilla.

## Cómo ejecutar localmente

```bash
npm install
npm run dev
```

## Cómo conectar con Supabase

1. Crea un proyecto en Supabase.
2. En el **SQL Editor** de Supabase, ejecuta `supabase/001_schema_and_seed.sql`.
3. Copia `.env.example` a `.env` y completa:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
