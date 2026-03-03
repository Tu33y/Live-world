import { t } from '@/services/i18n';
import { SITE_VARIANT } from '@/config';

export function showLayerHelp(container: HTMLElement): void {
  const existing = container.querySelector('.layer-help-popup');
  if (existing) {
    existing.remove();
    return;
  }

  const popup = document.createElement('div');
  popup.className = 'layer-help-popup';

  const label = (layerKey: string): string => t(`components.deckgl.layers.${layerKey}`).toUpperCase();
  const staticLabel = (labelKey: string): string => t(`components.deckgl.layerHelp.labels.${labelKey}`).toUpperCase();
  const helpItem = (layerLabel: string, descriptionKey: string): string =>
    `<div class="layer-help-item"><span>${layerLabel}</span> ${t(`components.deckgl.layerHelp.descriptions.${descriptionKey}`)}</div>`;
  const helpSection = (titleKey: string, items: string[], noteKey?: string): string => `
    <div class="layer-help-section">
      <div class="layer-help-title">${t(`components.deckgl.layerHelp.sections.${titleKey}`)}</div>
      ${items.join('')}
      ${noteKey ? `<div class="layer-help-note">${t(`components.deckgl.layerHelp.notes.${noteKey}`)}</div>` : ''}
    </div>
  `;
  const helpHeader = `
    <div class="layer-help-header">
      <span>${t('components.deckgl.layerHelp.title')}</span>
      <button class="layer-help-close">×</button>
    </div>
  `;

  const techHelpContent = `
    ${helpHeader}
    <div class="layer-help-content">
      ${helpSection('techEcosystem', [
        helpItem(label('startupHubs'), 'techStartupHubs'),
        helpItem(label('cloudRegions'), 'techCloudRegions'),
        helpItem(label('techHQs'), 'techHQs'),
        helpItem(label('accelerators'), 'techAccelerators'),
        helpItem(label('techEvents'), 'techEvents'),
      ])}
      ${helpSection('infrastructure', [
        helpItem(label('underseaCables'), 'infraCables'),
        helpItem(label('aiDataCenters'), 'infraDatacenters'),
        helpItem(label('internetOutages'), 'infraOutages'),
        helpItem(label('cyberThreats'), 'techCyberThreats'),
      ])}
      ${helpSection('naturalEconomic', [
        helpItem(label('naturalEvents'), 'naturalEventsTech'),
        helpItem(label('fires'), 'techFires'),
        helpItem(staticLabel('countries'), 'countriesOverlay'),
        helpItem(label('dayNight'), 'dayNight'),
      ])}
    </div>
  `;

  const financeHelpContent = `
    ${helpHeader}
    <div class="layer-help-content">
      ${helpSection('financeCore', [
        helpItem(label('stockExchanges'), 'financeExchanges'),
        helpItem(label('financialCenters'), 'financeCenters'),
        helpItem(label('centralBanks'), 'financeCentralBanks'),
        helpItem(label('commodityHubs'), 'financeCommodityHubs'),
        helpItem(label('gulfInvestments'), 'financeGulfInvestments'),
      ])}
      ${helpSection('infrastructureRisk', [
        helpItem(label('underseaCables'), 'financeCables'),
        helpItem(label('pipelines'), 'financePipelines'),
        helpItem(label('internetOutages'), 'financeOutages'),
        helpItem(label('cyberThreats'), 'financeCyberThreats'),
        helpItem(label('tradeRoutes'), 'tradeRoutes'),
      ])}
      ${helpSection('macroContext', [
        helpItem(label('economicCenters'), 'economicCenters'),
        helpItem(label('strategicWaterways'), 'macroWaterways'),
        helpItem(label('weatherAlerts'), 'weatherAlertsMarket'),
        helpItem(label('naturalEvents'), 'naturalEventsMacro'),
        helpItem(label('dayNight'), 'dayNight'),
      ])}
    </div>
  `;

  const fullHelpContent = `
    ${helpHeader}
    <div class="layer-help-content">
      ${helpSection('timeFilter', [
        helpItem(staticLabel('timeRecent'), 'timeRecent'),
        helpItem(staticLabel('timeExtended'), 'timeExtended'),
      ], 'timeAffects')}
      ${helpSection('geopolitical', [
        helpItem(label('conflictZones'), 'geoConflicts'),
        helpItem(label('intelHotspots'), 'geoHotspots'),
        helpItem(staticLabel('sanctions'), 'geoSanctions'),
        helpItem(label('protests'), 'geoProtests'),
        helpItem(label('ucdpEvents'), 'geoUcdpEvents'),
        helpItem(label('displacementFlows'), 'geoDisplacement'),
      ])}
      ${helpSection('militaryStrategic', [
        helpItem(label('militaryBases'), 'militaryBases'),
        helpItem(label('nuclearSites'), 'militaryNuclear'),
        helpItem(label('gammaIrradiators'), 'militaryIrradiators'),
        helpItem(label('militaryActivity'), 'militaryActivity'),
        helpItem(label('spaceports'), 'militarySpaceports'),
      ])}
      ${helpSection('infrastructure', [
        helpItem(label('underseaCables'), 'infraCablesFull'),
        helpItem(label('pipelines'), 'infraPipelinesFull'),
        helpItem(label('internetOutages'), 'infraOutages'),
        helpItem(label('aiDataCenters'), 'infraDatacentersFull'),
        helpItem(label('cyberThreats'), 'infraCyberThreats'),
      ])}
      ${helpSection('transport', [
        helpItem(label('shipTraffic'), 'transportShipping'),
        helpItem(label('tradeRoutes'), 'tradeRoutes'),
        helpItem(label('flightDelays'), 'transportDelays'),
      ])}
      ${helpSection('naturalEconomic', [
        helpItem(label('naturalEvents'), 'naturalEventsFull'),
        helpItem(label('fires'), 'firesFull'),
        helpItem(label('weatherAlerts'), 'weatherAlerts'),
        helpItem(label('climateAnomalies'), 'climateAnomalies'),
        helpItem(label('economicCenters'), 'economicCenters'),
        helpItem(label('criticalMinerals'), 'mineralsFull'),
      ])}
      ${helpSection('overlays', [
        helpItem(label('dayNight'), 'dayNight'),
        helpItem(staticLabel('countries'), 'countriesOverlay'),
        helpItem(label('strategicWaterways'), 'waterwaysLabels'),
      ])}
    </div>
  `;

  popup.innerHTML = SITE_VARIANT === 'tech'
    ? techHelpContent
    : SITE_VARIANT === 'finance'
    ? financeHelpContent
    : fullHelpContent;

  popup.querySelector('.layer-help-close')?.addEventListener('click', () => popup.remove());

  const content = popup.querySelector('.layer-help-content');
  if (content) {
    content.addEventListener('wheel', (e) => e.stopPropagation(), { passive: false });
    content.addEventListener('touchmove', (e) => e.stopPropagation(), { passive: false });
  }

  setTimeout(() => {
    const closeHandler = (e: MouseEvent) => {
      if (!popup.contains(e.target as Node)) {
        popup.remove();
        document.removeEventListener('click', closeHandler);
      }
    };
    document.addEventListener('click', closeHandler);
  }, 100);

  container.appendChild(popup);
}
