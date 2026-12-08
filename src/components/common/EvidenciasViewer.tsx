import React, { useEffect, useState } from 'react';
import { ExternalLink, Eye, FileText, Image as ImageIcon, X } from 'lucide-react';
import { sbObtenerUrlEvidencia } from '../../services/supabaseService';
import type { EvidenciaAdjunta } from '../../types/domain';

function esImagen(ev: EvidenciaAdjunta): boolean {
  if (ev.tipo === 'fotografia') return true;
  return /\.(png|jpe?g|webp|gif)$/i.test(ev.nombreArchivo);
}

export const EvidenciasViewer: React.FC<{
  evidencias: EvidenciaAdjunta[];
  emptyText?: string;
}> = ({ evidencias, emptyText = 'Sin archivos adjuntos aún.' }) => {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [modalImg, setModalImg] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const ev of evidencias) {
        if (ev.previewUrl) {
          next[ev.id] = ev.previewUrl;
        } else if (ev.rutaStorage && !ev.rutaStorage.startsWith('local://')) {
          const signed = await sbObtenerUrlEvidencia(ev.rutaStorage);
          if (signed) next[ev.id] = signed;
        }
      }
      if (active) setUrls(next);
    };
    if (evidencias.length > 0) void load();
    return () => {
      active = false;
    };
  }, [evidencias]);

  if (evidencias.length === 0) {
    return <p className="text-xs text-slate-500">{emptyText}</p>;
  }

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {evidencias.map((ev) => {
          const url = urls[ev.id];
          const isImg = esImagen(ev);

          return (
            <div
              key={ev.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 text-xs"
            >
              {isImg && url ? (
                <button
                  type="button"
                  onClick={() => setModalImg({ url, title: ev.nombreArchivo })}
                  className="group relative h-32 w-full overflow-hidden bg-slate-200"
                >
                  <img
                    src={url}
                    alt={ev.nombreArchivo}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                  <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-900/80 px-2 py-1 text-[10px] font-semibold text-white">
                    <Eye className="h-3 w-3" /> Ampliar
                  </span>
                </button>
              ) : null}

              <div className="flex items-center justify-between gap-2 p-3">
                <div className="flex min-w-0 items-center gap-2">
                  {isImg ? (
                    <ImageIcon className="h-4 w-4 shrink-0 text-amber-600" />
                  ) : (
                    <FileText className="h-4 w-4 shrink-0 text-sky-600" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">{ev.nombreArchivo}</p>
                    <p className="text-[10px] text-slate-500">
                      {ev.tamanoTexto} · <span className="uppercase">{ev.origen}</span>
                    </p>
                  </div>
                </div>

                {url ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Abrir
                  </a>
                ) : (
                  <span className="shrink-0 rounded bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600">
                    Solo referencia
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {modalImg && (
        <div
          onClick={() => setModalImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <span className="truncate text-xs font-bold text-slate-900">{modalImg.title}</span>
              <button
                type="button"
                onClick={() => setModalImg(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img src={modalImg.url} alt={modalImg.title} className="max-h-[78vh] w-auto rounded-xl object-contain" />
          </div>
        </div>
      )}
    </>
  );
};
