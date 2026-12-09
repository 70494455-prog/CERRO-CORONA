import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Compass,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  Ruler,
  SquareDashedMousePointer,
  Trash2,
} from 'lucide-react';
import {
  CERRO_CORONA_CENTER,
  LOCALIDADES_INFLUENCIA_CERRO_CORONA,
} from '../../../data/territorioPeru';
import { DISTRITOS_POLIGONOS_REF, HIDROGRAFIA_REF } from './dataTerritorio360';
import {
  haversineKm,
  type Capas360State,
  type ExpedienteGeo,
  type Mapa360Tab,
  type SocioObservacion,
} from './types360';

export interface HeatParams {
  metodo: 'kde' | 'hexgrid' | 'poligonos';
  peso: 'expediente' | 'criticidad' | 'pendientes';
  radioKm: number;
  intensidad: number; // 0.2 - 1.0
  opacidad: number; // 0.1 - 1.0
}

interface Props {
  modo: Mapa360Tab;
  titulo?: string;
  subtitulo?: string;
  expedientes: ExpedienteGeo[];
  capas: Capas360State;
  heatParams?: HeatParams;
  socioObservaciones?: SocioObservacion[];
  socioIndicadorCodigo?: string;
  selectedDistrito?: string | null;
  selectedExpId?: string | null;
  onSelectExpediente?: (exp: ExpedienteGeo) => void;
  onSelectDistrito?: (distritoNombre: string) => void;
  onSelectGrupo?: (exps: ExpedienteGeo[], titulo: string) => void;
  onVisibleChange?: (visibles: ExpedienteGeo[]) => void;
  syncState?: { center: [number, number]; zoom: number; sourceId: string } | null;
  onMapMove?: (center: [number, number], zoom: number, sourceId: string) => void;
  mapId?: string;
  heightClass?: string;
  deltaComparacion?: Map<string, { a: number; b: number; delta: number }>;
  vistaDelta?: 'normal' | 'diferencia' | 'solo_cambios' | 'emergentes';
}

function getCriticidadColor(crit?: string): string {
  if (crit === 'N1') return '#ef4444';
  if (crit === 'N2') return '#f59e0b';
  if (crit === 'N3') return '#10b981';
  return '#94a3b8';
}

function buildMarkerSvg(exp: ExpedienteGeo, selected: boolean): string {
  const fill = getCriticidadColor(exp.criticidad);
  const stroke = selected ? '#fde047' : '#ffffff';
  const strokeW = selected ? 3 : 1.8;
  const halo =
    exp.estado === 'RECIBIDO'
      ? `<circle cx="14" cy="14" r="13" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="3 2" />`
      : '';

  let shape = '';
  if (exp.tipoCaso === 'QUEJA') {
    shape = `<circle cx="14" cy="14" r="7.5" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />`;
  } else if (exp.tipoCaso === 'RECLAMO') {
    shape = `<rect x="6.5" y="6.5" width="15" height="15" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />`;
  } else {
    shape = `<polygon points="14,5 23,14 14,23 5,14" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" />`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">${halo}${shape}</svg>`;
}

function getChoroplethColor(valor: number | null | undefined, isDelta = false, deltaVal = 0): string {
  if (isDelta) {
    if (deltaVal > 0) return '#ef4444';
    if (deltaVal < 0) return '#10b981';
    return '#64748b';
  }
  if (valor === null || valor === undefined) return '#475569';
  if (valor >= 80) return '#0d9488';
  if (valor >= 65) return '#0284c7';
  if (valor >= 45) return '#d97706';
  return '#e11d48';
}

export const Map360Canvas: React.FC<Props> = ({
  modo,
  titulo,
  subtitulo,
  expedientes,
  capas,
  heatParams,
  socioObservaciones = [],
  socioIndicadorCodigo,
  selectedDistrito,
  selectedExpId,
  onSelectExpediente,
  onSelectDistrito,
  onSelectGrupo,
  onVisibleChange,
  syncState,
  onMapMove,
  mapId = 'main',
  heightClass = 'h-[470px]',
  deltaComparacion,
  vistaDelta = 'normal',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayersRef = useRef<Record<string, L.TileLayer>>({});
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const toolGroupRef = useRef<L.LayerGroup | null>(null);
  const suppressSyncRef = useRef(false);

  const [coordsHover, setCoordsHover] = useState<{ lat: number; lng: number } | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [toolMode, setToolMode] = useState<'ninguna' | 'distancia' | 'seleccion'>('ninguna');
  const [measurePoints, setMeasurePoints] = useState<Array<[number, number]>>([]);
  const [measureSummary, setMeasureSummary] = useState<string | null>(null);

  // Refs para callbacks recientes dentro de Leaflet
  const toolModeRef = useRef(toolMode);
  toolModeRef.current = toolMode;
  const expRef = useRef(expedientes);
  expRef.current = expedientes;
  const onVisibleRef = useRef(onVisibleChange);
  onVisibleRef.current = onVisibleChange;
  const onSelectGrupoRef = useRef(onSelectGrupo);
  onSelectGrupoRef.current = onSelectGrupo;

  // Inicializar mapa Leaflet
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng],
      zoom: 11,
      zoomControl: false,
    });

    const sat = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: '© Esri World Imagery', maxZoom: 18 }
    );
    const calles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 18,
    });
    const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenTopoMap',
      maxZoom: 17,
    });

    baseLayersRef.current = { satelite: sat, calles, topo };
    sat.addTo(map);

    overlayGroupRef.current = L.layerGroup().addTo(map);
    toolGroupRef.current = L.layerGroup().addTo(map);

    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);

    map.on('mousemove', (ev: L.LeafletMouseEvent) => {
      setCoordsHover({ lat: ev.latlng.lat, lng: ev.latlng.lng });
    });

    map.on('moveend zoomend', () => {
      const bounds = map.getBounds();
      const visibles = expRef.current.filter(
        (e) => e.lat !== undefined && e.lng !== undefined && bounds.contains([e.lat, e.lng])
      );
      onVisibleRef.current?.(visibles);

      if (!suppressSyncRef.current && onMapMove) {
        const c = map.getCenter();
        onMapMove([c.lat, c.lng], map.getZoom(), mapId);
      }
    });

    map.on('click', (ev: L.LeafletMouseEvent) => {
      if (toolModeRef.current === 'distancia') {
        setMeasurePoints((prev) => [...prev, [ev.latlng.lat, ev.latlng.lng]]);
      } else if (toolModeRef.current === 'seleccion') {
        setMeasurePoints((prev) => (prev.length >= 2 ? [[ev.latlng.lat, ev.latlng.lng]] : [...prev, [ev.latlng.lat, ev.latlng.lng]]));
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sincronización externa entre Mapa A y Mapa B (sin bucles)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !syncState || syncState.sourceId === mapId) return;
    suppressSyncRef.current = true;
    map.setView(syncState.center, syncState.zoom, { animate: false });
    setTimeout(() => {
      suppressSyncRef.current = false;
    }, 60);
  }, [syncState, mapId]);

  // Cambiar capa base y opacidad
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    Object.entries(baseLayersRef.current).forEach(([key, layer]) => {
      if (key === capas.mapaBase) {
        if (!map.hasLayer(layer)) layer.addTo(map);
        layer.setOpacity(capas.opacidadBase / 100);
      } else if (map.hasLayer(layer)) {
        map.removeLayer(layer);
      }
    });
  }, [capas.mapaBase, capas.opacidadBase]);

  // Renderizar herramientas GIS (Medición y Selección Espacial)
  useEffect(() => {
    const tg = toolGroupRef.current;
    if (!tg) return;
    tg.clearLayers();

    if (toolMode === 'distancia' && measurePoints.length > 0) {
      let totalKm = 0;
      for (let i = 1; i < measurePoints.length; i++) {
        totalKm += haversineKm(
          measurePoints[i - 1][0],
          measurePoints[i - 1][1],
          measurePoints[i][0],
          measurePoints[i][1]
        );
      }
      L.polyline(measurePoints, { color: '#fde047', weight: 3, dashArray: '6 4' }).addTo(tg);
      measurePoints.forEach((pt) => {
        L.circleMarker(pt, { radius: 4, color: '#fde047', fillColor: '#0f172a', fillOpacity: 1 }).addTo(tg);
      });
      setMeasureSummary(
        measurePoints.length > 1
          ? `Distancia geodésica: ${totalKm < 1 ? `${Math.round(totalKm * 1000)} m` : `${totalKm.toFixed(2)} km`} (${measurePoints.length} vértices)`
          : 'Haz clic en otro punto para medir distancia.'
      );
    } else if (toolMode === 'seleccion' && measurePoints.length === 2) {
      const bounds = L.latLngBounds(measurePoints[0], measurePoints[1]);
      L.rectangle(bounds, { color: '#38bdf8', weight: 2, fillOpacity: 0.15 }).addTo(tg);
      const dentro = expedientes.filter(
        (e) => e.lat !== undefined && e.lng !== undefined && bounds.contains([e.lat, e.lng])
      );
      setMeasureSummary(`Selección espacial: ${dentro.length} expediente(s) mapeables en el rectángulo.`);
      onSelectGrupoRef.current?.(dentro, `Selección rectangular (${dentro.length} casos)`);
    } else if (toolMode === 'seleccion' && measurePoints.length === 1) {
      setMeasureSummary('Haz clic en la esquina opuesta para cerrar el rectángulo.');
    } else if (toolMode === 'ninguna') {
      setMeasureSummary(null);
    }
  }, [toolMode, measurePoints, expedientes]);

  // Renderizar todas las capas GIS y datos
  useEffect(() => {
    const map = mapRef.current;
    const og = overlayGroupRef.current;
    if (!map || !og) return;
    og.clearLayers();

    // 1. Límites distritales referenciales (y coroplético en Mapa 03 o Mapa 04)
    if (capas.limites || modo === 'mapa03' || (modo === 'mapa04' && vistaDelta !== 'normal')) {
      DISTRITOS_POLIGONOS_REF.forEach((dist) => {
        const isSel = selectedDistrito === dist.nombre;
        let fillColor = 'transparent';
        let fillOpacity = 0.08;
        let tooltipExtra = '';

        if (modo === 'mapa03' && socioIndicadorCodigo) {
          const obs = socioObservaciones.find(
            (o) =>
              o.indicadorCodigo === socioIndicadorCodigo &&
              o.territorioNombre.toLowerCase() === dist.nombre.toLowerCase()
          );
          fillColor = getChoroplethColor(obs?.valor);
          fillOpacity = 0.45;
          tooltipExtra = obs && obs.valor !== null ? ` · ${obs.valor}` : ' · N/D';
        } else if (modo === 'mapa04' && deltaComparacion) {
          const info = deltaComparacion.get(dist.nombre);
          if (vistaDelta === 'diferencia') {
            fillColor = getChoroplethColor(undefined, true, info?.delta ?? 0);
            fillOpacity = info && info.delta !== 0 ? 0.45 : 0.12;
          } else if (vistaDelta === 'solo_cambios') {
            fillColor = info && info.delta !== 0 ? getChoroplethColor(undefined, true, info.delta) : 'transparent';
            fillOpacity = info && info.delta !== 0 ? 0.5 : 0.02;
          } else if (vistaDelta === 'emergentes') {
            const emergente = info && info.a === 0 && info.b > 0;
            fillColor = emergente ? '#a855f7' : 'transparent';
            fillOpacity = emergente ? 0.5 : 0.05;
          }
          if (info) {
            tooltipExtra = ` · A:${info.a} → B:${info.b} (Δ ${info.delta >= 0 ? '+' : ''}${info.delta})`;
          }
        }

        const poly = L.polygon(dist.coords, {
          color: isSel ? '#fbbf24' : '#e2e8f0',
          weight: isSel ? 3 : 1.5,
          dashArray: isSel ? undefined : '4 3',
          fillColor,
          fillOpacity,
        }).addTo(og);

        poly.bindTooltip(`${dist.nombre} (Ref. INEI 2007)${tooltipExtra}`, { sticky: true });
        poly.on('click', () => {
          if (toolModeRef.current === 'ninguna') {
            onSelectDistrito?.(dist.nombre);
          }
        });

        if (capas.etiquetas) {
          L.marker(dist.centro, {
            interactive: false,
            icon: L.divIcon({
              className: 'pointer-events-none',
              html: `<div style="color:#fef3c7;font-size:10px;font-weight:700;text-shadow:0 1px 3px #000;white-space:nowrap;">${dist.nombre}</div>`,
            }),
          }).addTo(og);
        }
      });
    }

    // 2. Hidrografía referencial
    if (capas.hidrografia) {
      HIDROGRAFIA_REF.forEach((rio) => {
        L.polyline(rio.coords, { color: '#38bdf8', weight: 2.5, opacity: 0.8 })
          .bindTooltip(`${rio.nombre} (${rio.tipo})`)
          .addTo(og);
      });
    }

    // 3. Mina Cerro Corona + Comunidades de referencia
    if (capas.comunidades) {
      LOCALIDADES_INFLUENCIA_CERRO_CORONA.forEach((loc) => {
        const isMina = loc.tipo === 'mina';
        const marker = L.circleMarker([loc.lat, loc.lng], {
          radius: isMina ? 8 : 5,
          color: isMina ? '#fef08a' : '#083344',
          fillColor: isMina ? '#f59e0b' : '#22d3ee',
          fillOpacity: 0.95,
          weight: 2,
        }).addTo(og);
        marker.bindTooltip(loc.nombre);
      });
    }

    // 4. Georradar territorial (anillos exclusivos 1, 3, 5, 10 km)
    if (capas.georradar) {
      const radios = [1, 3, 5, Math.max(10, capas.georradarKm)].filter((v, idx, arr) => arr.indexOf(v) === idx);
      radios.sort((a, b) => b - a).forEach((km) => {
        L.circle([CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng], {
          radius: km * 1000,
          color: '#2dd4bf',
          weight: 1.5,
          dashArray: '5 4',
          fillColor: '#14b8a6',
          fillOpacity: 0.05,
        })
          .bindTooltip(`Anillo Georradar: ${km} km desde Mina Cerro Corona`)
          .addTo(og);
      });
    }

    // 5. Mapa 02: Capa de Calor Social (KDE / Hexgrid aproximado en CRS métrico)
    if (modo === 'mapa02' && heatParams) {
      const mapeables = expedientes.filter((e) => e.lat !== undefined && e.lng !== undefined);

      if (heatParams.metodo === 'poligonos') {
        DISTRITOS_POLIGONOS_REF.forEach((dist) => {
          const casosDist = expedientes.filter((e) => e.distritoNorm.toLowerCase() === dist.nombre.toLowerCase());
          const count = casosDist.length;
          const color = count >= 5 ? '#ef4444' : count >= 2 ? '#f59e0b' : count >= 1 ? '#eab308' : '#334155';
          const p = L.polygon(dist.coords, {
            color: '#94a3b8',
            weight: 1.5,
            fillColor: color,
            fillOpacity: count > 0 ? heatParams.opacidad * 0.55 : 0.1,
          }).addTo(og);
          p.bindTooltip(`${dist.nombre}: ${count} caso(s)`);
          p.on('click', () => onSelectGrupo?.(casosDist, `Foco territorial ${dist.nombre} (${count} casos)`));
        });
      } else {
        // KDE / Celdas ponderadas por radioKm
        const cellDeg = Math.max(0.008, (heatParams.radioKm / 111) * 0.7);
        const cells = new Map<string, { lat: number; lng: number; peso: number; items: ExpedienteGeo[] }>();

        mapeables.forEach((exp) => {
          const latBucket = Math.round(exp.lat! / cellDeg) * cellDeg;
          const lngBucket = Math.round(exp.lng! / cellDeg) * cellDeg;
          const key = `${latBucket.toFixed(4)}|${lngBucket.toFixed(4)}`;

          let w = 1;
          if (heatParams.peso === 'criticidad') {
            w = exp.criticidad === 'N1' ? 3 : exp.criticidad === 'N2' ? 2 : 1;
          } else if (heatParams.peso === 'pendientes') {
            w = exp.estado === 'CERRADO' || exp.estado === 'ARCHIVADO' ? 0.2 : 2;
          }

          const prev = cells.get(key);
          if (prev) {
            prev.peso += w;
            prev.items.push(exp);
          } else {
            cells.set(key, { lat: latBucket, lng: lngBucket, peso: w, items: [exp] });
          }
        });

        const maxPeso = Math.max(1, ...Array.from(cells.values()).map((c) => c.peso));
        cells.forEach((cell) => {
          const norm = Math.min(1, (cell.peso / maxPeso) * heatParams.intensidad);
          const color = norm >= 0.7 ? '#ef4444' : norm >= 0.4 ? '#f97316' : '#facc15';
          const circle = L.circle([cell.lat, cell.lng], {
            radius: heatParams.radioKm * 450,
            stroke: heatParams.metodo === 'hexgrid',
            color: '#fbbf24',
            weight: 1,
            fillColor: color,
            fillOpacity: Math.max(0.2, norm * heatParams.opacidad * 0.8),
          }).addTo(og);

          circle.bindTooltip(
            `Concentración (${heatParams.metodo.toUpperCase()}): ${cell.items.length} exp. | Peso: ${cell.peso.toFixed(1)}`
          );
          circle.on('click', () => {
            onSelectGrupo?.(
              cell.items,
              `Foco (${cell.items.length} expedientes en radio ${heatParams.radioKm} km)`
            );
          });
        });
      }
    }

    // 6. Marcadores de Expedientes (Simbología Oficial: Forma = Tipo, Color = Criticidad)
    if (capas.expedientes) {
      const mapeables = expedientes.filter((e) => e.lat !== undefined && e.lng !== undefined);
      // Agrupación visual ligera por coordenada idéntica para evitar superposición invisible
      const byCoord = new Map<string, ExpedienteGeo[]>();
      mapeables.forEach((e) => {
        const k = `${e.lat!.toFixed(5)}|${e.lng!.toFixed(5)}`;
        const arr = byCoord.get(k);
        if (arr) arr.push(e);
        else byCoord.set(k, [e]);
      });

      byCoord.forEach((grupo) => {
        if (grupo.length === 1) {
          const exp = grupo[0];
          const isSel = exp.id === selectedExpId;
          const marker = L.marker([exp.lat!, exp.lng!], {
            icon: L.divIcon({
              className: 'bg-transparent border-0',
              html: buildMarkerSvg(exp, isSel),
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            }),
          }).addTo(og);

          marker.bindTooltip(
            `<strong>${exp.codigoExpediente}</strong> · ${exp.tipoCaso}<br/>${exp.asunto}<br/><span style="color:#fbbf24">Precisión: ${exp.precisionGeo}</span>`,
            { direction: 'top' }
          );
          marker.on('click', () => {
            if (toolModeRef.current === 'ninguna') onSelectExpediente?.(exp);
          });
        } else {
          // Cluster numérico cuando coinciden varios expedientes en la misma coordenada
          const first = grupo[0];
          const hasCritical = grupo.some((g) => g.criticidad === 'N1');
          const bg = hasCritical ? '#ef4444' : '#0ea5e9';
          const cluster = L.marker([first.lat!, first.lng!], {
            icon: L.divIcon({
              className: 'bg-transparent border-0',
              html: `<div style="width:28px;height:28px;border-radius:9999px;background:${bg};border:2px solid #fff;color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.45);">${grupo.length}</div>`,
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            }),
          }).addTo(og);

          cluster.bindTooltip(
            `${grupo.length} expedientes en ${first.comunidadNorm} (clic para ver listado)`
          );
          cluster.on('click', () => {
            if (toolModeRef.current === 'ninguna') {
              onSelectGrupo?.(grupo, `${grupo.length} expedientes en ${first.comunidadNorm}`);
            }
          });
        }
      });
    }

    // Actualizar contador visible inicial
    const bounds = map.getBounds();
    const visibles = expedientes.filter(
      (e) => e.lat !== undefined && e.lng !== undefined && bounds.contains([e.lat, e.lng])
    );
    onVisibleRef.current?.(visibles);
  }, [
    expedientes,
    capas,
    modo,
    heatParams,
    socioObservaciones,
    socioIndicadorCodigo,
    selectedDistrito,
    selectedExpId,
    deltaComparacion,
    vistaDelta,
  ]);

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-2xl border border-teal-800/60 bg-[#071f24] ${
        fullscreen ? 'fixed inset-3 z-50 shadow-2xl' : ''
      }`}
    >
      {/* Barra superior del mapa */}
      {(titulo || subtitulo) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-800/50 bg-[#0a2930] px-3.5 py-2 text-xs">
          <div>
            {titulo && <span className="font-bold text-white">{titulo}</span>}
            {subtitulo && <span className="ml-2 text-teal-200/80">{subtitulo}</span>}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-teal-200">
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>N ↑ · WGS84</span>
          </div>
        </div>
      )}

      {/* Contenedor Leaflet */}
      <div className={`relative w-full ${fullscreen ? 'flex-1' : heightClass}`}>
        <div ref={containerRef} className="h-full w-full z-0" />

        {/* Controles flotantes derecha */}
        <div className="absolute right-2.5 top-2.5 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-700/70 bg-[#09242a]/90 text-white hover:bg-teal-900"
            title="Acercar"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-700/70 bg-[#09242a]/90 text-white hover:bg-teal-900"
            title="Alejar"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.setView([CERRO_CORONA_CENTER.lat, CERRO_CORONA_CENTER.lng], 11)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-700/70 bg-[#09242a]/90 text-amber-400 hover:bg-teal-900"
            title="Centrar en Cerro Corona / Hualgayoc"
          >
            <Navigation className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setFullscreen((f) => !f);
              setTimeout(() => mapRef.current?.invalidateSize(), 120);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-700/70 bg-[#09242a]/90 text-teal-200 hover:bg-teal-900"
            title="Pantalla completa"
          >
            {fullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Barra de herramientas GIS inferior */}
        <div className="absolute bottom-2.5 right-2.5 z-[400] flex flex-wrap items-center gap-1.5 rounded-xl border border-teal-800/80 bg-[#09242a]/95 px-2.5 py-1.5 text-[11px] text-teal-100 shadow-lg backdrop-blur">
          <button
            type="button"
            onClick={() => {
              setMeasurePoints([]);
              setToolMode((m) => (m === 'distancia' ? 'ninguna' : 'distancia'));
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
              toolMode === 'distancia' ? 'bg-amber-500 text-slate-950' : 'hover:bg-teal-900/70'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
            Medir distancia
          </button>
          <button
            type="button"
            onClick={() => {
              setMeasurePoints([]);
              setToolMode((m) => (m === 'seleccion' ? 'ninguna' : 'seleccion'));
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition ${
              toolMode === 'seleccion' ? 'bg-sky-500 text-slate-950' : 'hover:bg-teal-900/70'
            }`}
          >
            <SquareDashedMousePointer className="h-3.5 w-3.5" />
            Selección espacial
          </button>
          {toolMode !== 'ninguna' && (
            <button
              type="button"
              onClick={() => {
                setMeasurePoints([]);
                setToolMode('ninguna');
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-rose-300 hover:bg-rose-950/60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpiar
            </button>
          )}
          {coordsHover && (
            <span className="hidden border-l border-teal-800 pl-2 font-mono text-[10px] text-teal-300 sm:inline">
              WGS84: {coordsHover.lat.toFixed(4)}, {coordsHover.lng.toFixed(4)}
            </span>
          )}
        </div>

        {/* Resumen de herramienta GIS activa */}
        {measureSummary && (
          <div className="absolute left-3 top-3 z-[400] rounded-lg border border-amber-400/50 bg-slate-950/90 px-3 py-1.5 text-xs font-medium text-amber-200 shadow">
            {measureSummary}
          </div>
        )}
      </div>
    </div>
  );
};
