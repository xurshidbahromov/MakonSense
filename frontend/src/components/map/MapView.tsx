import React, { useEffect, useRef, useState, useMemo } from 'react';
import maplibregl from 'maplibre-gl';
import { MapboxOverlay } from '@deck.gl/mapbox';
import { GeoJsonLayer, ScatterplotLayer, PolygonLayer } from '@deck.gl/layers';
import { useAnalyticsStore } from '../../store/useAnalyticsStore';
import { LayerControl } from './LayerControl';
import {
  mountLiquidWaveCanvas,
  buildMakonBeaconSvg,
  scoreToAccent,
  type LiquidWaveHandle,
} from '../ui/LiquidWaveAura';
import { useIsDarkTheme } from '../../utils/themeUtils';
import { createWalkingIsochroneGeoJSON } from '../../utils/spatialIntelligenceModels';
import { HexFeature } from '../../types';
import {
  haversineDistance,
  generateLocalHexagons,
  getClientPoisGeoJSON,
  getClientTransitGeoJSON,
} from '../../utils/clientSpatialEngine';
import {
  Train,
  ShoppingBag,
  Sparkles,
  LocateFixed,
  GitCompare,
  X,
  ArrowLeftRight,
  Undo2,
  Plus,
  Minus,
  Compass,
} from 'lucide-react';

const OPENFREEMAP_LIGHT_STYLE = 'https://tiles.openfreemap.org/styles/positron';
const OPENFREEMAP_DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark';

const ESRI_SATELLITE_STYLE = {
  version: 8,
  sources: {
    'esri-satellite': {
      type: 'raster',
      tiles: [
        'https://services.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: '&copy; Esri, Maxar, Earthstar Geographics',
    },
  },
  layers: [
    {
      id: 'esri-satellite-layer',
      type: 'raster',
      source: 'esri-satellite',
      minzoom: 0,
      maxzoom: 20,
    },
  ],
};

const getBasemapStyle = (mode: 'light' | 'dark' | 'satellite') => {
  if (mode === 'satellite') return ESRI_SATELLITE_STYLE as any;
  if (mode === 'dark') return OPENFREEMAP_DARK_STYLE;
  return OPENFREEMAP_LIGHT_STYLE;
};

export const MapView: React.FC = () => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const deckOverlayRef = useRef<MapboxOverlay | null>(null);
  const selectedMarkerRef = useRef<maplibregl.Marker | null>(null);
  const waveHandleRef = useRef<LiquidWaveHandle | null>(null);
  const isDarkTheme = useIsDarkTheme();

  const {
    selectedCoords,
    hasSelectedPoint,
    analysisStage,
    pinPreviewLabel,
    pinPreviewDistrict,
    setSelectedCoords,
    inspection,
    recentHistory,
    goBackLocation,
    activeLayers,
    radiusMeters,
    category,
    basemapMode,
    pitchMode,
    compareCoords,
    setCompareCoords,
    isPickingCompareOnMap,
    setIsPickingCompareOnMap,
    showComparePinOnMap,
    swapCompareLocations,
    highlightedPoiCoords,
    setHighlightedPoiCoords,
  } = useAnalyticsStore();

  const isPickingCompareRef = useRef(isPickingCompareOnMap);
  useEffect(() => {
    isPickingCompareRef.current = isPickingCompareOnMap;
  }, [isPickingCompareOnMap]);

  // Allow cancelling map pick mode via Escape key
  useEffect(() => {
    if (!isPickingCompareOnMap) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsPickingCompareOnMap(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isPickingCompareOnMap, setIsPickingCompareOnMap]);

  const [pois, setPois] = useState<any[]>(() => getClientPoisGeoJSON());
  const [transit, setTransit] = useState<any[]>(() => getClientTransitGeoJSON());
  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    object: any;
    type: 'hex' | 'poi' | 'transit';
    distanceMeters?: number;
  } | null>(null);

  const combinedPois = useMemo(() => {
    const livePois = inspection?.context?.live_pois_geojson || [];
    return [...pois, ...livePois];
  }, [pois, inspection?.context?.live_pois_geojson]);

  const hexagons = useMemo<HexFeature[]>(
    () => generateLocalHexagons(selectedCoords, category, radiusMeters),
    [selectedCoords.latitude, selectedCoords.longitude, category, radiusMeters]
  );

  useEffect(() => {
    fetch('/api/v1/poi/geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.features?.length > 0) setPois(data.features);
      })
      .catch(() => {});

    fetch('/api/v1/poi/transit/geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.features?.length > 0) setTransit(data.features);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const initialStyle = getBasemapStyle(basemapMode);

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: initialStyle,
      center: [selectedCoords.longitude, selectedCoords.latitude],
      zoom: 13.6,
      pitch: pitchMode === '3d' ? 42 : 0,
      bearing: pitchMode === '3d' ? -12 : 0,
      attributionControl: false,
    });

    // Apply optical padding on desktop so the selected pin centers in the visible map area
    // to the left of the floating Analytics Island
    if (window.innerWidth >= 768) {
      map.setPadding({ top: 72, bottom: 24, left: 40, right: 450 });
    }

    const deckOverlay = new MapboxOverlay({
      interleaved: false,
      layers: [],
    });
    map.addControl(deckOverlay as any);
    deckOverlayRef.current = deckOverlay;

    map.on('click', (e) => {
      if (isPickingCompareRef.current) {
        setCompareCoords({
          latitude: e.lngLat.lat,
          longitude: e.lngLat.lng,
        });
      } else {
        setSelectedCoords({
          latitude: e.lngLat.lat,
          longitude: e.lngLat.lng,
        });
      }
    });

    mapRef.current = map;

    return () => {
      waveHandleRef.current?.cleanup();
      waveHandleRef.current = null;
      selectedMarkerRef.current?.remove();
      selectedMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Unified Authentic MakonSense Logo Pin + Stage-Aware Callout + Calm Solid Ocean Waves
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!hasSelectedPoint) {
      waveHandleRef.current?.cleanup();
      waveHandleRef.current = null;
      selectedMarkerRef.current?.remove();
      selectedMarkerRef.current = null;
      return;
    }

    const isReady = analysisStage === 'ready';
    const isAnalyzing = analysisStage === 'analyzing';
    const isConfiguring = analysisStage === 'configuring';
    const score = isReady ? inspection?.makon_score ?? 0 : 0;
    const isLightUi = !isDarkTheme;
    const accent = scoreToAccent(score, isDarkTheme);
    const pinBodyFill = isLightUi ? '#F7F8F7' : '#0D0F12';

    if (!selectedMarkerRef.current) {
      const el = document.createElement('div');
      el.className = 'relative';
      el.style.width = '0px';
      el.style.height = '0px';
      el.style.pointerEvents = 'none';
      el.innerHTML = `
        <div style="position:relative;width:0;height:0;">
          <!-- Calm Seamless Undulating Solid Ocean-Wave Layers -->
          <div data-wave-host style="position:absolute;left:-130px;top:-130px;width:260px;height:260px;pointer-events:none;"></div>

          <!-- Tight Ground Contact Shadow -->
          <span data-pin-shadow style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:14px;height:4.5px;border-radius:9999px;background:rgba(0,0,0,0.72);filter:blur(1.5px);pointer-events:none;"></span>

          <!-- Floating Live Callout + Authentic Solid Adaptive MakonSense Logo Pin -->
          <div style="position:absolute;left:0;bottom:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;pointer-events:none;">
            <div data-pin-anim class="spatial-pin-enter" style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
              <!-- Concentric Floating Callout Card (outer 12px = inner 7px + 5px padding) -->
              <div data-pin-card style="display:flex;align-items:center;gap:8px;padding:4.5px 11px 4.5px 4.5px;border-radius:12px;background:rgba(14,16,19,0.92);color:#FAFAFA;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 2px 6px rgba(0,0,0,0.42),0 14px 30px -6px rgba(0,0,0,0.68),0 0 0 1px rgba(255,255,255,0.14);white-space:nowrap;pointer-events:none;">
                <span data-pin-score style="height:25px;min-width:35px;padding:0 7px;border-radius:7px;background:#26292E;color:#FFFFFF;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-variant-numeric:tabular-nums;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 0 rgba(255,255,255,0.2);">PIN</span>
                <div style="display:flex;flex-direction:column;text-align:left;line-height:1.1;max-width:158px;">
                  <span data-pin-title style="font-size:11px;font-weight:600;letter-spacing:-0.015em;color:#FAFAFA;overflow:hidden;text-overflow:ellipsis;">Tanlangan nuqta</span>
                  <span data-pin-sub style="margin-top:2.5px;font-size:9px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:rgba(255,255,255,0.58);overflow:hidden;text-overflow:ellipsis;">Parametrlarni tanlang</span>
                </div>
              </div>

              <!-- Subtle 5px Hairline Bridge -->
              <span data-pin-stem style="width:1px;height:5px;background:linear-gradient(to bottom,rgba(255,255,255,0.62),rgba(255,255,255,0.2));display:block;pointer-events:none;"></span>

              <!-- Authentic Solid Adaptive MakonSense Logo Pin (28x35, draggable during setup) -->
              <div data-pin-drag-handle style="pointer-events:auto;cursor:grab;padding:2px;">
                ${buildMakonBeaconSvg(accent.hex, 28, 35, pinBodyFill, isLightUi)}
              </div>
            </div>
          </div>
        </div>
      `;
      const waveHost = el.querySelector('[data-wave-host]') as HTMLElement | null;
      if (waveHost) {
        waveHandleRef.current = mountLiquidWaveCanvas(waveHost, 260, accent.rgb);
      }
      const marker = new maplibregl.Marker({
        element: el,
        anchor: 'center',
        draggable: isConfiguring,
      })
        .setLngLat([selectedCoords.longitude, selectedCoords.latitude])
        .addTo(map);

      marker.on('dragend', () => {
        const lngLat = marker.getLngLat();
        useAnalyticsStore.getState().setSelectedCoords({
          latitude: lngLat.lat,
          longitude: lngLat.lng,
        });
      });

      selectedMarkerRef.current = marker;
    } else {
      selectedMarkerRef.current.setLngLat([selectedCoords.longitude, selectedCoords.latitude]);
      selectedMarkerRef.current.setDraggable(isConfiguring);
    }

    const dragHandle = selectedMarkerRef.current
      .getElement()
      .querySelector('[data-pin-drag-handle]') as HTMLElement | null;
    if (dragHandle) {
      dragHandle.style.pointerEvents = isConfiguring ? 'auto' : 'none';
      dragHandle.style.cursor = isConfiguring ? 'grab' : 'default';
      dragHandle.title = isConfiguring ? 'Aniq joyga qo‘yish uchun pinni sudrang' : '';
    }

    // Update live telemetry, wave aura color, and Night/Light adaptive MakonSense logo pin in place
    waveHandleRef.current?.setColor(accent.rgb);

    const rootEl = selectedMarkerRef.current.getElement();
    const cardEl = rootEl.querySelector('[data-pin-card]') as HTMLElement | null;
    const stemEl = rootEl.querySelector('[data-pin-stem]') as HTMLElement | null;
    const shadowEl = rootEl.querySelector('[data-pin-shadow]') as HTMLElement | null;
    const wrapEl = rootEl.querySelector('[data-pin-wrap]') as HTMLElement | null;
    const scoreEl = rootEl.querySelector('[data-pin-score]') as HTMLElement | null;
    const bodyEl = rootEl.querySelector('[data-pin-body]') as HTMLElement | null;
    const coreEl = rootEl.querySelector('[data-pin-core]') as HTMLElement | null;
    const titleEl = rootEl.querySelector('[data-pin-title]') as HTMLElement | null;
    const subEl = rootEl.querySelector('[data-pin-sub]') as HTMLElement | null;

    if (cardEl) {
      cardEl.style.background = isLightUi ? 'rgba(248,249,248,0.95)' : 'rgba(14,16,19,0.92)';
      cardEl.style.color = isLightUi ? '#111312' : '#FAFAFA';
      cardEl.style.boxShadow = isLightUi
        ? '0 2px 6px rgba(17,19,18,0.1),0 14px 30px -6px rgba(17,19,18,0.28),0 0 0 1px rgba(17,19,18,0.12)'
        : '0 2px 6px rgba(0,0,0,0.42),0 14px 30px -6px rgba(0,0,0,0.68),0 0 0 1px rgba(255,255,255,0.14)';
    }
    if (stemEl) {
      stemEl.style.background = isLightUi
        ? 'linear-gradient(to bottom,rgba(17,19,18,0.52),rgba(17,19,18,0.16))'
        : 'linear-gradient(to bottom,rgba(255,255,255,0.62),rgba(255,255,255,0.2))';
    }
    if (shadowEl) {
      shadowEl.style.background = isLightUi ? 'rgba(17,19,18,0.42)' : 'rgba(0,0,0,0.72)';
    }
    if (wrapEl) {
      wrapEl.style.filter = isLightUi
        ? 'drop-shadow(0 4px 10px rgba(17,19,18,0.34))'
        : 'drop-shadow(0 5px 12px rgba(0,0,0,0.72))';
    }
    if (bodyEl) {
      bodyEl.style.backgroundColor = pinBodyFill;
    }
    if (coreEl) {
      coreEl.style.backgroundColor = accent.hex;
    }
    if (scoreEl) {
      if (isReady && score > 0) {
        scoreEl.textContent = score.toFixed(1);
        scoreEl.style.background = accent.hex;
        scoreEl.style.color = '#FFFFFF';
      } else if (isAnalyzing) {
        scoreEl.textContent = '...';
        scoreEl.style.background = isLightUi ? '#111312' : '#262A30';
        scoreEl.style.color = '#FFFFFF';
      } else {
        scoreEl.textContent = '1/2';
        scoreEl.style.background = isLightUi ? '#111312' : '#262A30';
        scoreEl.style.color = '#FFFFFF';
      }
    }
    if (titleEl) {
      titleEl.textContent = isReady
        ? inspection?.context?.location_label || pinPreviewLabel
        : pinPreviewLabel || 'Tanlangan nuqta';
      titleEl.style.color = isLightUi ? '#111312' : '#FAFAFA';
    }
    if (subEl) {
      const distName = (
        (isReady ? inspection?.context?.district_name : pinPreviewDistrict) || 'Toshkent'
      )
        .split('·')[0]
        .trim();
      const radLabel = radiusMeters === 1000 ? '1km' : `${radiusMeters}m`;
      if (isReady) {
        subEl.textContent = `${distName} · ${radLabel}`;
      } else if (isAnalyzing) {
        subEl.textContent = `Tahlil qilinmoqda · ${radLabel}`;
      } else {
        subEl.textContent = `Parametrlarni tanlang · ${radLabel}`;
      }
      subEl.style.color = isLightUi ? 'rgba(17,19,18,0.6)' : 'rgba(255,255,255,0.58)';
    }
  }, [
    hasSelectedPoint,
    analysisStage,
    pinPreviewLabel,
    pinPreviewDistrict,
    selectedCoords.latitude,
    selectedCoords.longitude,
    inspection?.makon_score,
    inspection?.context?.location_label,
    inspection?.context?.district_name,
    radiusMeters,
    basemapMode,
    isDarkTheme,
  ]);

  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setStyle(getBasemapStyle(basemapMode));
  }, [basemapMode]);

  useEffect(() => {
    if (!mapRef.current) return;
    const targetPitch = pitchMode === '3d' ? 42 : 0;
    const targetBearing = pitchMode === '3d' ? -12 : 0;
    mapRef.current.easeTo({
      pitch: targetPitch,
      bearing: targetBearing,
      duration: 600,
      easing: (t) => t * (2 - t),
    });
  }, [pitchMode]);

  useEffect(() => {
    if (!mapRef.current || !hasSelectedPoint) return;
    const padRight = window.innerWidth >= 768 ? 450 : 0;
    const padTop = window.innerWidth >= 768 ? 72 : 110;
    const padBottom = window.innerWidth >= 768 ? 24 : Math.round(window.innerHeight * 0.44);
    const currentZoom = mapRef.current.getZoom();
    const targetZoom = currentZoom < 15.1 ? 15.2 : currentZoom;
    mapRef.current.flyTo({
      center: [selectedCoords.longitude, selectedCoords.latitude],
      zoom: targetZoom,
      padding: { top: padTop, bottom: padBottom, left: 24, right: padRight },
      speed: 1.25,
      curve: 1.35,
      essential: true,
    });
  }, [hasSelectedPoint, selectedCoords.latitude, selectedCoords.longitude]);

  useEffect(() => {
    if (!mapRef.current || !highlightedPoiCoords) return;
    const padRight = window.innerWidth >= 768 ? 450 : 0;
    mapRef.current.easeTo({
      center: [highlightedPoiCoords.longitude, highlightedPoiCoords.latitude],
      padding: { top: 72, bottom: 24, left: 24, right: padRight },
      zoom: Math.max(mapRef.current.getZoom(), 14.8),
      duration: 500,
    });
  }, [highlightedPoiCoords]);

  useEffect(() => {
    if (!deckOverlayRef.current) return;

    const layers: any[] = [];

    if (hasSelectedPoint && activeLayers.hexagons && hexagons.length > 0) {
      layers.push(
        new PolygonLayer({
          id: 'hexagons-layer',
          data: hexagons,
          getPolygon: (d: HexFeature) => d.coordinates[0],
          getFillColor: (d: HexFeature) => {
            if (d.tier === 'high') return [14, 159, 110, 42];
            if (d.tier === 'medium') return [245, 158, 11, 28];
            return [239, 68, 68, 24];
          },
          getLineColor: (d: HexFeature) => {
            if (d.tier === 'high') return [14, 159, 110, 95];
            if (d.tier === 'medium') return [245, 158, 11, 75];
            return [239, 68, 68, 65];
          },
          getLineWidth: 1,
          lineWidthUnits: 'pixels',
          pickable: true,
          autoHighlight: true,
          highlightColor: [14, 159, 110, 85],
          onHover: (info: any) => {
            if (info.object) {
              setHoverInfo({ x: info.x, y: info.y, object: info.object, type: 'hex' });
            } else {
              setHoverInfo(null);
            }
          },
          onClick: (info: any) => {
            if (info.object && info.object.center) {
              if (isPickingCompareRef.current) {
                setCompareCoords({
                  latitude: info.object.center[1],
                  longitude: info.object.center[0],
                });
              } else {
                setSelectedCoords({
                  latitude: info.object.center[1],
                  longitude: info.object.center[0],
                });
              }
              return true;
            }
            return false;
          },
        })
      );
    }

    if (hasSelectedPoint && (activeLayers.scanRadius || showComparePinOnMap || analysisStage === 'ready')) {
      const walkIsochroneA =
        inspection?.context?.walking_isochrone_geojson ||
        createWalkingIsochroneGeoJSON(
          selectedCoords.latitude,
          selectedCoords.longitude,
          radiusMeters
        );
      const isRealRoadIso = Boolean(
        inspection?.context?.isochrone_source?.startsWith('osrm_')
      );
      layers.push(
        new GeoJsonLayer({
          id: 'scan-radius-layer',
          data: walkIsochroneA,
          filled: true,
          getFillColor: activeLayers.scanRadius
            ? [14, 159, 110, 26]
            : [14, 159, 110, 14],
          stroked: true,
          getLineColor: isRealRoadIso
            ? [16, 185, 129, 215]
            : [16, 185, 129, 155],
          getLineWidth: isRealRoadIso ? 1.8 : 1.4,
          lineWidthUnits: 'pixels',
        })
      );
    }

    if (showComparePinOnMap && compareCoords) {
      const compareIsochroneB = createWalkingIsochroneGeoJSON(
        compareCoords.latitude,
        compareCoords.longitude,
        radiusMeters
      );
      layers.push(
        new GeoJsonLayer({
          id: 'compare-radius-layer',
          data: compareIsochroneB,
          filled: true,
          getFillColor: [99, 102, 241, 28],
          stroked: true,
          getLineColor: [99, 102, 241, 210],
          getLineWidth: 1.75,
          lineWidthUnits: 'pixels',
        })
      );

      const lineGeoJSON = {
        type: 'Feature' as const,
        geometry: {
          type: 'LineString' as const,
          coordinates: [
            [selectedCoords.longitude, selectedCoords.latitude],
            [compareCoords.longitude, compareCoords.latitude],
          ],
        },
        properties: {},
      };
      layers.push(
        new GeoJsonLayer({
          id: 'compare-connection-line',
          data: lineGeoJSON,
          stroked: true,
          getLineColor: [99, 102, 241, 180],
          getLineWidth: 2,
          lineWidthUnits: 'pixels',
        })
      );
    }

    if (activeLayers.transit && transit.length > 0) {
      layers.push(
        new ScatterplotLayer({
          id: 'transit-halo-layer',
          data: transit,
          getPosition: (d: any) => d.geometry.coordinates,
          radiusUnits: 'pixels',
          getRadius: 13,
          radiusMinPixels: 9,
          radiusMaxPixels: 16,
          getFillColor: [14, 159, 110, 38],
          stroked: true,
          getLineColor: [14, 159, 110, 130],
          getLineWidth: 1,
          lineWidthUnits: 'pixels',
          pickable: false,
        })
      );

      layers.push(
        new ScatterplotLayer({
          id: 'transit-layer',
          data: transit,
          getPosition: (d: any) => d.geometry.coordinates,
          radiusUnits: 'pixels',
          getRadius: 6.5,
          radiusMinPixels: 5,
          radiusMaxPixels: 9,
          getFillColor: [17, 17, 17, 240],
          stroked: true,
          getLineColor: [14, 159, 110, 255],
          getLineWidth: 2,
          lineWidthUnits: 'pixels',
          pickable: true,
          onHover: (info: any) => {
            if (info.object) {
              const coords = info.object.geometry?.coordinates;
              const dist = coords
                ? haversineDistance(
                    selectedCoords.latitude,
                    selectedCoords.longitude,
                    coords[1],
                    coords[0]
                  )
                : undefined;
              setHoverInfo({
                x: info.x,
                y: info.y,
                object: info.object,
                type: 'transit',
                distanceMeters: dist,
              });
            } else {
              setHoverInfo(null);
            }
          },
        })
      );
    }

    if (activeLayers.pois && combinedPois.length > 0) {
      layers.push(
        new ScatterplotLayer({
          id: 'poi-layer',
          data: combinedPois,
          getPosition: (d: any) => d.geometry.coordinates,
          radiusUnits: 'pixels',
          getRadius: (d: any) => {
            const isCompetitor = d.properties?.category === category;
            return isCompetitor ? 7 : 5;
          },
          radiusMinPixels: 4,
          radiusMaxPixels: 9,
          getFillColor: (d: any) => {
            const isCompetitor = d.properties?.category === category;
            if (isCompetitor) return [245, 158, 11, 240];
            if (['mall', 'bazaar', 'university'].includes(d.properties?.category)) {
              return [99, 102, 241, 215];
            }
            return [107, 114, 128, 185];
          },
          stroked: true,
          getLineColor: [255, 255, 255, 230],
          getLineWidth: 1.5,
          lineWidthUnits: 'pixels',
          pickable: true,
          onHover: (info: any) => {
            if (info.object) {
              const coords = info.object.geometry?.coordinates;
              const dist = coords
                ? haversineDistance(
                    selectedCoords.latitude,
                    selectedCoords.longitude,
                    coords[1],
                    coords[0]
                  )
                : undefined;
              setHoverInfo({
                x: info.x,
                y: info.y,
                object: info.object,
                type: 'poi',
                distanceMeters: dist,
              });
            } else {
              setHoverInfo(null);
            }
          },
        })
      );
    }

    if (highlightedPoiCoords) {
      layers.push(
        new ScatterplotLayer({
          id: 'highlighted-poi-ring',
          data: [{ position: [highlightedPoiCoords.longitude, highlightedPoiCoords.latitude] }],
          getPosition: (d: any) => d.position,
          radiusUnits: 'pixels',
          getRadius: 19,
          getFillColor: [245, 158, 11, 45],
          stroked: true,
          getLineColor: [245, 158, 11, 255],
          getLineWidth: 2.5,
          lineWidthUnits: 'pixels',
        })
      );
    }

    if (showComparePinOnMap && compareCoords) {
      layers.push(
        new ScatterplotLayer({
          id: 'compare-point-outer',
          data: [{ position: [compareCoords.longitude, compareCoords.latitude] }],
          getPosition: (d: any) => d.position,
          radiusUnits: 'pixels',
          getRadius: 15,
          getFillColor: [99, 102, 241, 55],
          stroked: true,
          getLineColor: [99, 102, 241, 220],
          getLineWidth: 1.5,
          lineWidthUnits: 'pixels',
        })
      );

      layers.push(
        new ScatterplotLayer({
          id: 'compare-point-core',
          data: [{ position: [compareCoords.longitude, compareCoords.latitude] }],
          getPosition: (d: any) => d.position,
          radiusUnits: 'pixels',
          getRadius: 6.5,
          getFillColor: [79, 70, 229, 255],
          stroked: true,
          getLineColor: [255, 255, 255, 255],
          getLineWidth: 2,
          lineWidthUnits: 'pixels',
        })
      );
    }

    deckOverlayRef.current.setProps({ layers });
  }, [
    hexagons,
    combinedPois,
    transit,
    selectedCoords,
    hasSelectedPoint,
    analysisStage,
    inspection?.context?.walking_isochrone_geojson,
    inspection?.context?.isochrone_source,
    compareCoords,
    showComparePinOnMap,
    highlightedPoiCoords,
    radiusMeters,
    activeLayers,
    category,
  ]);

  const handleGeolocate = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSelectedCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {
        setSelectedCoords({ latitude: 41.3120, longitude: 69.2800 });
      }
    );
  };

  const abDistanceMeters = useMemo(() => {
    if (!showComparePinOnMap || !compareCoords) return null;
    return Math.round(
      haversineDistance(
        selectedCoords.latitude,
        selectedCoords.longitude,
        compareCoords.latitude,
        compareCoords.longitude
      )
    );
  }, [selectedCoords, compareCoords, showComparePinOnMap]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#ECEEEB] dark:bg-[#0A0B0C] select-none ${
        isPickingCompareOnMap ? 'cursor-crosshair' : ''
      }`}
    >
      {/* MapLibre Canvas Container */}
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Interactive Mode Banner when Picking Location B on Map */}
      {isPickingCompareOnMap && (
        <div
          role="status"
          className="popover-origin-tc absolute top-[74px] left-1/2 -translate-x-1/2 z-30 bg-indigo-600/95 backdrop-blur-2xl border border-indigo-400/30 text-white px-4 py-2 rounded-full shadow-2xl flex items-center gap-2.5 text-xs font-semibold"
        >
          <GitCompare className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Solishtirish uchun xaritadan B nuqtani bosing (Esc — bekor qilish)</span>
          <button
            type="button"
            aria-label="Xaritadan B nuqta tanlashni bekor qilish"
            onClick={() => setIsPickingCompareOnMap(false)}
            className="press-scale p-0.5 rounded-full bg-white/20 hover:bg-white/30 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Compact Floating Controls (Top-Left Layer Popover + Top-Right GPS/Zoom) */}
      <div className="md:hidden absolute top-[116px] left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto">
          <LayerControl placement="top-left-mobile" />
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleGeolocate}
            title="Mening joylashuvim (GPS)"
            aria-label="Mening joylashuvimni aniqlash (GPS)"
            className="press-scale w-[36px] h-[36px] rounded-full spatial-glass-island flex items-center justify-center text-[#0E9F6E] cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="spatial-glass-island h-[36px] p-0.5 rounded-full flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
              aria-label="Xaritani yaqinlashtirish"
              className="press-scale w-[30px] h-[30px] rounded-full flex items-center justify-center text-[#111312] dark:text-[#F5F7F6] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
              aria-label="Xaritani uzoqlashtirish"
              className="press-scale w-[30px] h-[30px] rounded-full flex items-center justify-center text-[#111312] dark:text-[#F5F7F6] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Glass Hover Tooltip */}
      {hoverInfo && hoverInfo.object && (
        <div
          className="apple-glass-dropdown absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full -mt-3 px-3.5 py-2.5 rounded-2xl text-xs text-[#111111] dark:text-[#FDFDFD] max-w-xs space-y-1"
          style={{ left: hoverInfo.x, top: hoverInfo.y }}
        >
          {hoverInfo.type === 'transit' ? (
            <div>
              <div className="flex items-center gap-1.5 font-semibold">
                <Train className="w-3.5 h-3.5 text-[#0E9F6E]" />
                <span>{hoverInfo.object.properties?.name}</span>
              </div>
              <div className="text-[10px] text-[#7A807C] dark:text-[#9CA3AF]">
                {hoverInfo.object.properties?.line_name || 'Tranzit bekati'}
              </div>
              <div className="flex items-center justify-between text-[10px] text-[#525854] dark:text-[#D1D5DB] font-mono tabular-nums mt-1 pt-1 border-t border-black/[0.06] dark:border-white/[0.07]">
                <span>
                  Oqim indeksi:{' '}
                  <strong className="text-[#0E9F6E]">
                    {hoverInfo.object.properties?.passenger_flow_score}/100
                  </strong>
                </span>
                {hoverInfo.distanceMeters !== undefined && (
                  <span className="font-bold ml-2">~{Math.round(hoverInfo.distanceMeters)}m</span>
                )}
              </div>
            </div>
          ) : hoverInfo.type === 'poi' ? (
            <div>
              <div className="flex items-center gap-1.5 font-semibold">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-500" />
                <span className="truncate">{hoverInfo.object.properties?.name}</span>
              </div>
              <div className="text-[10px] text-[#7A807C] dark:text-[#9CA3AF] capitalize flex items-center gap-2 mt-0.5">
                <span>Toifa: {hoverInfo.object.properties?.category}</span>
                {hoverInfo.object.properties?.brand && (
                  <span className="px-1.5 py-0.2 rounded bg-amber-500/10 border border-amber-500/25 font-mono text-[9px] text-amber-600 dark:text-amber-400">
                    {hoverInfo.object.properties?.brand}
                  </span>
                )}
              </div>
              {hoverInfo.distanceMeters !== undefined && (
                <div className="text-[10px] text-[#525854] dark:text-[#D1D5DB] font-mono tabular-nums mt-1 pt-1 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between">
                  <span>A nuqtadan masofa:</span>
                  <span className="font-bold">~{Math.round(hoverInfo.distanceMeters)} metr</span>
                </div>
              )}
            </div>
          ) : hoverInfo.type === 'hex' ? (
            <div>
              <div className="font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0E9F6E]" />
                <span>{hoverInfo.object.label || 'H3 Fazoviy Klaster'}</span>
              </div>
              <div className="text-[10px] text-[#525854] dark:text-[#D1D5DB] font-mono tabular-nums mt-0.5">
                Klaster MakonScore:{' '}
                <strong className="text-[#0E9F6E]">{hoverInfo.object.score}/100</strong>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Desktop Quiet Bottom-Left Spatial Dock (Apple Maps / Mapbox Studio Minimalism) */}
      <div className="hidden md:flex absolute bottom-4 left-4 z-20 flex-wrap items-center gap-2 max-w-[calc(100vw-480px)]">
        {/* Layer Popover Trigger */}
        <LayerControl placement="bottom-left" />

        {/* Compact Zoom + Compass + GPS Capsule */}
        <div className="spatial-glass-island h-[38px] p-1 rounded-full flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
            title="Yaqinlashtirish (+)"
            aria-label="Xaritani yaqinlashtirish"
            className="press-scale w-[30px] h-[30px] rounded-full flex items-center justify-center text-[#111312] dark:text-[#F5F7F6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
            title="Uzoqlashtirish (-)"
            aria-label="Xaritani uzoqlashtirish"
            className="press-scale w-[30px] h-[30px] rounded-full flex items-center justify-center text-[#111312] dark:text-[#F5F7F6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <div className="w-px h-4 bg-black/[0.08] dark:bg-white/[0.1] mx-0.5" />
          <button
            type="button"
            onClick={() =>
              mapRef.current?.easeTo({
                bearing: 0,
                pitch: pitchMode === '3d' ? 42 : 0,
                duration: 450,
              })
            }
            title="Shimolga tekislash"
            aria-label="Xaritani shimolga tekislash"
            className="press-scale w-[30px] h-[30px] rounded-full flex items-center justify-center text-[#5C635F] dark:text-[#9CA3AF] hover:text-[#0E9F6E] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleGeolocate}
            title="Mening joylashuvim (GPS)"
            aria-label="Mening joylashuvimni aniqlash (GPS)"
            className="press-scale w-[30px] h-[30px] rounded-full flex items-center justify-center text-[#0E9F6E] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentHistory.length > 0 && (
          <button
            type="button"
            onClick={goBackLocation}
            title="Oldingi ko'rilgan nuqtaga qaytish"
            aria-label="Oldingi nuqtaga qaytish"
            className="press-scale h-[38px] flex items-center gap-1.5 px-3 rounded-full spatial-glass-island text-[11px] font-semibold text-[#111312] dark:text-[#F5F7F6] hover:border-[#0E9F6E]/40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5 text-[#0E9F6E]" aria-hidden="true" />
            <span>Orqaga</span>
          </button>
        )}

        {showComparePinOnMap && abDistanceMeters !== null && (
          <div className="bg-indigo-600/90 backdrop-blur-2xl border border-indigo-400/30 text-white h-[38px] px-3.5 rounded-full text-[11px] font-mono tabular-nums flex items-center gap-2 shadow-lg">
            <span>
              A ↔ B masofa:{' '}
              <strong>
                {abDistanceMeters >= 1000
                  ? `${(abDistanceMeters / 1000).toFixed(2)} km`
                  : `${abDistanceMeters} m`}
              </strong>
            </span>
            <button
              type="button"
              onClick={swapCompareLocations}
              title="A va B nuqtalarni almashtirish"
              aria-label="A va B nuqtalarni almashtirish"
              className="press-scale p-1 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <ArrowLeftRight className="w-3 h-3" />
            </button>
          </div>
        )}

        {highlightedPoiCoords && (
          <div className="bg-amber-500/90 backdrop-blur-2xl border border-amber-300/30 text-white h-[38px] px-3.5 rounded-full text-[11px] font-medium flex items-center gap-2 shadow-lg">
            <span>Tanlangan obyekt: {highlightedPoiCoords.name}</span>
            <button
              type="button"
              aria-label="Obyekt fokusini yopish"
              onClick={() => setHighlightedPoiCoords(null)}
              className="press-scale p-1 rounded-full bg-white/20 hover:bg-white/30 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapView;
