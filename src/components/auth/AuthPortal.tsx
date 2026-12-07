import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { GRUPOS_INTERES, getGrupoMeta } from '../../data/catalogs';
import { useAppStore } from '../../store/useAppStore';
import type { GrupoInteresCodigo } from '../../types/domain';

interface Props {
  onOpenAnonimoForm: () => void;
  onOpenAnonimoConsulta: () => void;
}

export const AuthPortal: React.FC<Props> = ({ onOpenAnonimoForm, onOpenAnonimoConsulta }) => {
  const { login, loginByUserId, registerUsuario } = useAppStore();
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');

  // Login
  const [identificador, setIdentificador] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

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

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(identificador, password);
    if (!res.ok) setError(res.error ?? 'Error al iniciar sesión.');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!nombres.trim() || !apellidos.trim() || !regPass.trim()) {
      setError('Complete nombres, apellidos y contraseña.');
      return;
    }
    if (codigoVerificacion.trim().length < 4) {
      setError('Ingrese el código de verificación enviado a su correo o celular.');
      return;
    }
    const res = registerUsuario({
      nombres,
      apellidos,
      correo: metodoReg === 'correo' ? correo : undefined,
      celular: metodoReg === 'celular' ? celular : undefined,
      password: regPass,
      grupoInicial: grupoInicial || undefined,
      datosAcreditacion: grupoInicial ? datosAcred : undefined,
    });
    if (!res.ok) setError(res.error ?? 'No se pudo registrar la cuenta.');
  };

  const grupoMeta = grupoInicial ? getGrupoMeta(grupoInicial) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Hero + Acceso Anónimo */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl bg-slate-900 p-7 text-white shadow-lg lg:col-span-7 sm:p-9">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300">
              Mina Cerro Corona · Plataforma Multiplataforma (PWA)
            </span>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
              Comunidad Conectada
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
              Canal oficial y transparente para presentar, gestionar y dar seguimiento a solicitudes, quejas,
              consultas, reportes, sugerencias y reclamos con control de plazos y flujograma en tiempo real.
            </p>

            {/* 3 Grupos habilitados hoy */}
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { icon: <Users className="h-4 w-4 text-amber-400" />, title: 'Comunidad y pobladores', sub: 'Afectación socioambiental y diálogo' },
                { icon: <HardHat className="h-4 w-4 text-amber-400" />, title: 'Trabajadores', sub: 'SSYMA, clima y condiciones laborales' },
                { icon: <Briefcase className="h-4 w-4 text-amber-400" />, title: 'Contratistas', sub: 'Contratos, pases y operación' },
              ].map((g) => (
                <div key={g.title} className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
                  {g.icon}
                  <p className="mt-2 text-xs font-bold text-white">{g.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{g.sub}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Botones de modalidad anónima */}
          <div className="mt-8 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Acceso sin registro (Modalidad Anónima)
            </p>
            <p className="mt-1 text-xs text-slate-300">
              Presente un caso sin crear cuenta y reciba un código único con credencial privada para seguimiento seguro.
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenAnonimoForm}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
              >
                <Lock className="h-4 w-4" />
                Presentar Caso Anónimo
              </button>
              <button
                type="button"
                onClick={onOpenAnonimoConsulta}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <Search className="h-4 w-4" />
                Consultar con Código
              </button>
            </div>
          </div>
        </div>

        {/* Panel Auth */}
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
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Ingresar a la Plataforma
              </button>

              <div className="text-right">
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
                  placeholder="Contraseña"
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={codigoVerificacion}
                  onChange={(e) => setCodigoVerificacion(e.target.value)}
                  placeholder="Código verificación"
                  title="Código de verificación de contacto"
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-xs font-bold text-white hover:bg-amber-700"
              >
                <UserPlus className="h-4 w-4" />
                Registrar y Verificar Cuenta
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

          {/* Accesos rápidos para pruebas de hoy */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Acceso rápido de demostración (1 clic)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => loginByUserId('usr-admin-1')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-left text-xs font-bold text-amber-950 hover:bg-amber-100"
              >
                <ShieldCheck className="h-4 w-4 shrink-0 text-amber-700" />
                Admin Único
              </button>
              <button
                type="button"
                onClick={() => loginByUserId('usr-com-1')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Users className="h-4 w-4 shrink-0 text-sky-600" />
                Comunidad
              </button>
              <button
                type="button"
                onClick={() => loginByUserId('usr-trab-1')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <HardHat className="h-4 w-4 shrink-0 text-emerald-600" />
                Trabajadores
              </button>
              <button
                type="button"
                onClick={() => loginByUserId('usr-cont-1')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Briefcase className="h-4 w-4 shrink-0 text-violet-600" />
                Contratistas
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
