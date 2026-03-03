import { escapeHtml, sanitizeUrl } from '@/utils/sanitize';
import { t } from '@/services/i18n';
import { getTimeAgo } from './PopupUtils';

interface IranEventPopupData {
  id: string;
  title: string;
  category: string;
  sourceUrl: string;
  latitude: number;
  longitude: number;
  locationName: string;
  timestamp: string | number;
  severity: string;
  relatedEvents?: IranEventPopupData[];
}

interface GpsJammingPopupData {
  h3: string;
  lat: number;
  lon: number;
  level: 'medium' | 'high';
  pct: number;
  good: number;
  bad: number;
  total: number;
}

function normalizeSeverity(s: string): 'high' | 'medium' | 'low' {
  const v = (s || '').trim().toLowerCase();
  if (v === 'high') return 'high';
  if (v === 'medium') return 'medium';
  return 'low';
}

export function renderIranEventPopup(event: IranEventPopupData): string {
  const severity = normalizeSeverity(event.severity);
  const timeAgo = event.timestamp ? getTimeAgo(new Date(event.timestamp)) : '';
  const safeUrl = sanitizeUrl(event.sourceUrl);

  const relatedHtml = event.relatedEvents && event.relatedEvents.length > 0 ? `
      <div class="popup-section">
        <span class="section-label">${t('popups.iranEvent.relatedEvents')}</span>
        <ul class="cluster-list">
          ${event.relatedEvents.map(r => {
            const rSev = normalizeSeverity(r.severity);
            const rTime = r.timestamp ? getTimeAgo(new Date(r.timestamp)) : '';
            const rTitle = r.title.length > 60 ? r.title.slice(0, 60) + '…' : r.title;
            return `<li class="cluster-item"><span class="popup-badge ${rSev}" style="font-size:9px;padding:1px 4px;">${escapeHtml(rSev.toUpperCase())}</span> ${escapeHtml(rTitle)}${rTime ? ` <span style="color:var(--text-muted);font-size:10px;">${escapeHtml(rTime)}</span>` : ''}</li>`;
          }).join('')}
        </ul>
      </div>` : '';

  return `
    <div class="popup-header iranEvent ${severity}">
      <span class="popup-title">${escapeHtml(event.title)}</span>
      <span class="popup-badge ${severity}">${escapeHtml(severity.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.type')}</span>
          <span class="stat-value">${escapeHtml(event.category)}</span>
        </div>
        ${event.locationName ? `<div class="popup-stat">
          <span class="stat-label">${t('popups.location')}</span>
          <span class="stat-value">${escapeHtml(event.locationName)}</span>
        </div>` : ''}
        ${timeAgo ? `<div class="popup-stat">
          <span class="stat-label">${t('popups.time')}</span>
          <span class="stat-value">${escapeHtml(timeAgo)}</span>
        </div>` : ''}
      </div>
      ${relatedHtml}
      ${safeUrl ? `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer nofollow" class="popup-link">${t('popups.source')} →</a>` : ''}
    </div>
  `;
}

export function renderGpsJammingPopup(data: GpsJammingPopupData): string {
  const isHigh = data.level === 'high';
  const badgeClass = isHigh ? 'critical' : 'medium';
  const headerColor = isHigh ? '#ff5050' : '#ffb432';
  return `
    <div class="popup-header" style="background:${headerColor}">
      <span class="popup-title">${t('popups.gpsJamming.title')}</span>
      <span class="popup-badge ${badgeClass}">${escapeHtml(data.level.toUpperCase())}</span>
      <button class="popup-close">×</button>
    </div>
    <div class="popup-body">
      <div class="popup-stats">
        <div class="popup-stat">
          <span class="stat-label">${t('popups.gpsJamming.interference')}</span>
          <span class="stat-value">${data.pct}%</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.gpsJamming.aircraftAffected')}</span>
          <span class="stat-value">${data.bad} / ${data.total}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.gpsJamming.aircraftNormal')}</span>
          <span class="stat-value">${data.good}</span>
        </div>
        <div class="popup-stat">
          <span class="stat-label">${t('popups.gpsJamming.h3Hex')}</span>
          <span class="stat-value" style="font-size:10px">${escapeHtml(data.h3)}</span>
        </div>
      </div>
    </div>
  `;
}
