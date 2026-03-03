import maplibregl from 'maplibre-gl';
import type { DeckMapView } from './MapConstants';
import { VIEW_PRESETS } from './MapConstants';

export function createControls(
  container: HTMLElement,
  currentView: DeckMapView,
  onZoomIn: () => void,
  onZoomOut: () => void,
  onResetView: () => void,
  onSetView: (view: DeckMapView) => void,
  t: (key: string) => string
) {
  const controls = document.createElement('div');
  controls.className = 'map-controls deckgl-controls';
  controls.innerHTML = `
    <div class="zoom-controls">
      <button class="map-btn zoom-in" title="${t('components.deckgl.zoomIn')}">+</button>
      <button class="map-btn zoom-out" title="${t('components.deckgl.zoomOut')}">-</button>
      <button class="map-btn zoom-reset" title="${t('components.deckgl.resetView')}">&#8962;</button>
    </div>
    <div class="view-selector">
      <select class="view-select">
        <option value="global">${t('components.deckgl.views.global')}</option>
        <option value="america">${t('components.deckgl.views.americas')}</option>
        <option value="mena">${t('components.deckgl.views.mena')}</option>
        <option value="eu">${t('components.deckgl.views.europe')}</option>
        <option value="asia">${t('components.deckgl.views.asia')}</option>
        <option value="latam">${t('components.deckgl.views.latam')}</option>
        <option value="africa">${t('components.deckgl.views.africa')}</option>
        <option value="oceania">${t('components.deckgl.views.oceania')}</option>
      </select>
    </div>
  `;

  container.appendChild(controls);

  controls.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains('zoom-in')) onZoomIn();
    else if (target.classList.contains('zoom-out')) onZoomOut();
    else if (target.classList.contains('zoom-reset')) onResetView();
  });

  const viewSelect = controls.querySelector('.view-select') as HTMLSelectElement;
  viewSelect.value = currentView;
  viewSelect.addEventListener('change', () => {
    onSetView(viewSelect.value as DeckMapView);
  });

  return { controls, viewSelect };
}
