import { escapeHtml, sanitizeUrl } from '@/utils/sanitize';
import { t } from '@/services/i18n';
import type { EconomicCenter, Pipeline, UnderseaCable, CableAdvisory, RepairShip, AIDataCenter, Port, StrategicWaterway, InternetOutage, AisDisruptionEvent } from '@/types';
import { getMarketStatus, getTimeAgo } from './PopupUtils';
import { PIPELINE_COLORS, UNDERSEA_CABLES } from '@/config';
import { getCableHealthRecord } from '@/services/cable-health';

export function renderEconomicPopup(center: EconomicCenter): string {
  const typeLabels: Record<string, string> = {
    'exchange': t('popups.economic.types.exchange'),
    'central-bank': t('popups.economic.types.centralBank'),
    'financial-hub': t('popups.economic.types.financialHub'),
  };
  const typeIcons: Record<string, string> = {
    'exchange': '📈',
    'central-bank': '🏛',
    'financial-hub': '💰',
  };

  const marketStatus = center.marketHours ? getMarketStatus(center.marketHours) : null;
  const marketStatusLabel = marketStatus
    ? marketStatus === 'open'
      ? t('popups.open')
      : marketStatus === 'closed'
      ? t('popups.economic.closed')
      : t('popups.unknown')
    : '';

  return `
    <div class="popup-header economic ${center.type}">
      <span class="popup-title">${typeIcons[center.type] || ''} ${escapeHtml(center.name.toUpperCase())}</span>
      <span class="popup-badge ${marketStatus === 'open' ? 'elevated' : 'low'}">${escapeHtml(marketStatusLabel || typeLabels[center.type] || '')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      ${center.description ? `<p class="popup-description">${escapeHtml(center.description)}</p>` : ''}
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${escapeHtml(typeLabels[center.type] || center.type.toUpperCase())}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.country')}</span>
          <span class="stat-value">${escapeHtml(center.country)}</span>
        </div>
        ${center.marketHours ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.tradingHours')}</span>
          <span class="stat-value">${escapeHtml(center.marketHours.open)} - ${escapeHtml(center.marketHours.close)}</span>
        </div>
        ` : ''}
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${center.lat.toFixed(2)}°, ${center.lon.toFixed(2)}°</span>
        </div>
      </div>
    </div>
  `;
}

export function renderPipelinePopup(pipeline: Pipeline): string {
  const typeLabels: Record<string, string> = {
    'oil': t('popups.pipeline.types.oil'),
    'gas': t('popups.pipeline.types.gas'),
    'products': t('popups.pipeline.types.products'),
  };
  const typeColors: Record<string, string> = {
    'oil': 'high',
    'gas': 'elevated',
    'products': 'low',
  };
  const statusLabels: Record<string, string> = {
    'operating': t('popups.pipeline.status.operating'),
    'construction': t('popups.pipeline.status.construction'),
  };
  const typeIcon = pipeline.type === 'oil' ? '🛢' : pipeline.type === 'gas' ? '🔥' : '⛽';

  return `
    <div class="popup-header pipeline ${pipeline.type}">
      <span class="popup-title">${typeIcon} ${escapeHtml(pipeline.name.toUpperCase())}</span>
      <span class="popup-badge ${typeColors[pipeline.type] || 'low'}">${escapeHtml(pipeline.type.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${typeLabels[pipeline.type] || t('popups.pipeline.title')}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.status')}</span>
          <span class="stat-value">${escapeHtml(statusLabels[pipeline.status] || pipeline.status.toUpperCase())}</span>
        </div>
        ${pipeline.capacity ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.capacity')}</span>
          <span class="stat-value">${escapeHtml(pipeline.capacity)}</span>
        </div>
        ` : ''}
        ${pipeline.length ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.length')}</span>
          <span class="stat-value">${escapeHtml(pipeline.length)}</span>
        </div>
        ` : ''}
        ${pipeline.operator ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.operator')}</span>
          <span class="stat-value">${escapeHtml(pipeline.operator)}</span>
        </div>
        ` : ''}
      </div>
      ${pipeline.countries && pipeline.countries.length > 0 ? `
        <div class="popup-section">
          <span class="section-label">${t('popups.countries')}</span>
          <div class="popup-tags">
            ${pipeline.countries.map(c => `<span class="popup-tag">${escapeHtml(c)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
      <p class="popup-description">${t('popups.pipeline.description', { type: pipeline.type, status: pipeline.status === 'operating' ? t('popups.pipelineStatusDesc.operating') : t('popups.pipelineStatusDesc.construction') })}</p>
    </div>
  `;
}

export function renderCablePopup(cable: UnderseaCable, cableAdvisories: CableAdvisory[], repairShips: RepairShip[]): string {
  const getLatestCableAdvisory = (cableId: string): CableAdvisory | undefined => {
    const advisories = cableAdvisories.filter((item) => item.cableId === cableId);
    return advisories.reduce<CableAdvisory | undefined>((latest, advisory) => {
      if (!latest) return advisory;
      return advisory.reported.getTime() > latest.reported.getTime() ? advisory : latest;
    }, undefined);
  };

  const getPriorityRepairShip = (cableId: string): RepairShip | undefined => {
    const ships = repairShips.filter((item) => item.cableId === cableId);
    if (ships.length === 0) return undefined;
    const onStation = ships.find((ship) => ship.status === 'on-station');
    return onStation || ships[0];
  };

  const advisory = getLatestCableAdvisory(cable.id);
  const repairShip = getPriorityRepairShip(cable.id);
  const healthRecord = getCableHealthRecord(cable.id);

  let statusLabel: string;
  let statusBadge: string;
  if (healthRecord?.status === 'fault') {
    statusLabel = t('popups.cable.fault');
    statusBadge = 'high';
  } else if (healthRecord?.status === 'degraded') {
    statusLabel = t('popups.cable.degraded');
    statusBadge = 'elevated';
  } else if (advisory) {
    statusLabel = advisory.severity === 'fault' ? t('popups.cable.fault') : t('popups.cable.degraded');
    statusBadge = advisory.severity === 'fault' ? 'high' : 'elevated';
  } else {
    statusLabel = t('popups.cable.active');
    statusBadge = 'low';
  }
  const repairEta = repairShip?.eta || advisory?.repairEta;

  return `
    <div class="popup-header cable">
      <span class="popup-title">🌐 ${escapeHtml(cable.name.toUpperCase())}</span>
      <span class="popup-badge ${statusBadge}">${cable.major ? t('popups.cable.major') : t('popups.cable.cable')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${t('popups.cable.subtitle')}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${t('popups.cable.type')}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.waypoints')}</span>
          <span class="stat-value">${cable.points.length}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.status')}</span>
          <span class="stat-value">${escapeHtml(statusLabel)}</span>
        </div>
        ${repairEta ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.repairEta')}</span>
          <span class="stat-value">${escapeHtml(repairEta)}</span>
        </div>
        ` : ''}
      </div>
      ${advisory ? `
        <div class="popup-section">
          <span class="section-label">${t('popups.cable.advisory')}</span>
          <div class="popup-tags">
            <span class="popup-tag">${escapeHtml(advisory.title)}</span>
            <span class="popup-tag">${escapeHtml(advisory.impact)}</span>
          </div>
          <p class="popup-description">${escapeHtml(advisory.description)}</p>
        </div>
      ` : ''}
      ${repairShip ? `
        <div class="popup-section">
          <span class="section-label">${t('popups.cable.repairDeployment')}</span>
          <div class="popup-tags">
            <span class="popup-tag">${escapeHtml(repairShip.name)}</span>
            <span class="popup-tag">${repairShip.status === 'on-station' ? t('popups.cable.repairStatus.onStation') : t('popups.cable.repairStatus.enRoute')}</span>
          </div>
          <p class="popup-description">${escapeHtml(repairShip.note || t('popups.repairShip.note'))}</p>
        </div>
      ` : ''}
      ${healthRecord?.evidence?.length ? `
        <div class="popup-section">
          <span class="section-label">${t('popups.cable.health.evidence')}</span>
          <ul class="evidence-list">
            ${healthRecord.evidence.map((e) => `<li class="evidence-item"><strong>${escapeHtml(e.source)}</strong>: ${escapeHtml(e.summary)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      <p class="popup-description">${t('popups.cable.description')}</p>
    </div>
  `;
}

export function renderCableAdvisoryPopup(advisory: CableAdvisory): string {
  const cable = UNDERSEA_CABLES.find((item) => item.id === advisory.cableId);
  const timeAgo = getTimeAgo(advisory.reported);
  const statusLabel = advisory.severity === 'fault' ? t('popups.cable.fault') : t('popups.cable.degraded');

  return `
    <div class="popup-header cable">
      <span class="popup-title">🚨 ${escapeHtml(cable?.name.toUpperCase() || advisory.cableId.toUpperCase())}</span>
      <span class="popup-badge ${advisory.severity === 'fault' ? 'high' : 'elevated'}">${statusLabel}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(advisory.title)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.cableAdvisory.reported')}</span>
          <span class="stat-value">${timeAgo}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.cableAdvisory.impact')}</span>
          <span class="stat-value">${escapeHtml(advisory.impact)}</span>
        </div>
        ${advisory.repairEta ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.cableAdvisory.eta')}</span>
          <span class="stat-value">${escapeHtml(advisory.repairEta)}</span>
        </div>
        ` : ''}
      </div>
      <p class="popup-description">${escapeHtml(advisory.description)}</p>
    </div>
  `;
}

export function renderRepairShipPopup(ship: RepairShip): string {
  const cable = UNDERSEA_CABLES.find((item) => item.id === ship.cableId);

  return `
    <div class="popup-header cable">
      <span class="popup-title">🚢 ${escapeHtml(ship.name.toUpperCase())}</span>
      <span class="popup-badge elevated">${t('popups.repairShip.badge')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(cable?.name || ship.cableId)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.status')}</span>
          <span class="stat-value">${ship.status === 'on-station' ? t('popups.repairShip.status.onStation') : t('popups.repairShip.status.enRoute')}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.cableAdvisory.eta')}</span>
          <span class="stat-value">${escapeHtml(ship.eta)}</span>
        </div>
        ${ship.operator ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.operator')}</span>
          <span class="stat-value">${escapeHtml(ship.operator)}</span>
        </div>
        ` : ''}
      </div>
      <p class="popup-description">${escapeHtml(ship.note || t('popups.repairShip.description'))}</p>
    </div>
  `;
}

export function renderDatacenterPopup(dc: AIDataCenter): string {
  const statusColors: Record<string, string> = {
    'existing': 'normal',
    'planned': 'elevated',
    'decommissioned': 'low',
  };
  const statusLabels: Record<string, string> = {
    'existing': t('popups.datacenter.status.existing'),
    'planned': t('popups.datacenter.status.planned'),
    'decommissioned': t('popups.datacenter.status.decommissioned'),
  };

  const formatNumber = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
    return n.toString();
  };

  return `
    <div class="popup-header datacenter ${dc.status}">
      <span class="popup-title">🖥️ ${escapeHtml(dc.name)}</span>
      <span class="popup-badge ${statusColors[dc.status] || 'normal'}">${statusLabels[dc.status] || t('popups.datacenter.status.unknown')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(dc.owner)} • ${escapeHtml(dc.country)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.gpuChipCount')}</span>
          <span class="stat-value">${formatNumber(dc.chipCount)}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.chipType')}</span>
          <span class="stat-value">${escapeHtml(dc.chipType || t('popups.unknown'))}</span>
        </div>
        ${dc.powerMW ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.power')}</span>
          <span class="stat-value">${dc.powerMW.toFixed(0)} MW</span>
        </div>
        ` : ''}
        ${dc.sector ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.sector')}</span>
          <span class="stat-value">${escapeHtml(dc.sector)}</span>
        </div>
        ` : ''}
      </div>
      ${dc.note ? `<p class="popup-description">${escapeHtml(dc.note)}</p>` : ''}
      <div class="popup-attribution">${t('popups.datacenter.attribution')}</div>
    </div>
  `;
}

interface DatacenterClusterData {
  items: AIDataCenter[];
  region: string;
  country: string;
  count?: number;
  totalChips?: number;
  totalPowerMW?: number;
  existingCount?: number;
  plannedCount?: number;
  sampled?: boolean;
}

export function renderDatacenterClusterPopup(data: DatacenterClusterData): string {
  const totalCount = data.count ?? data.items.length;
  const totalChips = data.totalChips ?? data.items.reduce((sum, dc) => sum + dc.chipCount, 0);
  const totalPower = data.totalPowerMW ?? data.items.reduce((sum, dc) => sum + (dc.powerMW || 0), 0);
  const existingCount = data.existingCount ?? data.items.filter(dc => dc.status === 'existing').length;
  const plannedCount = data.plannedCount ?? data.items.filter(dc => dc.status === 'planned').length;

  const formatNumber = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
    return n.toString();
  };

  const dcListHtml = data.items.slice(0, 8).map(dc => `
    <div class="cluster-item">
      <span class="cluster-item-icon">${dc.status === 'planned' ? '🔨' : '🖥️'}</span>
      <div class="cluster-item-info">
        <span class="cluster-item-name">${escapeHtml(dc.name.slice(0, 40))}${dc.name.length > 40 ? '...' : ''}</span>
        <span class="cluster-item-detail">${escapeHtml(dc.owner)} • ${formatNumber(dc.chipCount)} ${t('popups.datacenter.chips')}</span>
      </div>
    </div>
  `).join('');

  return `
    <div class="popup-header datacenter cluster">
      <span class="popup-title">🖥️ ${t('popups.datacenter.cluster.title', { count: String(totalCount) })}</span>
      <span class="popup-badge elevated">${escapeHtml(data.region)}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(data.country)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.cluster.totalChips')}</span>
          <span class="stat-value">${formatNumber(totalChips)}</span>
        </div>
        ${totalPower > 0 ? `
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.cluster.totalPower')}</span>
          <span class="stat-value">${totalPower.toFixed(0)} MW</span>
        </div>
        ` : ''}
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.cluster.operational')}</span>
          <span class="stat-value">${existingCount}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.datacenter.cluster.planned')}</span>
          <span class="stat-value">${plannedCount}</span>
        </div>
      </div>
      <div class="cluster-list">
        ${dcListHtml}
      </div>
      ${totalCount > 8 ? `<p class="popup-more">${t('popups.datacenter.cluster.moreDataCenters', { count: String(Math.max(0, totalCount - 8)) })}</p>` : ''}
      ${data.sampled ? `<p class="popup-more">${t('popups.datacenter.cluster.sampledSites', { count: String(data.items.length) })}</p>` : ''}
      <div class="popup-attribution">${t('popups.datacenter.attribution')}</div>
    </div>
  `;
}

export function renderPortPopup(port: Port): string {
  const typeLabels: Record<string, string> = {
    container: t('popups.port.types.container'),
    oil: t('popups.port.types.oil'),
    lng: t('popups.port.types.lng'),
    naval: t('popups.port.types.naval'),
    mixed: t('popups.port.types.mixed'),
    bulk: t('popups.port.types.bulk'),
  };
  const typeColors: Record<string, string> = {
    container: 'elevated',
    oil: 'high',
    lng: 'high',
    naval: 'elevated',
    mixed: 'normal',
    bulk: 'low',
  };
  const typeIcons: Record<string, string> = {
    container: '🏭',
    oil: '🛢️',
    lng: '🔥',
    naval: '⚓',
    mixed: '🚢',
    bulk: '📦',
  };

  const rankSection = port.rank
    ? `<div class="popup-stat"><span class="stat-label">${t('popups.port.worldRank')}</span><span class="stat-value">#${port.rank}</span></div>`
    : '';

  return `
    <div class="popup-header port ${escapeHtml(port.type)}">
      <span class="popup-icon">${typeIcons[port.type] || '🚢'}</span>
      <span class="popup-title">${escapeHtml(port.name.toUpperCase())}</span>
      <span class="popup-badge ${typeColors[port.type] || 'normal'}">${typeLabels[port.type] || port.type.toUpperCase()}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(port.country)}</div>
      <div class="popup-stats">
        ${rankSection}
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${typeLabels[port.type] || port.type.toUpperCase()}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${port.lat.toFixed(2)}°, ${port.lon.toFixed(2)}°</span>
        </div>
      </div>
      <p class="popup-description">${escapeHtml(port.note)}</p>
    </div>
  `;
}

export function renderWaterwayPopup(waterway: StrategicWaterway): string {
  return `
    <div class="popup-header waterway">
      <span class="popup-title">${escapeHtml(waterway.name)}</span>
      <span class="popup-badge elevated">${t('popups.strategic')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      ${waterway.description ? `<p class="popup-description">${escapeHtml(waterway.description)}</p>` : ''}
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${waterway.lat.toFixed(2)}°, ${waterway.lon.toFixed(2)}°</span>
        </div>
      </div>
    </div>
  `;
}

export function renderOutagePopup(outage: InternetOutage): string {
  const severityColors: Record<string, string> = {
    'total': 'high',
    'major': 'elevated',
    'partial': 'low',
  };
  const severityLabels: Record<string, string> = {
    'total': t('popups.outage.levels.total'),
    'major': t('popups.outage.levels.major'),
    'partial': t('popups.outage.levels.partial'),
  };
  const timeAgo = getTimeAgo(outage.pubDate);

  return `
    <div class="popup-header outage ${escapeHtml(outage.severity)}">
      <span class="popup-title">📡 ${escapeHtml(outage.country.toUpperCase())}</span>
      <span class="popup-badge ${severityColors[outage.severity] || 'low'}">${severityLabels[outage.severity] || t('popups.outage.levels.disruption')}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${escapeHtml(outage.title)}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.severity')}</span>
          <span class="stat-value">${escapeHtml(outage.severity.toUpperCase())}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.outage.reported')}</span>
          <span class="stat-value">${timeAgo}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.coordinates')}</span>
          <span class="stat-value">${outage.lat.toFixed(2)}°, ${outage.lon.toFixed(2)}°</span>
        </div>
      </div>
      ${outage.categories && outage.categories.length > 0 ? `
        <div class="popup-section">
          <span class="section-label">${t('popups.outage.categories')}</span>
          <div class="popup-tags">
            ${outage.categories.slice(0, 5).map(c => `<span class="popup-tag">${escapeHtml(c)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
      <p class="popup-description">${escapeHtml(outage.description.slice(0, 250))}${outage.description.length > 250 ? '...' : ''}</p>
      <a href="${sanitizeUrl(outage.link)}" target="_blank" class="popup-link">${t('popups.outage.readReport')} →</a>
    </div>
  `;
}

export function renderAisPopup(event: AisDisruptionEvent): string {
  const typeLabel = event.type === 'gap_spike' ? t('popups.aisGapSpike') : t('popups.chokepointCongestion');
  const changeLabel = event.type === 'gap_spike' ? t('popups.darkening') : t('popups.density');
  const countLabel = event.type === 'gap_spike' ? t('popups.darkShips') : t('popups.vesselCount');
  const countValue = event.type === 'gap_spike'
    ? event.darkShips?.toString() || '—'
    : event.vesselCount?.toString() || '—';

  return `
    <div class="popup-header ais">
      <span class="popup-title">${escapeHtml(event.name.toUpperCase())}</span>
      <span class="popup-badge ${escapeHtml(event.severity)}">${escapeHtml(event.severity.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-subtitle">${typeLabel}</div>
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${changeLabel}</span>
          <span class="stat-value">${event.changePct}% ↑</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${countLabel}</span>
          <span class="stat-value">${countValue}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.window')}</span>
          <span class="stat-value">${event.windowHours}H</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.region')}</span>
          <span class="stat-value">${escapeHtml(event.region || `${event.lat.toFixed(2)}°, ${event.lon.toFixed(2)}°`)}</span>
        </div>
      </div>
      <p class="popup-description">${escapeHtml(event.description)}</p>
    </div>
  `;
}
