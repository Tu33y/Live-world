import {
  GeoJsonLayer,
  ScatterplotLayer,
  PathLayer,
  IconLayer,
  TextLayer,
  PolygonLayer,
  ArcLayer,
} from '@deck.gl/layers';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import type { Layer } from '@deck.gl/core';
import type {
  MapLayers,
  Hotspot,
  NewsItem,
  InternetOutage,
  AisDisruptionEvent,
  AisDensityZone,
  CableAdvisory,
  RepairShip,
  SocialUnrestEvent,
  AIDataCenter,
  MilitaryFlight,
  MilitaryVessel,
  MilitaryFlightCluster,
  MilitaryVesselCluster,
  NaturalEvent,
  UcdpGeoEvent,
  MapProtestCluster,
  MapTechHQCluster,
  MapTechEventCluster,
  MapDatacenterCluster,
  CyberThreat,
  MilitaryBaseEnriched,
  GulfInvestment,
  PositiveGeoEvent,
  KindnessPoint,
  RenewableInstallation,
  SpeciesRecovery,
} from '@/types';
import type { MilitaryBaseCluster as ServerBaseCluster } from '@/services/military-bases';
import type { AirportDelayAlert } from '@/services/aviation';
import type { GpsJamHex } from '@/services/gps-interference';
import type { DisplacementFlow } from '@/services/displacement';
import type { ClimateAnomaly } from '@/services/climate';
import type { WeatherAlert } from '@/services/weather';
import {
  COLORS,
  MARKER_ICONS,
  BASES_ICON_MAPPING,
  NUCLEAR_ICON_MAPPING,
  DATACENTER_ICON_MAPPING,
  CONFLICT_ZONES_GEOJSON,
} from './MapConstants';
import { createEmptyGhost, createGhostLayer } from './LayerUtils';
import { getCurrentTheme } from '@/utils';
import {
  UNDERSEA_CABLES,
  PIPELINES,
  PIPELINE_COLORS,
  GAMMA_IRRADIATORS,
  SPACEPORTS,
  PORTS,
  STRATEGIC_WATERWAYS,
  ECONOMIC_CENTERS,
  STOCK_EXCHANGES,
  FINANCIAL_CENTERS,
  CENTRAL_BANKS,
  COMMODITY_HUBS,
  APT_GROUPS,
  CRITICAL_MINERALS,
  STARTUP_HUBS,
  ACCELERATORS,
  CLOUD_REGIONS,
  GULF_INVESTMENTS,
  SITE_VARIANT,
  NUCLEAR_FACILITIES,
  TECH_HQS,
  AI_DATA_CENTERS,
} from '@/config';
import { TRADE_ROUTES as TRADE_ROUTES_LIST, type TradeRouteSegment } from '@/config/trade-routes';
import { t } from '@/services/i18n';
import { hexToRgba } from '../popups/PopupUtils';

// --- Layer Factory Functions ---

export function createCablesLayer(highlightedCables: Set<string>, healthByCableId: Record<string, any>) {
  return new PathLayer({
    id: 'cables-layer',
    data: UNDERSEA_CABLES,
    getPath: (d) => d.points,
    getColor: (d) => {
      if (highlightedCables.has(d.id)) return COLORS.cableHighlight;
      const h = healthByCableId[d.id];
      if (h?.status === 'fault') return COLORS.cableFault;
      if (h?.status === 'degraded') return COLORS.cableDegraded;
      return COLORS.cable;
    },
    getWidth: (d) => {
      if (highlightedCables.has(d.id)) return 3;
      const h = healthByCableId[d.id];
      if (h?.status === 'fault') return 2.5;
      if (h?.status === 'degraded') return 2;
      return 1;
    },
    widthMinPixels: 1,
    widthMaxPixels: 5,
    pickable: true,
  });
}

export function createPipelinesLayer(highlightedPipelines: Set<string>) {
  return new PathLayer({
    id: 'pipelines-layer',
    data: PIPELINES,
    getPath: (d) => d.points,
    getColor: (d) => {
      if (highlightedPipelines.has(d.id)) {
        return [255, 100, 100, 200] as [number, number, number, number];
      }
      const colorKey = d.type as keyof typeof PIPELINE_COLORS;
      const hex = PIPELINE_COLORS[colorKey] || '#666666';
      return hexToRgba(hex, 150);
    },
    getWidth: (d) => highlightedPipelines.has(d.id) ? 3 : 1.5,
    widthMinPixels: 1,
    widthMaxPixels: 4,
    pickable: true,
  });
}

export function createConflictZonesLayer() {
  return new GeoJsonLayer({
    id: 'conflict-zones-layer',
    data: CONFLICT_ZONES_GEOJSON,
    filled: true,
    stroked: true,
    getFillColor: () => COLORS.conflict,
    getLineColor: () => getCurrentTheme() === 'light'
      ? [255, 0, 0, 120] as [number, number, number, number]
      : [255, 0, 0, 180] as [number, number, number, number],
    getLineWidth: 2,
    lineWidthMinPixels: 1,
    pickable: true,
  });
}

export function getBaseColor(type: string, a: number): [number, number, number, number] {
  switch (type) {
    case 'us-nato': return [68, 136, 255, a];
    case 'russia': return [255, 68, 68, a];
    case 'china': return [255, 136, 68, a];
    case 'uk': return [68, 170, 255, a];
    case 'france': return [0, 85, 164, a];
    case 'india': return [255, 153, 51, a];
    case 'japan': return [188, 0, 45, a];
    default: return [136, 136, 136, a];
  }
}

export function createBasesLayer(data: MilitaryBaseEnriched[], highlightedBases: Set<string>, zoom: number) {
  const alphaScale = Math.min(1, (zoom - 2.5) / 2.5);
  const a = Math.round(160 * Math.max(0.3, alphaScale));

  return new IconLayer({
    id: 'bases-layer',
    data,
    getPosition: (d) => [d.lon, d.lat],
    getIcon: () => 'triangleUp',
    iconAtlas: MARKER_ICONS.triangleUp,
    iconMapping: BASES_ICON_MAPPING,
    getSize: (d) => highlightedBases.has(d.id) ? 16 : 11,
    getColor: (d) => {
      if (highlightedBases.has(d.id)) {
        return [255, 100, 100, 220] as [number, number, number, number];
      }
      return getBaseColor(d.type, a);
    },
    sizeScale: 1,
    sizeMinPixels: 6,
    sizeMaxPixels: 16,
    pickable: true,
  });
}

export function createBasesClusterLayer(clusters: ServerBaseCluster[], zoom: number) {
  if (clusters.length === 0) return [];
  const alphaScale = Math.min(1, (zoom - 2.5) / 2.5);
  const a = Math.round(180 * Math.max(0.3, alphaScale));

  const scatterLayer = new ScatterplotLayer<ServerBaseCluster>({
    id: 'bases-cluster-layer',
    data: clusters,
    getPosition: (d) => [d.longitude, d.latitude],
    getRadius: (d) => Math.max(8000, Math.log2(d.count) * 6000),
    getFillColor: (d) => getBaseColor(d.dominantType, a),
    radiusMinPixels: 10,
    radiusMaxPixels: 40,
    pickable: true,
  });

  const textLayer = new TextLayer<ServerBaseCluster>({
    id: 'bases-cluster-text',
    data: clusters,
    getPosition: (d) => [d.longitude, d.latitude],
    getText: (d) => String(d.count),
    getSize: 12,
    getColor: [255, 255, 255, 220],
    fontWeight: 'bold',
    getTextAnchor: 'middle',
    getAlignmentBaseline: 'center',
  });

  return [scatterLayer, textLayer];
}

export function createNuclearLayer(highlightedNuclear: Set<string>) {
  const data = NUCLEAR_FACILITIES.filter(f => f.status !== 'decommissioned');
  return new IconLayer({
    id: 'nuclear-layer',
    data,
    getPosition: (d) => [d.lon, d.lat],
    getIcon: () => 'hexagon',
    iconAtlas: MARKER_ICONS.hexagon,
    iconMapping: NUCLEAR_ICON_MAPPING,
    getSize: (d) => highlightedNuclear.has(d.id) ? 15 : 11,
    getColor: (d) => {
      if (highlightedNuclear.has(d.id)) {
        return [255, 100, 100, 220] as [number, number, number, number];
      }
      if (d.status === 'contested') {
        return [255, 50, 50, 200] as [number, number, number, number];
      }
      return [255, 220, 0, 200] as [number, number, number, number];
    },
    sizeScale: 1,
    sizeMinPixels: 6,
    sizeMaxPixels: 15,
    pickable: true,
  });
}

export function createIrradiatorsLayer() {
  return new ScatterplotLayer({
    id: 'irradiators-layer',
    data: GAMMA_IRRADIATORS,
    getPosition: (d) => [d.lon, d.lat],
    getRadius: 6000,
    getFillColor: [255, 100, 255, 180] as [number, number, number, number],
    radiusMinPixels: 4,
    radiusMaxPixels: 10,
    pickable: true,
  });
}

export function createSpaceportsLayer() {
  return new ScatterplotLayer({
    id: 'spaceports-layer',
    data: SPACEPORTS,
    getPosition: (d) => [d.lon, d.lat],
    getRadius: 10000,
    getFillColor: [200, 100, 255, 200] as [number, number, number, number],
    radiusMinPixels: 5,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createDatacentersLayer(highlightedDC: Set<string>) {
  const data = AI_DATA_CENTERS.filter(dc => dc.status !== 'decommissioned');
  return new IconLayer({
    id: 'datacenters-layer',
    data,
    getPosition: (d) => [d.lon, d.lat],
    getIcon: () => 'square',
    iconAtlas: MARKER_ICONS.square,
    iconMapping: DATACENTER_ICON_MAPPING,
    getSize: (d) => highlightedDC.has(d.id) ? 14 : 10,
    getColor: (d) => {
      if (highlightedDC.has(d.id)) {
        return [255, 100, 100, 200] as [number, number, number, number];
      }
      if (d.status === 'planned') {
        return [136, 68, 255, 100] as [number, number, number, number];
      }
      return [136, 68, 255, 140] as [number, number, number, number];
    },
    sizeScale: 1,
    sizeMinPixels: 6,
    sizeMaxPixels: 14,
    pickable: true,
  });
}

export function createDatacenterClusterLayers(clusters: MapDatacenterCluster[], zoom: number) {
  const layers: Layer[] = [];

  layers.push(new ScatterplotLayer<MapDatacenterCluster>({
    id: 'datacenter-clusters-layer',
    data: clusters,
    getPosition: d => [d.lon, d.lat],
    getRadius: d => 15000 + d.count * 2000,
    radiusMinPixels: 6,
    radiusMaxPixels: 20,
    getFillColor: d => {
      if (d.majorityExisting) return [160, 80, 255, 180] as [number, number, number, number];
      return [80, 160, 255, 180] as [number, number, number, number];
    },
    pickable: true,
    updateTriggers: { getRadius: zoom },
  }));

  const multiClusters = clusters.filter(c => c.count > 1);
  if (multiClusters.length > 0) {
    layers.push(new TextLayer<MapDatacenterCluster>({
      id: 'datacenter-clusters-badge',
      data: multiClusters,
      getText: d => String(d.count),
      getPosition: d => [d.lon, d.lat],
      background: true,
      getBackgroundColor: [0, 0, 0, 180],
      backgroundPadding: [4, 2, 4, 2],
      getColor: [255, 255, 255, 255],
      getSize: 12,
      getPixelOffset: [0, -14],
      pickable: false,
      fontWeight: 700,
    }));
  }

  return layers;
}

export function createHotspotsLayers(hotspots: Hotspot[], pulseTime: number, zoom: number) {
  const zoomScale = Math.min(1, (zoom - 1) / 3);
  const maxPx = 6 + Math.round(14 * zoomScale);
  const baseOpacity = zoom < 2.5 ? 0.5 : zoom < 4 ? 0.7 : 1.0;
  const layers: Layer[] = [];

  layers.push(new ScatterplotLayer({
    id: 'hotspots-layer',
    data: hotspots,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => {
      const score = d.escalationScore || 1;
      return 10000 + score * 5000;
    },
    getFillColor: (d: any) => {
      const score = d.escalationScore || 1;
      const a = Math.round((score >= 4 ? 200 : score >= 2 ? 200 : 180) * baseOpacity);
      if (score >= 4) return [255, 68, 68, a] as [number, number, number, number];
      if (score >= 2) return [255, 165, 0, a] as [number, number, number, number];
      return [255, 255, 0, a] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: maxPx,
    pickable: true,
    stroked: true,
    getLineColor: (d: any) =>
      d.hasBreaking ? [255, 255, 255, 255] as [number, number, number, number] : [0, 0, 0, 0] as [number, number, number, number],
    lineWidthMinPixels: 2,
  }));

  const highHotspots = hotspots.filter((h: any) => h.level === 'high' || h.hasBreaking);
  if (highHotspots.length > 0) {
    const pulse = 1.0 + 0.8 * (0.5 + 0.5 * Math.sin((pulseTime || Date.now()) / 400));
    layers.push(new ScatterplotLayer({
      id: 'hotspots-pulse',
      data: highHotspots,
      getPosition: (d: any) => [d.lon, d.lat],
      getRadius: (d: any) => {
        const score = d.escalationScore || 1;
        return 10000 + score * 5000;
      },
      radiusScale: pulse,
      radiusMinPixels: 6,
      radiusMaxPixels: 30,
      stroked: true,
      filled: false,
      getLineColor: (d: any) => {
        const a = Math.round(120 * baseOpacity);
        return d.hasBreaking ? [255, 50, 50, a] as [number, number, number, number] : [255, 165, 0, a] as [number, number, number, number];
      },
      lineWidthMinPixels: 1.5,
      pickable: false,
      updateTriggers: { radiusScale: pulseTime },
    }));
  }

  return layers;
}

export function createEarthquakesLayer(earthquakes: Earthquake[]) {
  return new ScatterplotLayer({
    id: 'earthquakes-layer',
    data: earthquakes,
    getPosition: (d: Earthquake) => [d.location?.longitude ?? 0, d.location?.latitude ?? 0],
    getRadius: (d: Earthquake) => Math.pow(2, d.magnitude) * 1000,
    getFillColor: (d: Earthquake) => {
      const mag = d.magnitude;
      if (mag >= 6) return [255, 0, 0, 200] as [number, number, number, number];
      if (mag >= 5) return [255, 100, 0, 200] as [number, number, number, number];
      return COLORS.earthquake;
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 30,
    pickable: true,
  });
}

export function createNaturalEventsLayer(events: NaturalEvent[]) {
  return new ScatterplotLayer({
    id: 'natural-events-layer',
    data: events,
    getPosition: (d: NaturalEvent) => [d.lon, d.lat],
    getRadius: (d: NaturalEvent) => d.title.startsWith('🔴') ? 20000 : d.title.startsWith('🟠') ? 15000 : 8000,
    getFillColor: (d: NaturalEvent) => {
      if (d.title.startsWith('🔴')) return [255, 0, 0, 220] as [number, number, number, number];
      if (d.title.startsWith('🟠')) return [255, 140, 0, 200] as [number, number, number, number];
      return [255, 150, 50, 180] as [number, number, number, number];
    },
    radiusMinPixels: 5,
    radiusMaxPixels: 18,
    pickable: true,
  });
}

export function createFiresLayer(fires: any[]) {
  return new ScatterplotLayer({
    id: 'fires-layer',
    data: fires,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => Math.min(d.frp * 200, 30000) || 5000,
    getFillColor: (d: any) => {
      if (d.brightness > 400) return [255, 30, 0, 220] as [number, number, number, number];
      if (d.brightness > 350) return [255, 140, 0, 200] as [number, number, number, number];
      return [255, 220, 50, 180] as [number, number, number, number];
    },
    radiusMinPixels: 3,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createIranEventsLayer(events: any[]) {
  return new ScatterplotLayer({
    id: 'iran-events-layer',
    data: events,
    getPosition: (d: any) => [d.longitude, d.latitude],
    getRadius: (d: any) => d.severity === 'high' ? 20000 : d.severity === 'medium' ? 15000 : 10000,
    getFillColor: (d: any) => {
      if (d.category === 'military') return [255, 50, 50, 220] as [number, number, number, number];
      if (d.category === 'politics' || d.category === 'diplomacy') return [255, 165, 0, 200] as [number, number, number, number];
      return [255, 255, 0, 180] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 16,
    pickable: true,
  });
}

export function createWeatherLayer(alerts: WeatherAlert[]) {
  const alertsWithCoords = alerts.filter(a => a.centroid && a.centroid.length === 2);
  return new ScatterplotLayer({
    id: 'weather-layer',
    data: alertsWithCoords,
    getPosition: (d: WeatherAlert) => d.centroid as [number, number],
    getRadius: 25000,
    getFillColor: (d: WeatherAlert) => {
      if (d.severity === 'Extreme') return [255, 0, 0, 200] as [number, number, number, number];
      if (d.severity === 'Severe') return [255, 100, 0, 180] as [number, number, number, number];
      if (d.severity === 'Moderate') return [255, 170, 0, 160] as [number, number, number, number];
      return COLORS.weather;
    },
    radiusMinPixels: 8,
    radiusMaxPixels: 20,
    pickable: true,
  });
}

export function createOutagesLayer(outages: InternetOutage[]) {
  return new ScatterplotLayer({
    id: 'outages-layer',
    data: outages,
    getPosition: (d: InternetOutage) => [d.lon, d.lat],
    getRadius: 20000,
    getFillColor: COLORS.outage,
    radiusMinPixels: 6,
    radiusMaxPixels: 18,
    pickable: true,
  });
}

export function createCyberThreatsLayer(threats: CyberThreat[]) {
  return new ScatterplotLayer<CyberThreat>({
    id: 'cyber-threats-layer',
    data: threats,
    getPosition: (d) => [d.lon, d.lat],
    getRadius: (d) => {
      switch (d.severity) {
        case 'critical': return 22000;
        case 'high': return 17000;
        case 'medium': return 13000;
        default: return 9000;
      }
    },
    getFillColor: (d) => {
      switch (d.severity) {
        case 'critical': return [255, 61, 0, 225] as [number, number, number, number];
        case 'high': return [255, 102, 0, 205] as [number, number, number, number];
        case 'medium': return [255, 176, 0, 185] as [number, number, number, number];
        default: return [255, 235, 59, 170] as [number, number, number, number];
      }
    },
    radiusMinPixels: 6,
    radiusMaxPixels: 18,
    pickable: true,
    stroked: true,
    getLineColor: [255, 255, 255, 160] as [number, number, number, number],
    lineWidthMinPixels: 1,
  });
}

export function createAisDensityLayer(aisDensity: AisDensityZone[]) {
  return new ScatterplotLayer({
    id: 'ais-density-layer',
    data: aisDensity,
    getPosition: (d: AisDensityZone) => [d.lon, d.lat],
    getRadius: (d: AisDensityZone) => 4000 + d.intensity * 8000,
    getFillColor: (d: AisDensityZone) => {
      const intensity = Math.min(Math.max(d.intensity, 0.15), 1);
      const isCongested = (d.deltaPct || 0) >= 15;
      const alpha = Math.round(40 + intensity * 160);
      if (isCongested) {
        return [255, 183, 3, alpha] as [number, number, number, number];
      }
      return [0, 209, 255, alpha] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createGpsJammingLayer(gpsJammingHexes: GpsJamHex[]) {
  return new ScatterplotLayer({
    id: 'gps-jamming-layer',
    data: gpsJammingHexes,
    getPosition: (d: GpsJamHex) => [d.lon, d.lat],
    getRadius: (d: GpsJamHex) => d.level === 'high' ? 15000 : 10000,
    getFillColor: (d: GpsJamHex) => {
      if (d.level === 'high') return [255, 80, 80, 200] as [number, number, number, number];
      return [255, 180, 50, 180] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 14,
    pickable: true,
    stroked: true,
    getLineColor: [255, 255, 255, 100] as [number, number, number, number],
    lineWidthMinPixels: 1,
  });
}

export function createAisDisruptionsLayer(aisDisruptions: AisDisruptionEvent[]) {
  return new ScatterplotLayer({
    id: 'ais-disruptions-layer',
    data: aisDisruptions,
    getPosition: (d: AisDisruptionEvent) => [d.lon, d.lat],
    getRadius: 12000,
    getFillColor: (d: AisDisruptionEvent) => {
      if (d.severity === 'high' || d.type === 'spoofing') {
        return [255, 50, 50, 220] as [number, number, number, number];
      }
      if (d.severity === 'medium') {
        return [255, 150, 0, 200] as [number, number, number, number];
      }
      return [255, 200, 100, 180] as [number, number, number, number];
    },
    radiusMinPixels: 6,
    radiusMaxPixels: 14,
    pickable: true,
    stroked: true,
    getLineColor: [255, 255, 255, 150] as [number, number, number, number],
    lineWidthMinPixels: 1,
  });
}

export function createPortsLayer() {
  return new ScatterplotLayer({
    id: 'ports-layer',
    data: PORTS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 6000,
    getFillColor: (d: any) => {
      switch (d.type) {
        case 'naval': return [100, 150, 255, 200] as [number, number, number, number];
        case 'oil': return [255, 140, 0, 200] as [number, number, number, number];
        case 'lng': return [255, 200, 50, 200] as [number, number, number, number];
        case 'container': return [0, 200, 255, 180] as [number, number, number, number];
        case 'mixed': return [150, 200, 150, 180] as [number, number, number, number];
        case 'bulk': return [180, 150, 120, 180] as [number, number, number, number];
        default: return [0, 200, 255, 160] as [number, number, number, number];
      }
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 10,
    pickable: true,
  });
}

export function createCableAdvisoriesLayer(advisories: CableAdvisory[]) {
  return new ScatterplotLayer({
    id: 'cable-advisories-layer',
    data: advisories,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 10000,
    getFillColor: (d: any) => {
      if (d.severity === 'fault') {
        return [255, 50, 50, 220] as [number, number, number, number];
      }
      return [255, 200, 0, 200] as [number, number, number, number];
    },
    radiusMinPixels: 5,
    radiusMaxPixels: 12,
    pickable: true,
    stroked: true,
    getLineColor: [0, 200, 255, 200] as [number, number, number, number],
    lineWidthMinPixels: 2,
  });
}

export function createRepairShipsLayer(repairShips: RepairShip[]) {
  return new ScatterplotLayer({
    id: 'repair-ships-layer',
    data: repairShips,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 8000,
    getFillColor: [0, 255, 200, 200] as [number, number, number, number],
    radiusMinPixels: 4,
    radiusMaxPixels: 10,
    pickable: true,
  });
}

export function createFlightDelaysLayer(delays: AirportDelayAlert[]) {
  return new ScatterplotLayer({
    id: 'flight-delays-layer',
    data: delays,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => {
      if (d.severity === 'severe') return 15000;
      if (d.severity === 'major') return 12000;
      if (d.severity === 'moderate') return 10000;
      return 8000;
    },
    getFillColor: (d: any) => {
      if (d.severity === 'severe') return [255, 50, 50, 200] as [number, number, number, number];
      if (d.severity === 'major') return [255, 150, 0, 200] as [number, number, number, number];
      if (d.severity === 'moderate') return [255, 200, 100, 180] as [number, number, number, number];
      return [180, 180, 180, 150] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 15,
    pickable: true,
  });
}

export function createProtestClusterLayers(clusters: MapProtestCluster[], pulseTime: number, zoom: number) {
  const layers: Layer[] = [];

  layers.push(new ScatterplotLayer<MapProtestCluster>({
    id: 'protest-clusters-layer',
    data: clusters,
    getPosition: d => [d.lon, d.lat],
    getRadius: d => 15000 + d.count * 2000,
    radiusMinPixels: 6,
    radiusMaxPixels: 22,
    getFillColor: d => {
      if (d.hasRiot) return [220, 40, 40, 200] as [number, number, number, number];
      if (d.maxSeverity === 'high') return [255, 80, 60, 180] as [number, number, number, number];
      if (d.maxSeverity === 'medium') return [255, 160, 40, 160] as [number, number, number, number];
      return [255, 220, 80, 140] as [number, number, number, number];
    },
    pickable: true,
    updateTriggers: { getRadius: zoom, getFillColor: zoom },
  }));

  const multiClusters = clusters.filter(c => c.count > 1);
  if (multiClusters.length > 0) {
    layers.push(new TextLayer<MapProtestCluster>({
      id: 'protest-clusters-badge',
      data: multiClusters,
      getText: d => String(d.count),
      getPosition: d => [d.lon, d.lat],
      background: true,
      getBackgroundColor: [0, 0, 0, 180],
      backgroundPadding: [4, 2, 4, 2],
      getColor: [255, 255, 255, 255],
      getSize: 12,
      getPixelOffset: [0, -14],
      pickable: false,
      fontWeight: 700,
    }));
  }

  const pulseClusters = clusters.filter(c => c.maxSeverity === 'high' || c.hasRiot);
  if (pulseClusters.length > 0) {
    const pulse = 1.0 + 0.8 * (0.5 + 0.5 * Math.sin((pulseTime || Date.now()) / 400));
    layers.push(new ScatterplotLayer<MapProtestCluster>({
      id: 'protest-clusters-pulse',
      data: pulseClusters,
      getPosition: d => [d.lon, d.lat],
      getRadius: d => 15000 + d.count * 2000,
      radiusScale: pulse,
      radiusMinPixels: 8,
      radiusMaxPixels: 30,
      stroked: true,
      filled: false,
      getLineColor: d => d.hasRiot ? [220, 40, 40, 120] as [number, number, number, number] : [255, 80, 60, 100] as [number, number, number, number],
      lineWidthMinPixels: 1.5,
      pickable: false,
      updateTriggers: { radiusScale: pulseTime },
    }));
  }

  return layers;
}

export function createMilitaryVesselsLayer(vessels: MilitaryVessel[]) {
  return new ScatterplotLayer({
    id: 'military-vessels-layer',
    data: vessels,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 6000,
    getFillColor: (d: any) => {
      if (d.usniSource) return [255, 160, 60, 160] as [number, number, number, number];
      return COLORS.vesselMilitary;
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 10,
    pickable: true,
    stroked: true,
    getLineColor: (d: any) => {
      if (d.usniSource) return [255, 180, 80, 200] as [number, number, number, number];
      return [0, 0, 0, 0] as [number, number, number, number];
    },
    lineWidthMinPixels: 2,
  });
}

export function createMilitaryVesselClustersLayer(clusters: MilitaryVesselCluster[]) {
  return new ScatterplotLayer({
    id: 'military-vessel-clusters-layer',
    data: clusters,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => 15000 + (d.vesselCount || 1) * 3000,
    getFillColor: (d: any) => {
      const activity = d.activityType || 'unknown';
      if (activity === 'exercise' || activity === 'deployment') return [255, 100, 100, 200] as [number, number, number, number];
      if (activity === 'transit') return [255, 180, 100, 180] as [number, number, number, number];
      return [200, 150, 150, 160] as [number, number, number, number];
    },
    radiusMinPixels: 8,
    radiusMaxPixels: 25,
    pickable: true,
  });
}

export function createMilitaryFlightsLayer(flights: MilitaryFlight[]) {
  return new ScatterplotLayer({
    id: 'military-flights-layer',
    data: flights,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 8000,
    getFillColor: COLORS.flightMilitary,
    radiusMinPixels: 4,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createMilitaryFlightClustersLayer(clusters: MilitaryFlightCluster[]) {
  return new ScatterplotLayer({
    id: 'military-flight-clusters-layer',
    data: clusters,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => 15000 + (d.flightCount || 1) * 3000,
    getFillColor: (d: any) => {
      const activity = d.activityType || 'unknown';
      if (activity === 'exercise' || activity === 'patrol') return [100, 150, 255, 200] as [number, number, number, number];
      if (activity === 'transport') return [255, 200, 100, 180] as [number, number, number, number];
      return [150, 150, 200, 160] as [number, number, number, number];
    },
    radiusMinPixels: 8,
    radiusMaxPixels: 25,
    pickable: true,
  });
}

export function createWaterwaysLayer() {
  return new ScatterplotLayer({
    id: 'waterways-layer',
    data: STRATEGIC_WATERWAYS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 10000,
    getFillColor: [100, 150, 255, 180] as [number, number, number, number],
    radiusMinPixels: 5,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createEconomicCentersLayer() {
  return new ScatterplotLayer({
    id: 'economic-centers-layer',
    data: ECONOMIC_CENTERS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 8000,
    getFillColor: [255, 215, 0, 180] as [number, number, number, number],
    radiusMinPixels: 4,
    radiusMaxPixels: 10,
    pickable: true,
  });
}

export function createStockExchangesLayer() {
  return new ScatterplotLayer({
    id: 'stock-exchanges-layer',
    data: STOCK_EXCHANGES,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => d.tier === 'mega' ? 18000 : d.tier === 'major' ? 14000 : 11000,
    getFillColor: (d: any) => {
      if (d.tier === 'mega') return [255, 215, 80, 220] as [number, number, number, number];
      if (d.tier === 'major') return COLORS.stockExchange;
      return [140, 210, 255, 190] as [number, number, number, number];
    },
    radiusMinPixels: 5,
    radiusMaxPixels: 14,
    pickable: true,
  });
}

export function createFinancialCentersLayer() {
  return new ScatterplotLayer({
    id: 'financial-centers-layer',
    data: FINANCIAL_CENTERS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => d.type === 'global' ? 17000 : d.type === 'regional' ? 13000 : 10000,
    getFillColor: (d: any) => {
      if (d.type === 'global') return COLORS.financialCenter;
      if (d.type === 'regional') return [0, 190, 130, 185] as [number, number, number, number];
      return [0, 150, 110, 165] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createCentralBanksLayer() {
  return new ScatterplotLayer({
    id: 'central-banks-layer',
    data: CENTRAL_BANKS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => d.type === 'major' ? 15000 : d.type === 'supranational' ? 17000 : 12000,
    getFillColor: (d: any) => {
      if (d.type === 'major') return COLORS.centralBank;
      if (d.type === 'supranational') return [255, 235, 140, 220] as [number, number, number, number];
      return [235, 180, 80, 185] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createCommodityHubsLayer() {
  return new ScatterplotLayer({
    id: 'commodity-hubs-layer',
    data: COMMODITY_HUBS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: (d: any) => d.type === 'exchange' ? 14000 : d.type === 'port' ? 12000 : 10000,
    getFillColor: (d: any) => {
      if (d.type === 'exchange') return COLORS.commodityHub;
      if (d.type === 'port') return [80, 170, 255, 190] as [number, number, number, number];
      return [255, 110, 80, 185] as [number, number, number, number];
    },
    radiusMinPixels: 4,
    radiusMaxPixels: 11,
    pickable: true,
  });
}

export function createMineralsLayer() {
  return new ScatterplotLayer({
    id: 'minerals-layer',
    data: CRITICAL_MINERALS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 8000,
    getFillColor: (d: any) => {
      switch (d.mineral) {
        case 'Lithium': return [0, 200, 255, 200] as [number, number, number, number];
        case 'Cobalt': return [100, 100, 255, 200] as [number, number, number, number];
        case 'Rare Earths': return [255, 100, 200, 200] as [number, number, number, number];
        case 'Nickel': return [100, 255, 100, 200] as [number, number, number, number];
        default: return [200, 200, 200, 200] as [number, number, number, number];
      }
    },
    radiusMinPixels: 5,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createAPTGroupsLayer() {
  return new ScatterplotLayer({
    id: 'apt-groups-layer',
    data: APT_GROUPS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 6000,
    getFillColor: [255, 140, 0, 140] as [number, number, number, number],
    radiusMinPixels: 4,
    radiusMaxPixels: 8,
    pickable: true,
    stroked: false,
  });
}

export function createUcdpEventsLayer(events: UcdpGeoEvent[]) {
  return new ScatterplotLayer<UcdpGeoEvent>({
    id: 'ucdp-events-layer',
    data: events,
    getPosition: (d) => [d.longitude, d.latitude],
    getRadius: (d) => Math.max(4000, Math.sqrt(d.deaths_best || 1) * 3000),
    getFillColor: (d) => {
      switch (d.type_of_violence) {
        case 'state-based': return COLORS.ucdpStateBased;
        case 'non-state': return COLORS.ucdpNonState;
        case 'one-sided': return COLORS.ucdpOneSided;
        default: return COLORS.ucdpStateBased;
      }
    },
    radiusMinPixels: 3,
    radiusMaxPixels: 20,
    pickable: false,
  });
}

export function createDisplacementArcsLayer(flows: DisplacementFlow[]) {
  const withCoords = flows.filter(f => f.originLat != null && f.asylumLat != null);
  const top50 = withCoords.slice(0, 50);
  const maxCount = Math.max(1, ...top50.map(f => f.refugees));
  return new ArcLayer<DisplacementFlow>({
    id: 'displacement-arcs-layer',
    data: top50,
    getSourcePosition: (d) => [d.originLon!, d.originLat!],
    getTargetPosition: (d) => [d.asylumLon!, d.asylumLat!],
    getSourceColor: getCurrentTheme() === 'light' ? [50, 80, 180, 220] : [100, 150, 255, 180],
    getTargetColor: getCurrentTheme() === 'light' ? [20, 150, 100, 220] : [100, 255, 200, 180],
    getWidth: (d) => Math.max(1, (d.refugees / maxCount) * 8),
    widthMinPixels: 1,
    widthMaxPixels: 8,
    pickable: false,
  });
}

export function createClimateHeatmapLayer(anomalies: ClimateAnomaly[]) {
  return new HeatmapLayer<ClimateAnomaly>({
    id: 'climate-heatmap-layer',
    data: anomalies,
    getPosition: (d) => [d.lon, d.lat],
    getWeight: (d) => Math.abs(d.tempDelta) + Math.abs(d.precipDelta) * 0.1,
    radiusPixels: 40,
    intensity: 0.6,
    threshold: 0.15,
    opacity: 0.45,
    colorRange: [
      [68, 136, 255],
      [100, 200, 255],
      [255, 255, 100],
      [255, 200, 50],
      [255, 100, 50],
      [255, 50, 50],
    ],
    pickable: false,
  });
}

export function createTradeRoutesLayer(tradeRouteSegments: TradeRouteSegment[]) {
  const active: [number, number, number, number] = getCurrentTheme() === 'light' ? [30, 100, 180, 200] : [100, 200, 255, 160];
  const disrupted: [number, number, number, number] = getCurrentTheme() === 'light' ? [200, 40, 40, 220] : [255, 80, 80, 200];
  const highRisk: [number, number, number, number] = getCurrentTheme() === 'light' ? [200, 140, 20, 200] : [255, 180, 50, 180];
  const colorFor = (status: string): [number, number, number, number] =>
    status === 'disrupted' ? disrupted : status === 'high_risk' ? highRisk : active;

  return new ArcLayer<TradeRouteSegment>({
    id: 'trade-routes-layer',
    data: tradeRouteSegments,
    getSourcePosition: (d) => d.sourcePosition,
    getTargetPosition: (d) => d.targetPosition,
    getSourceColor: (d) => colorFor(d.status),
    getTargetColor: (d) => colorFor(d.status),
    getWidth: (d) => d.category === 'energy' ? 3 : 2,
    widthMinPixels: 1,
    widthMaxPixels: 6,
    greatCircle: true,
    pickable: false,
  });
}

export function createTradeChokepointsLayer(tradeRouteSegments: TradeRouteSegment[]) {
  const routeWaypointIds = new Set<string>();
  for (const seg of tradeRouteSegments) {
    const route = TRADE_ROUTES_LIST.find(r => r.id === seg.routeId);
    if (route) for (const wp of route.waypoints) routeWaypointIds.add(wp);
  }
  const chokepoints = STRATEGIC_WATERWAYS.filter(w => routeWaypointIds.has(w.id));
  const isLight = getCurrentTheme() === 'light';

  return new ScatterplotLayer({
    id: 'trade-chokepoints-layer',
    data: chokepoints,
    getPosition: (d: { lon: number; lat: number }) => [d.lon, d.lat],
    getFillColor: isLight ? [200, 140, 20, 200] : [255, 180, 50, 180],
    getLineColor: isLight ? [100, 70, 10, 255] : [255, 220, 120, 255],
    getRadius: 30000,
    stroked: true,
    lineWidthMinPixels: 1,
    radiusMinPixels: 4,
    radiusMaxPixels: 12,
    pickable: false,
  });
}

export function createStartupHubsLayer() {
  return new ScatterplotLayer({
    id: 'startup-hubs-layer',
    data: STARTUP_HUBS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 10000,
    getFillColor: COLORS.startupHub,
    radiusMinPixels: 5,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createTechHQClusterLayers(clusters: MapTechHQCluster[], pulseTime: number, zoom: number) {
  const layers: Layer[] = [];

  layers.push(new ScatterplotLayer<MapTechHQCluster>({
    id: 'tech-hq-clusters-layer',
    data: clusters,
    getPosition: d => [d.lon, d.lat],
    getRadius: d => 10000 + d.count * 1500,
    radiusMinPixels: 5,
    radiusMaxPixels: 18,
    getFillColor: d => {
      if (d.primaryType === 'faang') return [0, 220, 120, 200] as [number, number, number, number];
      if (d.primaryType === 'unicorn') return [255, 100, 200, 180] as [number, number, number, number];
      return [80, 160, 255, 180] as [number, number, number, number];
    },
    pickable: true,
    updateTriggers: { getRadius: zoom },
  }));

  const multiClusters = clusters.filter(c => c.count > 1);
  if (multiClusters.length > 0) {
    layers.push(new TextLayer<MapTechHQCluster>({
      id: 'tech-hq-clusters-badge',
      data: multiClusters,
      getText: d => String(d.count),
      getPosition: d => [d.lon, d.lat],
      background: true,
      getBackgroundColor: [0, 0, 0, 180],
      backgroundPadding: [4, 2, 4, 2],
      getColor: [255, 255, 255, 255],
      getSize: 12,
      getPixelOffset: [0, -14],
      pickable: false,
      fontWeight: 700,
    }));
  }

  if (zoom >= 3) {
    const singles = clusters.filter(c => c.count === 1);
    if (singles.length > 0) {
      layers.push(new TextLayer<MapTechHQCluster>({
        id: 'tech-hq-clusters-label',
        data: singles,
        getText: d => d.items[0]?.company ?? '',
        getPosition: d => [d.lon, d.lat],
        getSize: 11,
        getColor: [220, 220, 220, 200],
        getPixelOffset: [0, 12],
        pickable: false,
      }));
    }
  }

  return layers;
}

export function createAcceleratorsLayer() {
  return new ScatterplotLayer({
    id: 'accelerators-layer',
    data: ACCELERATORS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 6000,
    getFillColor: COLORS.accelerator,
    radiusMinPixels: 3,
    radiusMaxPixels: 8,
    pickable: true,
  });
}

export function createCloudRegionsLayer() {
  return new ScatterplotLayer({
    id: 'cloud-regions-layer',
    data: CLOUD_REGIONS,
    getPosition: (d: any) => [d.lon, d.lat],
    getRadius: 12000,
    getFillColor: COLORS.cloudRegion,
    radiusMinPixels: 4,
    radiusMaxPixels: 12,
    pickable: true,
  });
}

export function createTechEventClusterLayers(clusters: MapTechEventCluster[], pulseTime: number, zoom: number) {
  const layers: Layer[] = [];

  layers.push(new ScatterplotLayer<MapTechEventCluster>({
    id: 'tech-event-clusters-layer',
    data: clusters,
    getPosition: d => [d.lon, d.lat],
    getRadius: d => 10000 + d.count * 1500,
    radiusMinPixels: 5,
    radiusMaxPixels: 18,
    getFillColor: d => {
      if (d.soonestDaysUntil <= 14) return [255, 220, 50, 200] as [number, number, number, number];
      return [80, 140, 255, 180] as [number, number, number, number];
    },
    pickable: true,
    updateTriggers: { getRadius: zoom },
  }));

  const multiClusters = clusters.filter(c => c.count > 1);
  if (multiClusters.length > 0) {
    layers.push(new TextLayer<MapTechEventCluster>({
      id: 'tech-event-clusters-badge',
      data: multiClusters,
      getText: d => String(d.count),
      getPosition: d => [d.lon, d.lat],
      background: true,
      getBackgroundColor: [0, 0, 0, 180],
      backgroundPadding: [4, 2, 4, 2],
      getColor: [255, 255, 255, 255],
      getSize: 12,
      getPixelOffset: [0, -14],
      pickable: false,
      fontWeight: 700,
    }));
  }

  return layers;
}

export function createGulfInvestmentsLayer() {
  return new ScatterplotLayer<GulfInvestment>({
    id: 'gulf-investments-layer',
    data: GULF_INVESTMENTS,
    getPosition: (d: GulfInvestment) => [d.lon, d.lat],
    getRadius: (d: GulfInvestment) => {
      if (!d.investmentUSD) return 20000;
      if (d.investmentUSD >= 50000) return 70000;
      if (d.investmentUSD >= 10000) return 55000;
      if (d.investmentUSD >= 1000) return 40000;
      return 25000;
    },
    getFillColor: (d: GulfInvestment) =>
      d.investingCountry === 'SA' ? COLORS.gulfInvestmentSA : COLORS.gulfInvestmentUAE,
    getLineColor: [255, 255, 255, 80] as [number, number, number, number],
    lineWidthMinPixels: 1,
    radiusMinPixels: 5,
    radiusMaxPixels: 28,
    pickable: true,
  });
}

export function createPositiveEventsLayers(positiveEvents: PositiveGeoEvent[], pulseTime: number) {
  const layers: Layer[] = [];

  const getCategoryColor = (category: string): [number, number, number, number] => {
    switch (category) {
      case 'nature-wildlife':
      case 'humanity-kindness':
        return [34, 197, 94, 200]; // green
      case 'science-health':
      case 'innovation-tech':
      case 'climate-wins':
        return [234, 179, 8, 200]; // gold
      case 'culture-community':
        return [139, 92, 246, 200]; // purple
      default:
        return [34, 197, 94, 200]; // green default
    }
  };

  layers.push(new ScatterplotLayer({
    id: 'positive-events-layer',
    data: positiveEvents,
    getPosition: (d: PositiveGeoEvent) => [d.lon, d.lat],
    getRadius: 12000,
    getFillColor: (d: PositiveGeoEvent) => getCategoryColor(d.category),
    radiusMinPixels: 5,
    radiusMaxPixels: 10,
    pickable: true,
  }));

  const significantEvents = positiveEvents.filter(e => e.count > 8);
  if (significantEvents.length > 0) {
    const pulse = 1.0 + 0.4 * (0.5 + 0.5 * Math.sin((pulseTime || Date.now()) / 800));
    layers.push(new ScatterplotLayer({
      id: 'positive-events-pulse',
      data: significantEvents,
      getPosition: (d: PositiveGeoEvent) => [d.lon, d.lat],
      getRadius: 15000,
      radiusScale: pulse,
      radiusMinPixels: 8,
      radiusMaxPixels: 24,
      stroked: true,
      filled: false,
      getLineColor: (d: PositiveGeoEvent) => getCategoryColor(d.category),
      lineWidthMinPixels: 1.5,
      pickable: false,
      updateTriggers: { radiusScale: pulseTime },
    }));
  }

  return layers;
}

export function createKindnessLayers(kindnessPoints: KindnessPoint[], pulseTime: number) {
  const layers: Layer[] = [];
  if (kindnessPoints.length === 0) return layers;

  layers.push(new ScatterplotLayer<KindnessPoint>({
    id: 'kindness-layer',
    data: kindnessPoints,
    getPosition: (d: KindnessPoint) => [d.lon, d.lat],
    getRadius: 12000,
    getFillColor: [74, 222, 128, 200] as [number, number, number, number],
    radiusMinPixels: 5,
    radiusMaxPixels: 10,
    pickable: true,
  }));

  const pulse = 1.0 + 0.4 * (0.5 + 0.5 * Math.sin((pulseTime || Date.now()) / 800));
  layers.push(new ScatterplotLayer<KindnessPoint>({
    id: 'kindness-pulse',
    data: kindnessPoints,
    getPosition: (d: KindnessPoint) => [d.lon, d.lat],
    getRadius: 14000,
    radiusScale: pulse,
    radiusMinPixels: 6,
    radiusMaxPixels: 18,
    stroked: true,
    filled: false,
    getLineColor: [74, 222, 128, 80] as [number, number, number, number],
    lineWidthMinPixels: 1,
    pickable: false,
    updateTriggers: { radiusScale: pulseTime },
  }));

  return layers;
}

export function createHappinessChoroplethLayer(countriesGeoJsonData: any, happinessScores: Map<string, number>, happinessSource: string, happinessYear: number) {
  if (!countriesGeoJsonData || happinessScores.size === 0) return null;
  const scores = happinessScores;
  return new GeoJsonLayer({
    id: 'happiness-choropleth-layer',
    data: countriesGeoJsonData,
    filled: true,
    stroked: true,
    getFillColor: (feature: { properties?: Record<string, unknown> }) => {
      const code = feature.properties?.['ISO3166-1-Alpha-2'] as string | undefined;
      const score = code ? scores.get(code) : undefined;
      if (score == null) return [0, 0, 0, 0] as [number, number, number, number];
      const t = score / 10;
      return [
        Math.round(40 + (1 - t) * 180),
        Math.round(180 + t * 60),
        Math.round(40 + (1 - t) * 100),
        140,
      ] as [number, number, number, number];
    },
    getLineColor: [100, 100, 100, 60] as [number, number, number, number],
    getLineWidth: 1,
    lineWidthMinPixels: 0.5,
    pickable: true,
    updateTriggers: { getFillColor: [scores.size] },
  });
}

export function createSpeciesRecoveryLayer(speciesRecoveryZones: any[]) {
  return new ScatterplotLayer({
    id: 'species-recovery-layer',
    data: speciesRecoveryZones,
    getPosition: (d: any) => [d.recoveryZone.lon, d.recoveryZone.lat],
    getRadius: 50000,
    radiusMinPixels: 8,
    radiusMaxPixels: 25,
    getFillColor: [74, 222, 128, 120] as [number, number, number, number],
    stroked: true,
    getLineColor: [74, 222, 128, 200] as [number, number, number, number],
    lineWidthMinPixels: 1.5,
    pickable: true,
  });
}

export function createRenewableInstallationsLayer(renewableInstallations: RenewableInstallation[]) {
  const typeColors: Record<string, [number, number, number, number]> = {
    solar: [255, 200, 50, 200],
    wind: [100, 200, 255, 200],
    hydro: [0, 180, 180, 200],
    geothermal: [255, 150, 80, 200],
  };
  const typeLineColors: Record<string, [number, number, number, number]> = {
    solar: [255, 200, 50, 255],
    wind: [100, 200, 255, 255],
    hydro: [0, 180, 180, 255],
    geothermal: [255, 150, 80, 255],
  };
  return new ScatterplotLayer({
    id: 'renewable-installations-layer',
    data: renewableInstallations,
    getPosition: (d: RenewableInstallation) => [d.lon, d.lat],
    getRadius: 30000,
    radiusMinPixels: 5,
    radiusMaxPixels: 18,
    getFillColor: (d: RenewableInstallation) => typeColors[d.type] ?? [200, 200, 200, 200] as [number, number, number, number],
    stroked: true,
    getLineColor: (d: RenewableInstallation) => typeLineColors[d.type] ?? [200, 200, 200, 255] as [number, number, number, number],
    lineWidthMinPixels: 1,
    pickable: true,
  });
}

export function createNewsLocationsLayer(newsLocations: any[], newsLocationFirstSeen: Map<string, number>, pulseTime: number, zoom: number) {
  const alphaScale = zoom < 2.5 ? 0.4 : zoom < 4 ? 0.7 : 1.0;
  const THREAT_RGB: Record<string, [number, number, number]> = {
    critical: [239, 68, 68],
    high: [249, 115, 22],
    medium: [234, 179, 8],
    low: [34, 197, 94],
    info: [59, 130, 246],
  };
  const THREAT_ALPHA: Record<string, number> = {
    critical: 220,
    high: 190,
    medium: 160,
    low: 120,
    info: 80,
  };

  const now = pulseTime || Date.now();
  const PULSE_DURATION = 30_000;

  const layers: Layer[] = [
    new ScatterplotLayer({
      id: 'news-locations-layer',
      data: newsLocations,
      getPosition: (d: any) => [d.lon, d.lat],
      getRadius: 18000,
      getFillColor: (d: any) => {
        const rgb = THREAT_RGB[d.threatLevel] || [59, 130, 246];
        const a = Math.round((THREAT_ALPHA[d.threatLevel] || 120) * alphaScale);
        return [...rgb, a] as [number, number, number, number];
      },
      radiusMinPixels: 3,
      radiusMaxPixels: 12,
      pickable: true,
    }),
  ];

  const recentNews = newsLocations.filter(d => {
    const firstSeen = newsLocationFirstSeen.get(d.title);
    return firstSeen && (now - firstSeen) < PULSE_DURATION;
  });

  if (recentNews.length > 0) {
    const pulse = 1.0 + 1.5 * (0.5 + 0.5 * Math.sin(now / 318));

    layers.push(new ScatterplotLayer({
      id: 'news-pulse-layer',
      data: recentNews,
      getPosition: (d: any) => [d.lon, d.lat],
      getRadius: 18000,
      radiusScale: pulse,
      radiusMinPixels: 6,
      radiusMaxPixels: 30,
      pickable: false,
      stroked: true,
      filled: false,
      getLineColor: (d: any) => {
        const rgb = THREAT_RGB[d.threatLevel] || [59, 130, 246];
        const firstSeen = newsLocationFirstSeen.get(d.title) || now;
        const age = now - firstSeen;
        const fadeOut = Math.max(0, 1 - age / PULSE_DURATION);
        const a = Math.round(150 * fadeOut * alphaScale);
        return [...rgb, a] as [number, number, number, number];
      },
      lineWidthMinPixels: 1.5,
      updateTriggers: { pulseTime: now },
    }));
  }

  return layers;
}

export function createDayNightLayer(nightPolygon: [number, number][]) {
  const isLight = getCurrentTheme() === 'light';

  return new PolygonLayer({
    id: 'day-night-layer',
    data: [{ polygon: nightPolygon }],
    getPolygon: (d: { polygon: [number, number][] }) => d.polygon,
    getFillColor: isLight ? [0, 0, 40, 35] : [0, 0, 20, 55],
    filled: true,
    stroked: true,
    getLineColor: isLight ? [100, 100, 100, 40] : [200, 200, 255, 25],
    getLineWidth: 1,
    lineWidthUnits: 'pixels' as const,
    pickable: false,
  });
}
