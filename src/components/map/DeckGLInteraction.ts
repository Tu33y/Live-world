import type { PickingInfo } from '@deck.gl/core';
import type { Hotspot, NewsItem, MapProtestCluster, MapTechHQCluster, MapTechEventCluster, MapDatacenterCluster, SocialUnrestEvent, AIDataCenter } from '@/types';
import type { MapPopup } from '../MapPopup';
import type { Supercluster } from 'supercluster';
import { CONFLICT_ZONES, TECH_HQS, AI_DATA_CENTERS, MILITARY_BASES } from '@/config';
import { t } from '@/services/i18n';
import type { TimeRange } from '@/types';

export function getTimeRangeMs(range: TimeRange): number {
  const ranges: Record<TimeRange, number> = {
    '1h': 60 * 60 * 1000,
    '6h': 6 * 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
    '48h': 48 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    'all': Infinity,
  };
  return ranges[range];
}

export function parseTime(value: Date | string | number | undefined | null): number | null {
  if (value == null) return null;
  const ts = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(ts) ? ts : null;
}

export function filterByTime<T>(
  items: T[],
  getTime: (item: T) => Date | string | number | undefined | null,
  timeRange: TimeRange
): T[] {
  if (timeRange === 'all') return items;
  const cutoff = Date.now() - getTimeRangeMs(timeRange);
  return items.filter((item) => {
    const ts = parseTime(getTime(item));
    return ts == null ? true : ts >= cutoff;
  });
}

export function getFilteredProtests(protests: SocialUnrestEvent[], timeRange: TimeRange): SocialUnrestEvent[] {
  return filterByTime(protests, (event) => event.time, timeRange);
}

export function filterMilitaryFlightClustersByTime(clusters: MilitaryFlightCluster[], timeRange: TimeRange): MilitaryFlightCluster[] {
  return clusters
    .map((cluster) => {
      const flights = filterByTime(cluster.flights ?? [], (flight) => flight.lastSeen, timeRange);
      if (flights.length === 0) return null;
      return {
        ...cluster,
        flights,
        flightCount: flights.length,
      };
    })
    .filter((cluster): cluster is MilitaryFlightCluster => cluster !== null);
}

export function filterMilitaryVesselClustersByTime(clusters: MilitaryVesselCluster[], timeRange: TimeRange): MilitaryVesselCluster[] {
  return clusters
    .map((cluster) => {
      const vessels = filterByTime(cluster.vessels ?? [], (vessel) => vessel.lastAisUpdate, timeRange);
      if (vessels.length === 0) return null;
      return {
        ...cluster,
        vessels,
        vesselCount: vessels.length,
      };
    })
    .filter((cluster): cluster is MilitaryVesselCluster => cluster !== null);
}

export function handleMapClick(
  info: PickingInfo,
  {
    popup,
    onHotspotClick,
    onCountryClick,
    getRelatedNews,
    resolveCountryFromCoordinate,
    protestSC,
    techHQSC,
    techEventSC,
    datacenterSC,
    protestSuperclusterSource,
    techEvents,
    datacenterSCSource,
    iranEvents,
    serverBases,
    maxClusterLeaves,
  }: {
    popup: MapPopup;
    onHotspotClick?: (hotspot: Hotspot) => void;
    onCountryClick?: (country: any) => void;
    getRelatedNews: (hotspot: Hotspot) => NewsItem[];
    resolveCountryFromCoordinate: (lon: number, lat: number) => any;
    protestSC: Supercluster | null;
    techHQSC: Supercluster | null;
    techEventSC: Supercluster | null;
    datacenterSC: Supercluster | null;
    protestSuperclusterSource: SocialUnrestEvent[];
    techEvents: any[];
    datacenterSCSource: AIDataCenter[];
    iranEvents: any[];
    serverBases: any[];
    maxClusterLeaves: number;
  }
) {
  if (!info.object) {
    if (info.coordinate && onCountryClick) {
      const [lon, lat] = info.coordinate as [number, number];
      const country = resolveCountryFromCoordinate(lon, lat);
      onCountryClick({
        lat,
        lon,
        ...(country ? { code: country.code, name: country.name } : {}),
      });
    }
    return;
  }

  const rawClickLayerId = info.layer?.id || '';
  const layerId = rawClickLayerId.endsWith('-ghost') ? rawClickLayerId.slice(0, -6) : rawClickLayerId;

  if (layerId === 'hotspots-layer') {
    const hotspot = info.object as Hotspot;
    const relatedNews = getRelatedNews(hotspot);
    popup.show({
      type: 'hotspot',
      data: hotspot,
      relatedNews,
      x: info.x!,
      y: info.y!,
    });
    popup.loadHotspotGdeltContext(hotspot);
    onHotspotClick?.(hotspot);
    return;
  }

  if (layerId === 'protest-clusters-layer') {
    const cluster = info.object as MapProtestCluster;
    if (cluster.items.length === 0 && cluster._clusterId != null && protestSC) {
      try {
        const leaves = protestSC.getLeaves(cluster._clusterId, maxClusterLeaves);
        cluster.items = leaves.map((l: any) => protestSuperclusterSource[l.properties.index]).filter((x: any) => !!x);
        cluster.sampled = cluster.items.length < cluster.count;
      } catch (e) { return; }
    }
    if (cluster.count === 1 && cluster.items[0]) {
      popup.show({ type: 'protest', data: cluster.items[0], x: info.x!, y: info.y! });
    } else {
      popup.show({
        type: 'protestCluster',
        data: cluster,
        x: info.x!,
        y: info.y!,
      });
    }
    return;
  }

  if (layerId === 'tech-hq-clusters-layer') {
    const cluster = info.object as MapTechHQCluster;
    if (cluster.items.length === 0 && cluster._clusterId != null && techHQSC) {
      try {
        const leaves = techHQSC.getLeaves(cluster._clusterId, maxClusterLeaves);
        cluster.items = leaves.map((l: any) => TECH_HQS[l.properties.index]).filter(Boolean) as typeof TECH_HQS;
        cluster.sampled = cluster.items.length < cluster.count;
      } catch (e) { return; }
    }
    if (cluster.count === 1 && cluster.items[0]) {
      popup.show({ type: 'techHQ', data: cluster.items[0], x: info.x!, y: info.y! });
    } else {
      popup.show({
        type: 'techHQCluster',
        data: cluster,
        x: info.x!,
        y: info.y!,
      });
    }
    return;
  }

  if (layerId === 'tech-event-clusters-layer') {
    const cluster = info.object as MapTechEventCluster;
    if (cluster.items.length === 0 && cluster._clusterId != null && techEventSC) {
      try {
        const leaves = techEventSC.getLeaves(cluster._clusterId, maxClusterLeaves);
        cluster.items = leaves.map((l: any) => techEvents[l.properties.index]).filter((x: any) => !!x);
        cluster.sampled = cluster.items.length < cluster.count;
      } catch (e) { return; }
    }
    if (cluster.count === 1 && cluster.items[0]) {
      popup.show({ type: 'techEvent', data: cluster.items[0], x: info.x!, y: info.y! });
    } else {
      popup.show({
        type: 'techEventCluster',
        data: cluster,
        x: info.x!,
        y: info.y!,
      });
    }
    return;
  }

  if (layerId === 'datacenter-clusters-layer') {
    const cluster = info.object as MapDatacenterCluster;
    if (cluster.items.length === 0 && cluster._clusterId != null && datacenterSC) {
      try {
        const leaves = datacenterSC.getLeaves(cluster._clusterId, maxClusterLeaves);
        cluster.items = leaves.map((l: any) => datacenterSCSource[l.properties.index]).filter((x: any) => !!x);
        cluster.sampled = cluster.items.length < cluster.count;
      } catch (e) { return; }
    }
    if (cluster.count === 1 && cluster.items[0]) {
      popup.show({ type: 'datacenter', data: cluster.items[0], x: info.x!, y: info.y! });
    } else {
      popup.show({
        type: 'datacenterCluster',
        data: cluster,
        x: info.x!,
        y: info.y!,
      });
    }
    return;
  }

  const layerToPopupType: Record<string, any> = {
    'conflict-zones-layer': 'conflict',
    'bases-layer': 'base',
    'nuclear-layer': 'nuclear',
    'irradiators-layer': 'irradiator',
    'datacenters-layer': 'datacenter',
    'cables-layer': 'cable',
    'pipelines-layer': 'pipeline',
    'earthquakes-layer': 'earthquake',
    'weather-layer': 'weather',
    'outages-layer': 'outage',
    'cyber-threats-layer': 'cyberThreat',
    'iran-events-layer': 'iranEvent',
    'protests-layer': 'protest',
    'military-flights-layer': 'militaryFlight',
    'military-vessels-layer': 'militaryVessel',
    'military-vessel-clusters-layer': 'militaryVesselCluster',
    'military-flight-clusters-layer': 'militaryFlightCluster',
    'natural-events-layer': 'natEvent',
    'waterways-layer': 'waterway',
    'economic-centers-layer': 'economic',
    'stock-exchanges-layer': 'stockExchange',
    'financial-centers-layer': 'financialCenter',
    'central-banks-layer': 'centralBank',
    'commodity-hubs-layer': 'commodityHub',
    'spaceports-layer': 'spaceport',
    'ports-layer': 'port',
    'flight-delays-layer': 'flight',
    'startup-hubs-layer': 'startupHub',
    'tech-hqs-layer': 'techHQ',
    'accelerators-layer': 'accelerator',
    'cloud-regions-layer': 'cloudRegion',
    'tech-events-layer': 'techEvent',
    'apt-groups-layer': 'apt',
    'minerals-layer': 'mineral',
    'ais-disruptions-layer': 'ais',
    'gps-jamming-layer': 'gpsJamming',
    'cable-advisories-layer': 'cable-advisory',
    'repair-ships-layer': 'repair-ship',
  };

  const popupType = layerToPopupType[layerId];
  if (!popupType) return;

  let data = info.object;
  if (layerId === 'conflict-zones-layer' && info.object.properties) {
    const conflictId = info.object.properties.id;
    const fullConflict = CONFLICT_ZONES.find(c => c.id === conflictId);
    if (fullConflict) data = fullConflict;
  }

  if (popupType === 'iranEvent' && data.locationName) {
    const clickedId = data.id;
    const normalizedLoc = data.locationName.trim().toLowerCase();
    const related = iranEvents
      .filter(e => e.id !== clickedId && e.locationName && e.locationName.trim().toLowerCase() === normalizedLoc)
      .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0))
      .slice(0, 5);
    data = { ...data, relatedEvents: related };
  }

  popup.show({
    type: popupType,
    data: data,
    x: info.x!,
    y: info.y!,
  });
}
