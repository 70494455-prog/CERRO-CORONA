import React, { useState } from 'react';
import { LogOut, Mountain, Search, ShieldCheck, UserCircle2 } from 'lucide-react';
import { AdminPanel } from './components/admin/AdminPanel';
import { AuthPortal } from './components/auth/AuthPortal';
import { CasoFormPorGrupo } from './components/user/CasoFormPorGrupo';
import { ConsultaAnonimaView } from './components/user/ConsultaAnonimaView';
import { UserPortal } from './components/user/UserPortal';
import { AppProvider, useAppStore } from './store/useAppStore';

type PublicView = 'home' | 'anonimo_form' | 'anonimo_consulta';

const AppShell: React.FC = () => {
  const { currentUser, logout } = useAppStore();
  const [publicView, setPublicView] = useState<PublicView>('home');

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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-amber-400 shadow-sm">
              <Mountain className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900 leading-none">
                Comunidad Conectada
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                Mina Cerro Corona · Gestión de Q&amp;R
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            {!currentUser ? (
              <>
                <button
                  type="button"
                  onClick={() => setPublicView('anonimo_consulta')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Consultar Expediente</span>
                </button>
                {publicView !== 'home' && (
                  <button
                    type="button"
                    onClick={() => setPublicView('home')}
                    className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Ingresar
                  </button>
                )}
              </>
            ) : (
              <div className="flex items-center gap-3">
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
                    setPublicView('home');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Salir
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {currentUser ? (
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

      <footer className="no-print border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        Comunidad Conectada · Mina Cerro Corona · Sistema Web Multiplataforma (PWA) · Ficha SSYMA-P03.11-F04
      </footer>
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
