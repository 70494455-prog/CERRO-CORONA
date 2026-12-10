import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Globe,
  Layers,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  CERRO_CORONA_CENTER,
  LOCALIDADES_INFLUENCIA_CERRO_CORONA,
  REGIONES_PERU,
} from '../../data/territorioPeru';

export interface TerritorioSelection {
  region: string;
  provincia: string;
  distrito: string;
  localidad: string;
  noAplica?: boolean;
  lat?: number;
  lng?: number;
  resumenTexto: string;
}

interface Props {
  value: TerritorioSelection;
  onChange: (next: TerritorioSelection) => void;
}

function buildResumen(region: string, provincia: string, distrito: string, localidad: string, noAplica?: boolean): string {
  if (noAplica) return 'No aplica / Consulta general';
  const parts = [localidad, distrito, provincia, region].filter((p) => p && p.trim() !== '');
  return parts.length > 0 ? parts.join(', ') : '';
}

export const TerritorioMapaPicker: React.FC<Props> = ({ value, onChange }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const streetLayerRef = useRef<L.TileLayer | null>(null);
  const satLayerRef = useRef<L.TileLayer | null>(null);
  const selectedMarkerRef = useRef<L.CircleMarker | null>(null);

  const [vistaSatelite, setVistaSatelite] = useState(false);
  const [noEncuentroProvincia, setNoEncuentroProvincia] = useState(false);
  const [noEncuentroDistrito, setNoEncuentroDistrito] = useState(false);
  const [noEncuentroLocalidad, setNoEncuentroLocalidad] = useState(false);
  const [buscandoApi, setBuscandoApi] = useState(false);
  const [resultadosApi, setResultadosApi] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const targetZoomRef = useRef<number>(12);
  const valueRef = useRef<TerritorioSelection>(value);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const regionObj = useMemo(
    () => REGIONES_PERU.find((r) => r.nombre === value.region),
    [value.region]
  );
  const provinciaObj = useMemo(
    () => regionObj?.provincias.find((p) => p.nombre === value.provincia),
    [regionObj, value.provincia]
  );
  const distritoObj = useMemo(
    () => provinciaObj?.distritos.find((d) => d.nombre === value.distrito),
    [provinciaObj, value.distrito]
  );

  // Inicializar mapa Leaflet
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-9.19, -75.015], // Vista Perú completo inicial
      zoom: 5,
      zoomControl: false,
    });

    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 18,
    });

    const satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '© Esri World Imagery',
        maxZoom: 18,
      }
    );

    streetLayer.addTo(map);
    streetLayerRef.current = streetLayer;
    satLayerRef.current = satLayer;

    // Marcadores de referencia en el área de influencia Cerro Corona
    LOCALIDADES_INFLUENCIA_CERRO_CORONA.forEach((loc) => {
      const marker = L.circleMarker([loc.lat, loc.lng], {
        radius: loc.tipo === 'mina' ? 8 : 6,
        color: loc.tipo === 'mina' ? '#b45309' : '#0f172a',
        fillColor: loc.tipo === 'mina' ? '#f59e0b' : '#38bdf8',
        fillOpacity: 0.9,
        weight: 2,
      }).addTo(map);

      marker.bindTooltip(loc.nombre, { direction: 'top' });
      marker.on('click', () => {
        onChange({
          region: 'Cajamarca',
          provincia: 'Hualgayoc',
          distrito: 'Hualgayoc',
          localidad: loc.nombre,
          noAplica: false,
          lat: loc.lat,
          lng: loc.lng,
          resumenTexto: buildResumen('Cajamarca', 'Hualgayoc', 'Hualgayoc', loc.nombre),
        });
      });
    });

    // Click en cualquier punto del mapa para marcar coordenadas
    map.on('click', (ev: L.LeafletMouseEvent) => {
      const { lat, lng } = ev.latlng;
      const cur = valueRef.current;
      const locLabel = cur.localidad || `Punto marcado (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      targetZoomRef.current = 14;
      onChange({
        ...cur,
        noAplica: false,
        lat,
        lng,
        localidad: locLabel,
        resumenTexto: buildResumen(cur.region, cur.provincia, cur.distrito, locLabel),
      });
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Cambiar capa Calles / Satélite
  useEffect(() => {
    const map = mapInstanceRef.current;
    const street = streetLayerRef.current;
    const sat = satLayerRef.current;
    if (!map || !street || !sat) return;

    if (vistaSatelite) {
      if (map.hasLayer(street)) map.removeLayer(street);
      if (!map.hasLayer(sat)) sat.addTo(map);
    } else {
      if (map.hasLayer(sat)) map.removeLayer(sat);
      if (!map.hasLayer(street)) street.addTo(map);
    }
  }, [vistaSatelite]);

  // Actualizar marcador de selección y centrar mapa
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (selectedMarkerRef.current) {
      selectedMarkerRef.current.remove();
      selectedMarkerRef.current = null;
    }

    if (value.lat !== undefined && value.lng !== undefined) {
      const marker = L.circleMarker([value.lat, value.lng], {
        radius: 9,
        color: '#ffffff',
        fillColor: '#e11d48',
        fillOpacity: 1,
        weight: 3,
      }).addTo(map);
      marker.bindPopup(`<strong>${value.localidad || 'Ubicación seleccionada'}</strong>`);
      selectedMarkerRef.current = marker;
      map.setView([value.lat, value.lng], targetZoomRef.current, { animate: true });
    }
  }, [value.lat, value.lng, value.localidad]);

  const buscarLocalidadEnMapaApi = async () => {
    const queryParts = [value.localidad, value.distrito, value.provincia, value.region, 'Peru'].filter(Boolean);
    if (queryParts.length <= 1) return;
    setBuscandoApi(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=pe&limit=5&q=${encodeURIComponent(
        queryParts.join(', ')
      )}`;
      const resp = await fetch(url);
      if (resp.ok) {
        const json = (await resp.json()) as Array<{ display_name: string; lat: string; lon: string }>;
        setResultadosApi(json);
        if (json[0]) {
          const lat = parseFloat(json[0].lat);
          const lng = parseFloat(json[0].lon);
          onChange({
            ...value,
            lat,
            lng,
            resumenTexto: buildResumen(value.region, value.provincia, value.distrito, value.localidad),
          });
        }
      }
    } catch {
      // Silencioso si no hay conexión externa
    } finally {
      setBuscandoApi(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            EXPLORA TU TERRITORIO
          </span>
          <h4 className="text-base font-bold text-slate-900">¿Dónde ocurrió el hecho?</h4>
          <p className="text-xs text-slate-500">
            Selecciona el lugar del hecho, no tu vivienda. Si tu consulta no tiene un lugar específico, puedes elegir No aplica.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              targetZoomRef.current = 14;
              onChange({
                region: 'Cajamarca',
                provincia: 'Hualgayoc',
                distrito: 'Hualgayoc',
                localidad: 'Dentro de Cerro Corona (Tajo / Planta / Garita)',
                noAplica: false,
                lat: CERRO_CORONA_CENTER.lat,
                lng: CERRO_CORONA_CENTER.lng,
                resumenTexto: 'Dentro de Cerro Corona, Hualgayoc, Cajamarca',
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            <MapPin className="h-3.5 w-3.5" />
            Dentro de Cerro Corona
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                region: '',
                provincia: '',
                distrito: '',
                localidad: '',
                noAplica: true,
                resumenTexto: 'No aplica / Consulta general',
              })
            }
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              value.noAplica
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            No aplica
          </button>
          <button
            type="button"
            onClick={() => {
              setNoEncuentroProvincia(false);
              setNoEncuentroDistrito(false);
              setNoEncuentroLocalidad(false);
              setResultadosApi([]);
              onChange({
                region: '',
                provincia: '',
                distrito: '',
                localidad: '',
                noAplica: false,
                resumenTexto: '',
              });
              mapInstanceRef.current?.setView([-9.19, -75.015], 5);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Limpiar
          </button>
        </div>
      </div>

      {/* Indicador de los 4 niveles */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { n: '1 Región', v: value.region || 'Por elegir' },
          { n: '2 Provincia', v: value.provincia || 'Por elegir' },
          { n: '3 Distrito', v: value.distrito || 'Por elegir' },
          { n: '4 Localidad', v: value.localidad || (value.noAplica ? 'No aplica' : 'Por elegir') },
        ].map((step) => (
          <div key={step.n} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">{step.n}</p>
            <p className="truncate font-semibold text-slate-800">{step.v}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Selectores en cascada */}
        <div className="space-y-3 lg:col-span-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700">1. Región / departamento</label>
            <select
              value={value.region}
              onChange={(e) => {
                const reg = REGIONES_PERU.find((r) => r.nombre === e.target.value);
                setNoEncuentroProvincia(false);
                setNoEncuentroDistrito(false);
                targetZoomRef.current = 8;
                onChange({
                  region: e.target.value,
                  provincia: '',
                  distrito: '',
                  localidad: '',
                  noAplica: false,
                  lat: reg?.lat,
                  lng: reg?.lng,
                  resumenTexto: buildResumen(e.target.value, '', '', ''),
                });
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
            >
              <option value="">Selecciona la región (25 regiones)</option>
              {REGIONES_PERU.map((r) => (
                <option key={r.nombre} value={r.nombre}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">2. Provincia</label>
              {value.region && (
                <button
                  type="button"
                  onClick={() => {
                    setNoEncuentroProvincia((v) => !v);
                    setNoEncuentroDistrito(false);
                  }}
                  className="text-[11px] font-semibold text-amber-700 hover:underline"
                >
                  {noEncuentroProvincia ? 'Elegir de lista' : 'Escribir provincia'}
                </button>
              )}
            </div>
            {!noEncuentroProvincia ? (
              <select
                disabled={!regionObj}
                value={value.provincia}
                onChange={(e) => {
                  const prov = regionObj?.provincias.find((p) => p.nombre === e.target.value);
                  setNoEncuentroDistrito(false);
                  targetZoomRef.current = 10;
                  onChange({
                    ...value,
                    provincia: e.target.value,
                    distrito: '',
                    localidad: '',
                    noAplica: false,
                    lat: prov?.lat ?? regionObj?.lat,
                    lng: prov?.lng ?? regionObj?.lng,
                    resumenTexto: buildResumen(value.region, e.target.value, '', ''),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs disabled:bg-slate-100"
              >
                <option value="">
                  {regionObj ? `Selecciona la provincia (${regionObj.provincias.length})` : 'Primero elige la región'}
                </option>
                {regionObj?.provincias.map((p) => (
                  <option key={p.nombre} value={p.nombre}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={value.provincia}
                onChange={(e) =>
                  onChange({
                    ...value,
                    provincia: e.target.value,
                    distrito: '',
                    noAplica: false,
                    resumenTexto: buildResumen(value.region, e.target.value, '', value.localidad),
                  })
                }
                placeholder="Escribe el nombre de tu provincia"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">3. Distrito</label>
              {value.provincia && (
                <button
                  type="button"
                  onClick={() => setNoEncuentroDistrito((v) => !v)}
                  className="text-[11px] font-semibold text-amber-700 hover:underline"
                >
                  {noEncuentroDistrito ? 'Elegir de lista' : 'Escribir distrito'}
                </button>
              )}
            </div>
            {!noEncuentroDistrito && provinciaObj ? (
              <select
                value={value.distrito}
                onChange={(e) => {
                  const dist = provinciaObj.distritos.find((d) => d.nombre === e.target.value);
                  targetZoomRef.current = 12;
                  onChange({
                    ...value,
                    distrito: e.target.value,
                    localidad: '',
                    noAplica: false,
                    lat: dist?.lat ?? provinciaObj.lat,
                    lng: dist?.lng ?? provinciaObj.lng,
                    resumenTexto: buildResumen(value.region, value.provincia, e.target.value, ''),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Selecciona el distrito ({provinciaObj.distritos.length})</option>
                {provinciaObj.distritos.map((d) => (
                  <option key={d.nombre} value={d.nombre}>
                    {d.nombre}
                  </option>
                ))}
              </select>
            ) : !value.provincia ? (
              <select
                disabled
                value=""
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-xs text-slate-500"
              >
                <option value="">Primero elige la provincia</option>
              </select>
            ) : (
              <input
                type="text"
                value={value.distrito}
                onChange={(e) =>
                  onChange({
                    ...value,
                    distrito: e.target.value,
                    noAplica: false,
                    resumenTexto: buildResumen(value.region, value.provincia, e.target.value, value.localidad),
                  })
                }
                placeholder="Escribe el nombre de tu distrito"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">4. Comunidad, caserío o sector</label>
              <button
                type="button"
                onClick={() => setNoEncuentroLocalidad((v) => !v)}
                className="text-[11px] font-semibold text-amber-700 hover:underline"
              >
                {noEncuentroLocalidad ? 'Elegir de lista' : 'No encuentro mi localidad'}
              </button>
            </div>

            {!noEncuentroLocalidad && distritoObj ? (
              <select
                value={value.localidad}
                onChange={(e) => {
                  const loc = distritoObj.localidades.find((l) => l.nombre === e.target.value);
                  targetZoomRef.current = 14;
                  onChange({
                    ...value,
                    localidad: e.target.value,
                    noAplica: false,
                    lat: loc?.lat ?? value.lat,
                    lng: loc?.lng ?? value.lng,
                    resumenTexto: buildResumen(value.region, value.provincia, value.distrito, e.target.value),
                  });
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="">Selecciona tu localidad o comunidad</option>
                {distritoObj.localidades.map((l) => (
                  <option key={l.nombre} value={l.nombre}>
                    {l.nombre}
                  </option>
                ))}
              </select>
            ) : (
              <div className="mt-1 flex gap-1.5">
                <input
                  type="text"
                  value={value.localidad}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      localidad: e.target.value,
                      noAplica: false,
                      resumenTexto: buildResumen(value.region, value.provincia, value.distrito, e.target.value),
                    })
                  }
                  placeholder="Escribe tu comunidad, caserío o sector"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={buscarLocalidadEnMapaApi}
                  disabled={buscandoApi}
                  title="Buscar localidad en mapa (OpenStreetMap Nominatim)"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  {buscandoApi ? '...' : 'Ubicar'}
                </button>
              </div>
            )}

            {resultadosApi.length > 0 && (
              <div className="mt-1.5 space-y-1 rounded-lg border border-slate-200 bg-white p-2 text-[11px]">
                <p className="font-semibold text-slate-500">Coincidencias en mapa:</p>
                {resultadosApi.slice(0, 3).map((r, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      const lat = parseFloat(r.lat);
                      const lng = parseFloat(r.lon);
                      const shortName = r.display_name.split(',')[0];
                      onChange({
                        ...value,
                        localidad: shortName,
                        lat,
                        lng,
                        resumenTexto: buildResumen(value.region, value.provincia, value.distrito, shortName),
                      });
                      setResultadosApi([]);
                    }}
                    className="block w-full truncate rounded px-1.5 py-1 text-left text-slate-700 hover:bg-amber-50"
                  >
                    📍 {r.display_name}
                  </button>
                ))}
              </div>
            )}

            <p className="mt-1.5 text-[11px] text-slate-500">
              Puedes continuar aunque no conozcas todos los niveles. Si la localidad no aparece, escríbela.
            </p>
          </div>
        </div>

        {/* Mapa interactivo */}
        <div className="space-y-2 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                MAPA DEL TERRITORIO
              </span>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    region: 'Cajamarca',
                    provincia: 'Hualgayoc',
                    distrito: 'Hualgayoc',
                    localidad: value.localidad,
                    lat: CERRO_CORONA_CENTER.lat,
                    lng: CERRO_CORONA_CENTER.lng,
                    resumenTexto: buildResumen('Cajamarca', 'Hualgayoc', 'Hualgayoc', value.localidad),
                  });
                }}
                className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-200"
              >
                <Compass className="h-3 w-3" />
                Ir a Hualgayoc / Cerro Corona
              </button>
              <button
                type="button"
                onClick={() => mapInstanceRef.current?.setView([-9.19, -75.015], 5)}
                className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
              >
                <Globe className="h-3 w-3" />
                Ver Perú completo
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setVistaSatelite(false)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  !vistaSatelite ? 'bg-slate-900 text-white' : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                Calles
              </button>
              <button
                type="button"
                onClick={() => setVistaSatelite(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  vistaSatelite ? 'bg-slate-900 text-white' : 'bg-white border border-slate-300 text-slate-700'
                }`}
              >
                <Layers className="h-3 w-3" />
                Satélite
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-slate-200">
            <div ref={mapContainerRef} className="h-64 w-full z-0" />
            <div className="absolute right-2.5 top-2.5 z-[400] flex flex-col gap-1">
              <button
                type="button"
                onClick={() => mapInstanceRef.current?.zoomIn()}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 shadow hover:bg-slate-50"
                title="Acercar"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => mapInstanceRef.current?.zoomOut()}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 shadow hover:bg-slate-50"
                title="Alejar"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => mapInstanceRef.current?.setView([CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng], 13)}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 bg-white text-amber-700 shadow hover:bg-slate-50"
                title="Centrar en Cerro Corona"
              >
                <Navigation className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Botones rápidos por región (principales y corredor minero) */}
          <div className="flex flex-wrap gap-1.5">
            {REGIONES_PERU.filter((r) =>
              ['Cajamarca', 'La Libertad', 'Lambayeque', 'Piura', 'Áncash', 'Lima', 'Arequipa', 'Cusco', 'Junín', 'Puno'].includes(r.nombre)
            ).map((r) => (
              <button
                key={r.nombre}
                type="button"
                onClick={() => {
                  setNoEncuentroProvincia(false);
                  setNoEncuentroDistrito(false);
                  targetZoomRef.current = 8;
                  onChange({
                    region: r.nombre,
                    provincia: '',
                    distrito: '',
                    localidad: '',
                    noAplica: false,
                    lat: r.lat,
                    lng: r.lng,
                    resumenTexto: buildResumen(r.nombre, '', '', ''),
                  });
                }}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  value.region === r.nombre
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {r.nombre}
              </button>
            ))}
          </div>

          <p className="text-[11px] text-slate-500">
            <strong>Ubicación actual:</strong>{' '}
            {value.resumenTexto ? value.resumenTexto : 'No has seleccionado una ubicación (haz clic en un punto del mapa o elige en la lista).'}
          </p>
        </div>
      </div>
    </div>
  );
};
