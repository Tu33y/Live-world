import { t } from '@/services/i18n';
import { SITE_VARIANT } from '@/config';
import type { MapLayers, TimeRange } from '@/types';

export function createTimeSlider(
  container: HTMLElement,
  currentTimeRange: TimeRange,
  onSetTimeRange: (range: TimeRange) => void
): HTMLElement {
  const slider = document.createElement('div');
  slider.className = 'time-slider deckgl-time-slider';
  slider.innerHTML = `
    <div class="time-options">
      <button class="time-btn ${currentTimeRange === '1h' ? 'active' : ''}" data-range="1h">1h</button>
      <button class="time-btn ${currentTimeRange === '6h' ? 'active' : ''}" data-range="6h">6h</button>
      <button class="time-btn ${currentTimeRange === '24h' ? 'active' : ''}" data-range="24h">24h</button>
      <button class="time-btn ${currentTimeRange === '48h' ? 'active' : ''}" data-range="48h">48h</button>
      <button class="time-btn ${currentTimeRange === '7d' ? 'active' : ''}" data-range="7d">7d</button>
      <button class="time-btn ${currentTimeRange === 'all' ? 'active' : ''}" data-range="all">${t('components.deckgl.timeAll')}</button>
    </div>
  `;

  slider.querySelectorAll('.time-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const range = (btn as HTMLElement).dataset.range as TimeRange;
      onSetTimeRange(range);
    });
  });

  container.appendChild(slider);
  return slider;
}

export function updateTimeSliderButtons(slider: HTMLElement, currentTimeRange: TimeRange): void {
  slider.querySelectorAll('.time-btn').forEach((btn) => {
    const range = (btn as HTMLElement).dataset.range as TimeRange | undefined;
    btn.classList.toggle('active', range === currentTimeRange);
  });
}

export function createLayerToggles(
  container: HTMLElement,
  layers: MapLayers,
  callbacks: {
    onToggle: (layer: keyof MapLayers, enabled: boolean) => void;
    onShowHelp: () => void;
  }
): HTMLElement {
  const toggles = document.createElement('div');
  toggles.className = 'layer-toggles deckgl-layer-toggles';

  const layerConfig = SITE_VARIANT === 'tech'
    ? [
      { key: 'startupHubs', label: t('components.deckgl.layers.startupHubs'), icon: '&#128640;' },
      { key: 'techHQs', label: t('components.deckgl.layers.techHQs'), icon: '&#127970;' },
      { key: 'accelerators', label: t('components.deckgl.layers.accelerators'), icon: '&#9889;' },
      { key: 'cloudRegions', label: t('components.deckgl.layers.cloudRegions'), icon: '&#9729;' },
      { key: 'datacenters', label: t('components.deckgl.layers.aiDataCenters'), icon: '&#128421;' },
      { key: 'cables', label: t('components.deckgl.layers.underseaCables'), icon: '&#128268;' },
      { key: 'outages', label: t('components.deckgl.layers.internetOutages'), icon: '&#128225;' },
      { key: 'cyberThreats', label: t('components.deckgl.layers.cyberThreats'), icon: '&#128737;' },
      { key: 'techEvents', label: t('components.deckgl.layers.techEvents'), icon: '&#128197;' },
      { key: 'natural', label: t('components.deckgl.layers.naturalEvents'), icon: '&#127755;' },
      { key: 'fires', label: t('components.deckgl.layers.fires'), icon: '&#128293;' },
      { key: 'dayNight', label: t('components.deckgl.layers.dayNight'), icon: '&#127763;' },
    ]
    : SITE_VARIANT === 'finance'
    ? [
        { key: 'stockExchanges', label: t('components.deckgl.layers.stockExchanges'), icon: '&#127963;' },
        { key: 'financialCenters', label: t('components.deckgl.layers.financialCenters'), icon: '&#128176;' },
        { key: 'centralBanks', label: t('components.deckgl.layers.centralBanks'), icon: '&#127974;' },
        { key: 'commodityHubs', label: t('components.deckgl.layers.commodityHubs'), icon: '&#128230;' },
        { key: 'gulfInvestments', label: t('components.deckgl.layers.gulfInvestments'), icon: '&#127760;' },
        { key: 'tradeRoutes', label: t('components.deckgl.layers.tradeRoutes'), icon: '&#128674;' },
        { key: 'cables', label: t('components.deckgl.layers.underseaCables'), icon: '&#128268;' },
        { key: 'pipelines', label: t('components.deckgl.layers.pipelines'), icon: '&#128738;' },
        { key: 'outages', label: t('components.deckgl.layers.internetOutages'), icon: '&#128225;' },
        { key: 'weather', label: t('components.deckgl.layers.weatherAlerts'), icon: '&#9928;' },
        { key: 'economic', label: t('components.deckgl.layers.economicCenters'), icon: '&#128176;' },
        { key: 'waterways', label: t('components.deckgl.layers.strategicWaterways'), icon: '&#9875;' },
        { key: 'natural', label: t('components.deckgl.layers.naturalEvents'), icon: '&#127755;' },
        { key: 'cyberThreats', label: t('components.deckgl.layers.cyberThreats'), icon: '&#128737;' },
        { key: 'dayNight', label: t('components.deckgl.layers.dayNight'), icon: '&#127763;' },
      ]
    : SITE_VARIANT === 'happy'
    ? [
        { key: 'positiveEvents', label: 'Positive Events', icon: '&#127775;' },
        { key: 'kindness', label: 'Acts of Kindness', icon: '&#128154;' },
        { key: 'happiness', label: 'World Happiness', icon: '&#128522;' },
        { key: 'speciesRecovery', label: 'Species Recovery', icon: '&#128062;' },
        { key: 'renewableInstallations', label: 'Clean Energy', icon: '&#9889;' },
      ]
    : [
      { key: 'iranAttacks', label: t('components.deckgl.layers.iranAttacks'), icon: '&#127919;' },
      { key: 'hotspots', label: t('components.deckgl.layers.intelHotspots'), icon: '&#127919;' },
      { key: 'conflicts', label: t('components.deckgl.layers.conflictZones'), icon: '&#9876;' },
      { key: 'bases', label: t('components.deckgl.layers.militaryBases'), icon: '&#127963;' },
      { key: 'nuclear', label: t('components.deckgl.layers.nuclearSites'), icon: '&#9762;' },
      { key: 'irradiators', label: t('components.deckgl.layers.gammaIrradiators'), icon: '&#9888;' },
      { key: 'spaceports', label: t('components.deckgl.layers.spaceports'), icon: '&#128640;' },
      { key: 'cables', label: t('components.deckgl.layers.underseaCables'), icon: '&#128268;' },
      { key: 'pipelines', label: t('components.deckgl.layers.pipelines'), icon: '&#128738;' },
      { key: 'datacenters', label: t('components.deckgl.layers.aiDataCenters'), icon: '&#128421;' },
      { key: 'military', label: t('components.deckgl.layers.militaryActivity'), icon: '&#9992;' },
      { key: 'ais', label: t('components.deckgl.layers.shipTraffic'), icon: '&#128674;' },
      { key: 'tradeRoutes', label: t('components.deckgl.layers.tradeRoutes'), icon: '&#9875;' },
      { key: 'flights', label: t('components.deckgl.layers.flightDelays'), icon: '&#9992;' },
      { key: 'protests', label: t('components.deckgl.layers.protests'), icon: '&#128226;' },
      { key: 'ucdpEvents', label: t('components.deckgl.layers.ucdpEvents'), icon: '&#9876;' },
      { key: 'displacement', label: t('components.deckgl.layers.displacementFlows'), icon: '&#128101;' },
      { key: 'climate', label: t('components.deckgl.layers.climateAnomalies'), icon: '&#127787;' },
      { key: 'weather', label: t('components.deckgl.layers.weatherAlerts'), icon: '&#9928;' },
      { key: 'outages', label: t('components.deckgl.layers.internetOutages'), icon: '&#128225;' },
      { key: 'cyberThreats', label: t('components.deckgl.layers.cyberThreats'), icon: '&#128737;' },
      { key: 'natural', label: t('components.deckgl.layers.naturalEvents'), icon: '&#127755;' },
      { key: 'fires', label: t('components.deckgl.layers.fires'), icon: '&#128293;' },
      { key: 'waterways', label: t('components.deckgl.layers.strategicWaterways'), icon: '&#9875;' },
      { key: 'economic', label: t('components.deckgl.layers.economicCenters'), icon: '&#128176;' },
      { key: 'minerals', label: t('components.deckgl.layers.criticalMinerals'), icon: '&#128142;' },
      { key: 'gpsJamming', label: t('components.deckgl.layers.gpsJamming'), icon: '&#128225;' },
      { key: 'dayNight', label: t('components.deckgl.layers.dayNight'), icon: '&#127763;' },
    ];

  toggles.innerHTML = `
    <div class="toggle-header">
      <span>${t('components.deckgl.layersTitle')}</span>
      <button class="layer-help-btn" title="${t('components.deckgl.layerGuide')}">?</button>
      <button class="toggle-collapse">&#9660;</button>
    </div>
    <div class="toggle-list" style="max-height: 32vh; overflow-y: auto; scrollbar-width: thin;">
      ${layerConfig.map(({ key, label, icon }) => `
        <label class="layer-toggle" data-layer="${key}">
          <input type="checkbox" ${layers[key as keyof MapLayers] ? 'checked' : ''}>
          <span class="toggle-icon">${icon}</span>
          <span class="toggle-label">${label}</span>
        </label>
      `).join('')}
    </div>
  `;

  container.appendChild(toggles);

  toggles.querySelectorAll('.layer-toggle input').forEach(input => {
    input.addEventListener('change', () => {
      const layer = (input as HTMLInputElement).closest('.layer-toggle')?.getAttribute('data-layer') as keyof MapLayers;
      if (layer) {
        callbacks.onToggle(layer, (input as HTMLInputElement).checked);
      }
    });
  });

  toggles.querySelector('.layer-help-btn')?.addEventListener('click', () => callbacks.onShowHelp());

  const collapseBtn = toggles.querySelector('.toggle-collapse');
  const toggleList = toggles.querySelector('.toggle-list');

  if (toggleList) {
    toggles.addEventListener('wheel', (e) => {
      e.stopPropagation();
      e.preventDefault();
      toggleList.scrollTop += e.deltaY;
    }, { passive: false });
    toggles.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: false });
  }

  collapseBtn?.addEventListener('click', () => {
    toggleList?.classList.toggle('collapsed');
    if (collapseBtn) collapseBtn.innerHTML = toggleList?.classList.contains('collapsed') ? '&#9654;' : '&#9660;';
  });

  return toggles;
}

export function createLegend(container: HTMLElement): HTMLElement {
  const legend = document.createElement('div');
  legend.className = 'map-legend deckgl-legend';

  const shapes = {
    circle: (color: string) => `<svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="${color}"/></svg>`,
    triangle: (color: string) => `<svg width="12" height="12" viewBox="0 0 12 12"><polygon points="6,1 11,10 1,10" fill="${color}"/></svg>`,
    square: (color: string) => `<svg width="12" height="12" viewBox="0 0 12 12"><rect x="1" y="1" width="10" height="10" rx="1" fill="${color}"/></svg>`,
    hexagon: (color: string) => `<svg width="12" height="12" viewBox="0 0 12 12"><polygon points="6,1 10.5,3.5 10.5,8.5 6,11 1.5,8.5 1.5,3.5" fill="${color}"/></svg>`,
  };

  const isLight = document.body.getAttribute('data-theme') === 'light';
  const legendItems = SITE_VARIANT === 'tech'
    ? [
        { shape: shapes.circle(isLight ? 'rgb(22, 163, 74)' : 'rgb(0, 255, 150)'), label: t('components.deckgl.legend.startupHub') },
        { shape: shapes.circle('rgb(100, 200, 255)'), label: t('components.deckgl.legend.techHQ') },
        { shape: shapes.circle(isLight ? 'rgb(180, 120, 0)' : 'rgb(255, 200, 0)'), label: t('components.deckgl.legend.accelerator') },
        { shape: shapes.circle('rgb(150, 100, 255)'), label: t('components.deckgl.legend.cloudRegion') },
        { shape: shapes.square('rgb(136, 68, 255)'), label: t('components.deckgl.legend.datacenter') },
      ]
    : SITE_VARIANT === 'finance'
    ? [
        { shape: shapes.circle('rgb(255, 215, 80)'), label: t('components.deckgl.legend.stockExchange') },
        { shape: shapes.circle('rgb(0, 220, 150)'), label: t('components.deckgl.legend.financialCenter') },
        { shape: shapes.hexagon('rgb(255, 210, 80)'), label: t('components.deckgl.legend.centralBank') },
        { shape: shapes.square('rgb(255, 150, 80)'), label: t('components.deckgl.legend.commodityHub') },
        { shape: shapes.triangle('rgb(80, 170, 255)'), label: t('components.deckgl.legend.waterway') },
      ]
    : SITE_VARIANT === 'happy'
    ? [
        { shape: shapes.circle('rgb(34, 197, 94)'), label: 'Positive Event' },
        { shape: shapes.circle('rgb(234, 179, 8)'), label: 'Breakthrough' },
        { shape: shapes.circle('rgb(74, 222, 128)'), label: 'Act of Kindness' },
        { shape: shapes.circle('rgb(255, 100, 50)'), label: 'Natural Event' },
        { shape: shapes.square('rgb(34, 180, 100)'), label: 'Happy Country' },
        { shape: shapes.circle('rgb(74, 222, 128)'), label: 'Species Recovery Zone' },
        { shape: shapes.circle('rgb(255, 200, 50)'), label: 'Renewable Installation' },
      ]
    : [
        { shape: shapes.circle('rgb(255, 68, 68)'), label: t('components.deckgl.legend.highAlert') },
        { shape: shapes.circle('rgb(255, 165, 0)'), label: t('components.deckgl.legend.elevated') },
        { shape: shapes.circle(isLight ? 'rgb(180, 120, 0)' : 'rgb(255, 255, 0)'), label: t('components.deckgl.legend.monitoring') },
        { shape: shapes.triangle('rgb(68, 136, 255)'), label: t('components.deckgl.legend.base') },
        { shape: shapes.hexagon(isLight ? 'rgb(180, 120, 0)' : 'rgb(255, 220, 0)'), label: t('components.deckgl.legend.nuclear') },
        { shape: shapes.square('rgb(136, 68, 255)'), label: t('components.deckgl.legend.datacenter') },
      ];

  legend.innerHTML = `
    <span class="legend-label-title">${t('components.deckgl.legend.title')}</span>
    ${legendItems.map(({ shape, label }) => `<span class="legend-item">${shape}<span class="legend-label">${label}</span></span>`).join('')}
  `;

  container.appendChild(legend);
  return legend;
}
