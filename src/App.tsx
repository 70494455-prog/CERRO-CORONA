import React, { useState } from 'react';
import { Database, GitBranch, Languages, LogOut, Search, ShieldCheck, UserCircle2 } from 'lucide-react';
import { AdminPanel } from './components/admin/AdminPanel';
import { AuthPortal } from './components/auth/AuthPortal';
import { FlujogramaOficialSSYMA } from './components/common/FlujogramaOficialSSYMA';
import { CasoFormPorGrupo } from './components/user/CasoFormPorGrupo';
import { ConsultaAnonimaView } from './components/user/ConsultaAnonimaView';
import { UserPortal } from './components/user/UserPortal';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { AppProvider, useAppStore } from './store/useAppStore';

type PublicView = 'home' | 'anonimo_form' | 'anonimo_consulta' | 'flujograma';

const AppShell: React.FC = () => {
  const { currentUser, logout, supabaseOnline, liveSession } = useAppStore();
  const { lang, setLang, t } = useLanguage();
  const [publicView, setPublicView] = useState<PublicView>('home');
  const [mostrarFlujogramaGlobal, setMostrarFlujogramaGlobal] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setPublicView('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-slate-900 shadow-sm">
              <img
                src="/images/04_Escudos_e_icono_app/45_icono_app.svg"
                alt="Comunidad Conectada"
                className="h-9 w-9 object-cover"
              />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900 leading-none">
                {t('app_title')}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                {t('app_subtitle')}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`hidden lg:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                supabaseOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <Database className="h-3 w-3" />
              {liveSession
                ? 'Supabase en vivo'
                : supabaseOnline
                  ? 'Supabase conectado'
                  : 'Modo Demo Local'}
            </span>

            {/* Selector Español / Quechua */}
            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
              <Languages className="ml-1.5 mr-1 h-3.5 w-3.5 text-amber-700" />
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === 'es' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLang('qu')}
                className={`rounded-lg px-2 py-1 transition ${
                  lang === 'qu' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Quechua
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMostrarFlujogramaGlobal((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                mostrarFlujogramaGlobal
                  ? 'border-amber-500 bg-amber-50 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5 text-amber-600" />
              <span className="hidden md:inline">{t('nav_flowchart')}</span>
            </button>

            {!currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMostrarFlujogramaGlobal(false);
                    setPublicView('anonimo_consulta');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t('nav_search_case')}</span>
                </button>
                {publicView !== 'home' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMostrarFlujogramaGlobal(false);
                      setPublicView('home');
                    }}
                    className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {t('nav_login')}
                  </button>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs">
                  {currentUser.rol === 'ADMINISTRADOR' ? (
                    <ShieldCheck className="h-4 w-4 text-amber-600" />
                  ) : (
                    <UserCircle2 className="h-4 w-4 text-slate-600" />
                  )}
                  <span className="font-semibold text-slate-800">
                    {currentUser.nombres} {currentUser.apellidos}
                  </span>
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                    {currentUser.rol}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMostrarFlujogramaGlobal(false);
                    setPublicView('home');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t('nav_logout')}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {mostrarFlujogramaGlobal ? (
          <FlujogramaOficialSSYMA onClose={() => setMostrarFlujogramaGlobal(false)} />
        ) : currentUser ? (
          currentUser.rol === 'ADMINISTRADOR' ? (
            <AdminPanel />
          ) : (
            <UserPortal />
          )
        ) : publicView === 'anonimo_form' ? (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Presentación Anónima de Solicitud, Queja o Reclamo</h2>
              <button
                type="button"
                onClick={() => setPublicView('home')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                ← Volver al inicio
              </button>
            </div>
            <CasoFormPorGrupo
              modoInicial="anonima"
              onCancelar={() => setPublicView('anonimo_consulta')}
            />
          </div>
        ) : publicView === 'anonimo_consulta' ? (
          <ConsultaAnonimaView onBack={() => setPublicView('home')} />
        ) : (
          <AuthPortal
            onOpenAnonimoForm={() => setPublicView('anonimo_form')}
            onOpenAnonimoConsulta={() => setPublicView('anonimo_consulta')}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-800 bg-[#0d2428] py-4 px-4 text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3.5">
            <img
              src="/images/04_Escudos_e_icono_app/01_Escudo_Universidad_Nacional_del_Altiplano.webp"
              alt="Universidad Nacional del Altiplano"
              className="h-11 w-11 shrink-0 object-contain drop-shadow-sm"
            />
            <div className="leading-tight tracking-wide">
              <p className="text-xs font-extrabold uppercase text-white sm:text-sm">
                Universidad Nacional del Altiplano
              </p>
              <p className="text-[11px] font-semibold uppercase text-slate-200">
                Facultad de Ciencias Sociales
              </p>
              <p className="text-[11px] font-semibold uppercase text-amber-300">
                Escuela Profesional de Sociología
              </p>
            </div>
            <img
              src="/images/04_Escudos_e_icono_app/02_Escudo_de_Sociologia.webp"
              alt="Escuela Profesional de Sociología"
              className="h-11 w-11 shrink-0 object-contain drop-shadow-sm"
            />
          </div>

          <span className="text-center text-[11px] text-slate-400 sm:text-right">
            Comunidad Conectada · Mina Cerro Corona · PWA · Ficha SSYMA-P03.11-F04
          </span>
        </div>
      </footer>
    </div>
  );
};

export function App() {
  return (
    <LanguageProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </LanguageProvider>
  );
}

export default App;
