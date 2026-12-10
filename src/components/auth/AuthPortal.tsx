import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  HardHat,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { GRUPOS_INTERES, getGrupoMeta } from '../../data/catalogs';
import { useLanguage } from '../../i18n/LanguageContext';
import { ADMIN_EMAIL, useAppStore } from '../../store/useAppStore';
import type { GrupoInteresCodigo } from '../../types/domain';

interface Props {
  onOpenAnonimoForm: () => void;
  onOpenAnonimoConsulta: () => void;
}

export const AuthPortal: React.FC<Props> = ({ onOpenAnonimoForm, onOpenAnonimoConsulta }) => {
  const { login, loginDemoUser, registerUsuario, supabaseOnline } = useAppStore();
  const { lang, t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');

  // Login
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Register
  const [metodoReg, setMetodoReg] = useState<'correo' | 'celular'>('correo');
  const [nombres, setNombres] = useState('');
  const [apellidos, setApellidos] = useState('');
  const [correo, setCorreo] = useState('');
  const [celular, setCelular] = useState('');
  const [regPass, setRegPass] = useState('');
  const [grupoInicial, setGrupoInicial] = useState<GrupoInteresCodigo | ''>('COMUNIDAD');
  const [datosAcred, setDatosAcred] = useState<Record<string, string>>({});
  const [codigoVerificacion, setCodigoVerificacion] = useState('482910');

  // Recover
  const [recoverTarget, setRecoverTarget] = useState('');
  const [recoverSent, setRecoverSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      const res = await login(identificador, password);
      if (!res.ok) {
        if (res.info) setInfoMsg(res.info);
        else setError(res.error ?? 'Error al iniciar sesión.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (!nombres.trim() || !apellidos.trim() || !regPass.trim()) {
      setError('Complete nombres, apellidos y contraseña.');
      return;
    }
    if (regPass.trim().length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (codigoVerificacion.trim().length < 4) {
      setError('Ingrese el código de verificación enviado a su correo o celular.');
      return;
    }
    setLoading(true);
    try {
      const res = await registerUsuario({
        nombres,
        apellidos,
        correo: metodoReg === 'correo' ? correo : undefined,
        celular: metodoReg === 'celular' ? celular : undefined,
        password: regPass,
        grupoInicial: grupoInicial || undefined,
        datosAcreditacion: grupoInicial ? datosAcred : undefined,
      });
      if (!res.ok) {
        setError(res.error ?? 'No se pudo registrar la cuenta.');
      } else if (res.info) {
        setInfoMsg(res.info);
        setMode('login');
      }
    } finally {
      setLoading(false);
    }
  };

  const grupoMeta = grupoInicial ? getGrupoMeta(grupoInicial) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-slate-900 p-7 text-white shadow-lg lg:col-span-7 sm:p-9">
          <img
            src="/images/01_Fotografias/01_Originales_de_la_app/28_Portada_fondo.jpg"
            alt="Entorno Mina Cerro Corona"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-slate-950/90 via-slate-900/80 to-slate-900/70" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-sm">
              {t('hero_badge')}
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t('app_title')}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200">
              {t('hero_desc')}
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                {
                  codigo: 'COMUNIDAD',
                  icon: <Users className="h-4 w-4 text-amber-400" />,
                  title: lang === 'qu' ? t('group_COMUNIDAD') : 'Comunidad y pobladores',
                  sub: 'Afectación socioambiental y diálogo',
                  img: '/images/01_Fotografias/01_Originales_de_la_app/38_Experiencia_humana_comunidad.jpg',
                },
                {
                  codigo: 'TRABAJADORES',
                  icon: <HardHat className="h-4 w-4 text-amber-400" />,
                  title: lang === 'qu' ? t('group_TRABAJADORES') : 'Trabajadores',
                  sub: 'SOMMA, clima y condiciones laborales',
                  img: '/images/01_Fotografias/01_Originales_de_la_app/40_Experiencia_humana_trabajadores.jpg',
                },
                {
                  codigo: 'CONTRATISTAS',
                  icon: <Briefcase className="h-4 w-4 text-amber-400" />,
                  title: lang === 'qu' ? t('group_CONTRATISTAS') : 'Contratistas',
                  sub: 'Contratos, pases y operación',
                  img: '/images/01_Fotografias/01_Originales_de_la_app/42_Experiencia_humana_contratistas.jpg',
                },
                {
                  codigo: 'PROVEEDORES',
                  icon: <Building2 className="h-4 w-4 text-amber-400" />,
                  title: lang === 'qu' ? t('group_PROVEEDORES') : 'Proveedores',
                  sub: 'Órdenes, entregas y pagos',
                  img: '/images/01_Fotografias/01_Originales_de_la_app/41_Experiencia_humana_proveedores.jpg',
                },
                {
                  codigo: 'AUTORIDADES',
                  icon: <Landmark className="h-4 w-4 text-amber-400" />,
                  title: lang === 'qu' ? t('group_AUTORIDADES') : 'Organizaciones y autoridades',
                  sub: 'Mesas, convenios y territorio',
                  img: '/images/01_Fotografias/01_Originales_de_la_app/39_Experiencia_humana_organizaciones.jpg',
                },
                {
                  codigo: 'OTROS',
                  icon: <Sparkles className="h-4 w-4 text-amber-400" />,
                  title: lang === 'qu' ? t('group_OTROS') : 'Otros grupos de interés',
                  sub: 'Consultas y reportes externos',
                  img: '/images/01_Fotografias/01_Originales_de_la_app/36_Experiencia_humana_otro_perfil.jpg',
                },
              ].map((g) => (
                <div key={g.codigo} className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950/50 backdrop-blur-sm">
                  <img src={g.img} alt={g.title} className="h-16 w-full object-cover opacity-90" />
                  <div className="p-2.5">
                    <div className="flex items-center gap-1.5">
                      {g.icon}
                      <p className="text-[11px] font-bold text-white leading-tight">{g.title}</p>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-300">{g.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-col gap-4 rounded-2xl border border-amber-400/30 bg-slate-950/70 p-4 backdrop-blur-sm sm:flex-row sm:items-center">
            <img
              src="/images/03_Personajes_Conecta/04_Conecta_1.webp"
              alt="Asistente Conecta"
              className="h-16 w-16 shrink-0 rounded-xl bg-white/10 object-contain p-1"
            />
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {t('anon_title')}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                {t('anon_desc')}
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onOpenAnonimoForm}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  <Lock className="h-4 w-4" />
                  {t('anon_btn_new')}
                </button>
                <button
                  type="button"
                  onClick={onOpenAnonimoConsulta}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                >
                  <Search className="h-4 w-4" />
                  {t('anon_btn_check')}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5 sm:p-7">
          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Crear Cuenta
            </button>
          </div>

          {infoMsg && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {infoMsg}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Correo electrónico o número de celular
                </label>
                <input
                  type="text"
                  value={identificador}
                  onChange={(e) => setIdentificador(e.target.value)}
                  placeholder="ejemplo@correo.com o 976xxxxxx"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Contraseña</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-slate-900 focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {loading ? 'Verificando...' : 'Ingresar a la Plataforma'}
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIdentificador(ADMIN_EMAIL);
                    setPassword('');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-amber-700"
                >
                  <ShieldCheck className="h-4 w-4 text-amber-600" />
                  Soy Administrador (ingresar clave)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('recover');
                    setRecoverSent(false);
                  }}
                  className="text-xs font-medium text-amber-700 hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="mt-5 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMetodoReg('correo')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold ${
                    metodoReg === 'correo' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" /> Por Correo
                </button>
                <button
                  type="button"
                  onClick={() => setMetodoReg('celular')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold ${
                    metodoReg === 'celular' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" /> Por Celular
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                  placeholder="Nombres"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={apellidos}
                  onChange={(e) => setApellidos(e.target.value)}
                  placeholder="Apellidos"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              {metodoReg === 'correo' ? (
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="Correo electrónico"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              ) : (
                <input
                  type="tel"
                  value={celular}
                  onChange={(e) => setCelular(e.target.value)}
                  placeholder="Número de celular (9 dígitos)"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              )}

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="password"
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                  placeholder="Contraseña (mín. 6)"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={codigoVerificacion}
                  onChange={(e) => setCodigoVerificacion(e.target.value)}
                  placeholder="Código verificación"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600">
                  Solicitar perfil inicial de Grupo de Interés (opcional)
                </label>
                <select
                  value={grupoInicial}
                  onChange={(e) => {
                    setGrupoInicial(e.target.value as GrupoInteresCodigo | '');
                    setDatosAcred({});
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  <option value="">Solo crear cuenta (solicitar perfil luego)</option>
                  {GRUPOS_INTERES.filter((g) => g.habilitadoHoy).map((g) => (
                    <option key={g.codigo} value={g.codigo}>
                      {g.nombre}
                    </option>
                  ))}
                </select>
              </div>

              {grupoMeta &&
                grupoMeta.camposAcreditacion.map((c) => (
                  <div key={c.key}>
                    {c.type === 'select' ? (
                      <select
                        value={datosAcred[c.key] ?? ''}
                        onChange={(e) => setDatosAcred((p) => ({ ...p, [c.key]: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="">{c.label}</option>
                        {c.options?.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={datosAcred[c.key] ?? ''}
                        onChange={(e) => setDatosAcred((p) => ({ ...p, [c.key]: e.target.value }))}
                        placeholder={c.label}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                      />
                    )}
                  </div>
                ))}

              {error && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {loading
                  ? 'Guardando en base de datos...'
                  : supabaseOnline
                    ? 'Registrar Cuenta en Supabase'
                    : 'Registrar y Verificar Cuenta'}
              </button>
            </form>
          )}

          {mode === 'recover' && (
            <div className="mt-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <KeyRound className="h-4 w-4 text-amber-600" />
                Recuperación de contraseña
              </div>
              <input
                type="text"
                value={recoverTarget}
                onChange={(e) => setRecoverTarget(e.target.value)}
                placeholder="Ingrese su correo o celular registrado"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
              {recoverSent && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Se envió el enlace/código de recuperación al medio registrado.
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (recoverTarget.trim()) setRecoverSent(true);
                  }}
                  className="flex-1 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
                >
                  Enviar instrucciones
                </button>
              </div>
            </div>
          )}

          {/* Vista previa rápida solo para usuarios demo (Admin requiere contraseña obligatoria) */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Vista previa local de usuarios (sin BD)
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => loginDemoUser('usr-com-1')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Users className="h-3.5 w-3.5 text-sky-600" />
                Comunidad
              </button>
              <button
                type="button"
                onClick={() => loginDemoUser('usr-trab-1')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <HardHat className="h-3.5 w-3.5 text-emerald-600" />
                Trabajadores
              </button>
              <button
                type="button"
                onClick={() => loginDemoUser('usr-cont-1')}
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Briefcase className="h-3.5 w-3.5 text-violet-600" />
                Contratistas
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
