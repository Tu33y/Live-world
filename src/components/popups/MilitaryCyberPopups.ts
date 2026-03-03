import { escapeHtml, sanitizeUrl } from '@/utils/sanitize';
import { t } from '@/services/i18n';
import type { MilitaryBase, APTGroup, CyberThreat, NuclearFacility, GammaIrradiator, MilitaryFlight, MilitaryVessel, MilitaryFlightCluster, MilitaryVesselCluster } from '@/types';
import { getTimeAgo } from './PopupUtils';

export function renderBasePopup(base: MilitaryBase): string {
  const typeLabels: Record<string, string> = {
    'us-nato': t('popups.base.types.us-nato'),
    'china': t('popups.base.types.china'),
    'russia': t('popups.base.types.russia'),
  };
  const typeColors: Record<string, string> = {
    'us-nato': 'elevated',
    'china': 'high',
    'russia': 'high',
  };

  const enriched = base as MilitaryBase & { kind?: string; catAirforce?: boolean; catNaval?: boolean; catNuclear?: boolean; catSpace?: boolean; catTraining?: boolean };
  const categories: string[] = [];
  if (enriched.catAirforce) categories.push('Air Force');
  if (enriched.catNaval) categories.push('Naval');
  if (enriched.catNuclear) categories.push('Nuclear');
  if (enriched.catSpace) categories.push('Space');
  if (enriched.catTraining) categories.push('Training');

  return `
    <div class="popup-header base">
      <span class="popup-title">${escapeHtml(base.name.toUpperCase())}</span>
      <span class="popup-badge ${typeColors[base.type] || 'low'}">${escapeHtml(typeLabels[base.type] || base.type.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      ${base.description ? `<p class="popup-description">${escapeHtml(base.description)}</p>` : ''}
      ${enriched.kind ? `<p class="popup-description" style="opacity:0.7;margin-top:2px">${escapeHtml(enriched.kind.replace(/_/g, ' '))}</p>` : ''}
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${escapeHtml(typeLabels[base.type] || base.type)}</span>
        </div>
        ${base.arm ? `<div class="popup-stat"><span class="stat-label">Branch</span><span class="stat-value">${escapeHtml(base.arm)}</span></div>` : ''}
        ${base.country ? `<div class="popup-stat"><span class="stat-label">Country</span><span class="stat-value">${escapeHtml(base.country)}</span></div>` : ''}
        ${categories.length > 0 ? `<div class="popup-stat"><span class="stat-label">Categories</span><span class="stat-value">${escapeHtml(categories.join(', '))}</span></div>` : ''}
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${base.lat.toFixed(2)}°, ${base.lon.toFixed(2)}°</span>
        </div>
      </div>
    </div>
  `;
}

export function renderAPTPopup(apt: APTGroup): string {
  return `
    <div class="popup-header apt">
      <span class="popup-title">${escapeHtml(apt.name)}</span>
      <span class="popup-badge high">${t('popups.threat')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${t('popups.aka')}: ${escapeHtml(apt.aka)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.sponsor')}</span>
          <span class="stat-value">${escapeHtml(apt.sponsor)}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.origin')}</span>
          <span class="stat-value">${apt.lat.toFixed(1)}°, ${apt.lon.toFixed(1)}°</span>
        </div>
      </div>
      <p class="popup-description">${t('popups.apt.description')}</p>
    </div>
  `;
}

export function renderCyberThreatPopup(threat: CyberThreat): string {
  const severityClass = escapeHtml(threat.severity);
  const sourceLabels: Record<string, string> = {
    feodo: 'Feodo Tracker',
    urlhaus: 'URLhaus',
    c2intel: 'C2 Intel Feeds',
    otx: 'AlienVault OTX',
    abuseipdb: 'AbuseIPDB',
  };
  const sourceLabel = sourceLabels[threat.source] || threat.source;
  const typeLabel = threat.type.replace(/_/g, ' ').toUpperCase();
  const tags = (threat.tags || []).slice(0, 6);

  return `
    <div class="popup-header apt ${severityClass}">
      <span class="popup-title">${t('popups.cyberThreat.title')}</span>
      <span class="popup-badge ${severityClass}">${escapeHtml(threat.severity.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(typeLabel)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${escapeHtml(threat.indicatorType.toUpperCase())}</span>
          <span class="stat-value">${escapeHtml(threat.indicator)}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.country')}</span>
          <span class="stat-value">${escapeHtml(threat.country || t('popups.unknown'))}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.source')}</span>
          <span class="stat-value">${escapeHtml(sourceLabel)}</span>
        </div>
        ${threat.malwareFamily ? `<div class="popup-stat">
          <span class="stat-label">${t('popups.malware')}</span>
          <span class="stat-value">${escapeHtml(threat.malwareFamily)}</span>
        </div>` : ''}
        <div class="popup-stat">
          <span class="stat-label">${t('popups.lastSeen')}</span>
          <span class="stat-value">${escapeHtml(threat.lastSeen ? new Date(threat.lastSeen).toLocaleString() : t('popups.unknown'))}</span>
        </div>
      </div>
      ${tags.length > 0 ? `
      <div class="popup-tags">
        ${tags.map((tag) => `<span class="popup-tag">${escapeHtml(tag)}</span>`).join('')}
      </div>` : ''}
    </div>
  `;
}

export function renderNuclearPopup(facility: NuclearFacility): string {
  const typeLabels: Record<string, string> = {
    'plant': t('popups.nuclear.types.plant'),
    'enrichment': t('popups.nuclear.types.enrichment'),
    'weapons': t('popups.nuclear.types.weapons'),
    'research': t('popups.nuclear.types.research'),
  };
  const statusColors: Record<string, string> = {
    'active': 'elevated',
    'contested': 'high',
    'decommissioned': 'low',
  };

  return `
    <div class="popup-header nuclear">
      <span class="popup-title">${escapeHtml(facility.name.toUpperCase())}</span>
      <span class="popup-badge ${statusColors[facility.status] || 'low'}">${escapeHtml(facility.status.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${escapeHtml(typeLabels[facility.type] || facility.type.toUpperCase())}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.status')}</span>
          <span class="stat-value">${escapeHtml(facility.status.toUpperCase())}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${facility.lat.toFixed(2)}°, ${facility.lon.toFixed(2)}°</span>
        </div>
      </div>
      <p class="popup-description">${t('popups.nuclear.description')}</p>
    </div>
  `;
}

export function renderIrradiatorPopup(irradiator: GammaIrradiator): string {
  return `
    <div class="popup-header irradiator">
      <span class="popup-title">☢ ${escapeHtml(irradiator.city.toUpperCase())}</span>
      <span class="popup-badge elevated">${t('popups.gamma')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${t('popups.irradiator.subtitle')}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.country')}</span>
          <span class="stat-value">${escapeHtml(irradiator.country)}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.city')}</span>
          <span class="stat-value">${escapeHtml(irradiator.city)}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${irradiator.lat.toFixed(2)}°, ${irradiator.lon.toFixed(2)}°</span>
        </div>
      </div>
      <p class="popup-description">${t('popups.irradiator.description')}</p>
    </div>
  `;
}

export function renderMilitaryFlightPopup(flight: MilitaryFlight): string {
  const operatorLabels: Record<string, string> = {
    usaf: 'US Air Force',
    usn: 'US Navy',
    usmc: 'US Marines',
    usa: 'US Army',
    raf: 'Royal Air Force',
    rn: 'Royal Navy',
    faf: 'French Air Force',
    gaf: 'German Air Force',
    plaaf: 'PLA Air Force',
    plan: 'PLA Navy',
    vks: 'Russian Aerospace',
    iaf: 'Israeli Air Force',
    nato: 'NATO',
    other: t('popups.unknown'),
  };
  const typeLabels: Record<string, string> = {
    fighter: t('popups.militaryFlight.types.fighter'),
    bomber: t('popups.militaryFlight.types.bomber'),
    transport: t('popups.militaryFlight.types.transport'),
    tanker: t('popups.militaryFlight.types.tanker'),
    awacs: t('popups.militaryFlight.types.awacs'),
    reconnaissance: t('popups.militaryFlight.types.reconnaissance'),
    helicopter: t('popups.militaryFlight.types.helicopter'),
    drone: t('popups.militaryFlight.types.drone'),
    patrol: t('popups.militaryFlight.types.patrol'),
    special_ops: t('popups.militaryFlight.types.specialOps'),
    vip: t('popups.militaryFlight.types.vip'),
    unknown: t('popups.unknown'),
  };
  const confidenceColors: Record<string, string> = {
    high: 'elevated',
    medium: 'low',
    low: 'low',
  };
  const callsign = escapeHtml(flight.callsign || t('popups.unknown'));
  const aircraftTypeBadge = escapeHtml(flight.aircraftType.toUpperCase());
  const operatorLabel = escapeHtml(operatorLabels[flight.operator] || flight.operatorCountry || t('popups.unknown'));
  const hexCode = escapeHtml(flight.hexCode || '');
  const aircraftType = escapeHtml(typeLabels[flight.aircraftType] || flight.aircraftType);
  const squawk = flight.squawk ? escapeHtml(flight.squawk) : '';

  return `
    <div class="popup-header military-flight ${flight.operator}">
      <span class="popup-title">${callsign}</span>
      <span class="popup-badge ${confidenceColors[flight.confidence] || 'low'}">${aircraftTypeBadge}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${operatorLabel}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryFlight.altitude')}</span>
          <span class="stat-value">${flight.altitude > 0 ? `FL${Math.round(flight.altitude / 100)}` : t('popups.militaryFlight.ground')}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryFlight.speed')}</span>
          <span class="stat-value">${flight.speed} kts</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryFlight.heading')}</span>
          <span class="stat-value">${Math.round(flight.heading)}°</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryFlight.hexCode')}</span>
          <span class="stat-value">${hexCode}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${aircraftType}</span>
        </div>
        ${flight.squawk ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryFlight.squawk')}</span>
          <span class="stat-value">${squawk}</span>
        </div>
        ` : ''}
      </div>
      ${flight.note ? `<p class="popup-description">${escapeHtml(flight.note)}</p>` : ''}
      <div class="popup-attribution">${t('popups.militaryFlight.attribution')}</div>
    </div>
  `;
}

export function renderMilitaryVesselPopup(vessel: MilitaryVessel): string {
  const operatorLabels: Record<string, string> = {
    usn: 'US Navy',
    uscg: 'US Coast Guard',
    rn: 'Royal Navy',
    fn: 'French Navy',
    plan: 'PLA Navy',
    ruf: 'Russian Navy',
    jmsdf: 'Japan Maritime SDF',
    rokn: 'ROK Navy',
    other: t('popups.unknown'),
  };
  const typeLabels: Record<string, string> = {
    carrier: 'Aircraft Carrier',
    destroyer: 'Destroyer',
    frigate: 'Frigate',
    submarine: 'Submarine',
    amphibious: 'Amphibious',
    patrol: 'Patrol',
    auxiliary: 'Auxiliary',
    research: 'Research',
    icebreaker: 'Icebreaker',
    special: 'Special',
    unknown: t('popups.unknown'),
  };

  const darkWarning = vessel.isDark
    ? `<span class="popup-badge high">${t('popups.militaryVessel.aisDark')}</span>`
    : '';

  const deploymentBadge = vessel.usniDeploymentStatus && vessel.usniDeploymentStatus !== 'unknown'
    ? `<span class="popup-badge ${vessel.usniDeploymentStatus === 'deployed' ? 'high' : vessel.usniDeploymentStatus === 'underway' ? 'elevated' : 'low'}">${vessel.usniDeploymentStatus.toUpperCase().replace('-', ' ')}</span>`
    : '';

  const displayType = vessel.vesselType === 'unknown' && vessel.aisShipType
    ? vessel.aisShipType
    : (typeLabels[vessel.vesselType] || vessel.vesselType);
  const badgeType = vessel.vesselType === 'unknown' && vessel.aisShipType
    ? vessel.aisShipType.toUpperCase()
    : vessel.vesselType.toUpperCase();
  const vesselName = escapeHtml(vessel.name || `${t('popups.militaryVessel.vessel')} ${vessel.mmsi}`);
  const vesselOperator = escapeHtml(operatorLabels[vessel.operator] || vessel.operatorCountry || t('popups.unknown'));
  const vesselTypeLabel = escapeHtml(displayType);
  const vesselBadgeType = escapeHtml(badgeType);

  return `
    <div class="popup-header military-vessel ${vessel.operator}">
      <span class="popup-title">${vesselName}</span>
      ${darkWarning}
      ${deploymentBadge}
      <span class="popup-badge elevated">${vesselBadgeType}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${vesselOperator}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${vesselTypeLabel}</span>
        </div>
        ${vessel.usniRegion ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryVessel.region')}</span>
          <span class="stat-value">${escapeHtml(vessel.usniRegion)}</span>
        </div>
        ` : ''}
        ${vessel.usniStrikeGroup ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryVessel.strikeGroup')}</span>
          <span class="stat-value">${escapeHtml(vessel.usniStrikeGroup)}</span>
        </div>
        ` : ''}
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryVessel.speed')}</span>
          <span class="stat-value">${vessel.speed} kts</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryVessel.heading')}</span>
          <span class="stat-value">${Math.round(vessel.heading)}°</span>
        </div>
        ${vessel.mmsi ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryVessel.mmsi')}</span>
          <span class="stat-value">${escapeHtml(vessel.mmsi)}</span>
        </div>
        ` : ''}
        ${vessel.hullNumber ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryVessel.hull')}</span>
          <span class="stat-value">${escapeHtml(vessel.hullNumber)}</span>
        </div>
        ` : ''}
      </div>
      ${vessel.usniActivityDescription ? `<p class="popup-description"><strong>${t('popups.militaryVessel.usniIntel')}:</strong> ${escapeHtml(vessel.usniActivityDescription)}</p>` : ''}
      ${vessel.note ? `<p class="popup-description">${escapeHtml(vessel.note)}</p>` : ''}
      ${vessel.isDark ? `<p class="popup-description alert">${t('popups.militaryVessel.darkDescription')}</p>` : ''}
      ${vessel.usniSource ? `<p class="popup-description" style="opacity:0.7;font-size:0.85em">${t('popups.militaryVessel.approximatePosition')}</p>` : ''}
      ${vessel.usniArticleUrl ? `<div class="popup-attribution"><a href="${escapeHtml(vessel.usniArticleUrl)}" target="_blank" rel="noopener">${t('popups.militaryVessel.usniSource')}${vessel.usniArticleDate ? ` (${new Date(vessel.usniArticleDate).toLocaleDateString()})` : ''}</a></div>` : ''}
    </div>
  `;
}

export function renderMilitaryFlightClusterPopup(cluster: MilitaryFlightCluster): string {
  const activityLabels: Record<string, string> = {
    exercise: t('popups.militaryCluster.flightActivity.exercise'),
    patrol: t('popups.militaryCluster.flightActivity.patrol'),
    transport: t('popups.militaryCluster.flightActivity.transport'),
    unknown: t('popups.militaryCluster.flightActivity.unknown'),
  };
  const activityColors: Record<string, string> = {
    exercise: 'high',
    patrol: 'elevated',
    transport: 'low',
    unknown: 'low',
  };

  const activityType = cluster.activityType || 'unknown';
  const flightSummary = cluster.flights
    .slice(0, 5)
    .map(f => `<div class="cluster-flight-item">${escapeHtml(f.callsign)} - ${escapeHtml(f.aircraftType)}</div>`)
    .join('');
  const moreFlights = cluster.flightCount > 5
    ? `<div class="cluster-more">${t('popups.militaryCluster.moreAircraft', { count: String(cluster.flightCount - 5) })}</div>`
    : '';

  return `
    <div class="popup-header military-cluster">
      <span class="popup-title">${escapeHtml(cluster.name)}</span>
      <span class="popup-badge ${activityColors[activityType] || 'low'}">${t('popups.militaryCluster.aircraftCount', { count: String(cluster.flightCount) })}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${activityLabels[activityType] || t('popups.militaryCluster.flightActivity.unknown')}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryCluster.aircraft')}</span>
          <span class="stat-value">${cluster.flightCount}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryCluster.activity')}</span>
          <span class="stat-value">${escapeHtml(activityType.toUpperCase())}</span>
        </div>
        ${cluster.dominantOperator ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryCluster.primary')}</span>
          <span class="stat-value">${escapeHtml(cluster.dominantOperator.toUpperCase())}</span>
        </div>
        ` : ''}
      </div>
      <div class="popup-section">
        <span class="section-label">${t('popups.militaryCluster.trackedAircraft')}</span>
        <div class="cluster-flights">
          ${flightSummary}
          ${moreFlights}
        </div>
      </div>
    </div>
  `;
}

export function renderMilitaryVesselClusterPopup(cluster: MilitaryVesselCluster): string {
  const activityLabels: Record<string, string> = {
    exercise: t('popups.militaryCluster.vesselActivity.exercise'),
    deployment: t('popups.militaryCluster.vesselActivity.deployment'),
    patrol: t('popups.militaryCluster.vesselActivity.patrol'),
    transit: t('popups.militaryCluster.vesselActivity.transit'),
    unknown: t('popups.militaryCluster.vesselActivity.unknown'),
  };
  const activityColors: Record<string, string> = {
    exercise: 'high',
    deployment: 'high',
    patrol: 'elevated',
    transit: 'low',
    unknown: 'low',
  };

  const activityType = cluster.activityType || 'unknown';
  const vesselSummary = cluster.vessels
    .slice(0, 5)
    .map(v => `<div class="cluster-vessel-item">${escapeHtml(v.name)} - ${escapeHtml(v.vesselType)}</div>`)
    .join('');
  const moreVessels = cluster.vesselCount > 5
    ? `<div class="cluster-more">${t('popups.militaryCluster.moreVessels', { count: String(cluster.vesselCount - 5) })}</div>`
    : '';

  return `
    <div class="popup-header military-cluster">
      <span class="popup-title">${escapeHtml(cluster.name)}</span>
      <span class="popup-badge ${activityColors[activityType] || 'low'}">${t('popups.militaryCluster.vesselsCount', { count: String(cluster.vesselCount) })}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${activityLabels[activityType] || t('popups.militaryCluster.vesselActivity.unknown')}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryCluster.vessels')}</span>
          <span class="stat-value">${cluster.vesselCount}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.militaryCluster.activity')}</span>
          <span class="stat-value">${escapeHtml(activityType.toUpperCase())}</span>
        </div>
        ${cluster.region ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.region')}</span>
          <span class="stat-value">${escapeHtml(cluster.region)}</span>
        </div>
        ` : ''}
      </div>
      <div class="popup-section">
        <span class="section-label">${t('popups.militaryCluster.trackedVessels')}</span>
        <div class="cluster-vessels">
          ${vesselSummary}
          ${moreVessels}
        </div>
      </div>
    </div>
  `;
}
