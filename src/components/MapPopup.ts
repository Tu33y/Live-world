import type { ConflictZone, Hotspot, NewsItem, MilitaryBase, StrategicWaterway, APTGroup, NuclearFacility, EconomicCenter, GammaIrradiator, Pipeline, UnderseaCable, CableAdvisory, RepairShip, InternetOutage, AIDataCenter, AisDisruptionEvent, SocialUnrestEvent, MilitaryFlight, MilitaryVessel, MilitaryFlightCluster, MilitaryVesselCluster, NaturalEvent, Port, Spaceport, CriticalMineralProject, CyberThreat } from '@/types';
import type { AirportDelayAlert } from '@/services/aviation';
import type { Earthquake } from '@/services/earthquakes';
import type { WeatherAlert } from '@/services/weather';
import type { StartupHub, Accelerator, TechHQ, CloudRegion } from '@/config/tech-geo';
import { isMobileDevice } from '@/utils';
import { t } from '@/services/i18n';
import { fetchHotspotContext } from '@/services/gdelt-intel';

import * as Utils from './popups/PopupUtils';
import * as ConflictHotspot from './popups/ConflictHotspotPopups';
import * as MilitaryCyber from './popups/MilitaryCyberPopups';
import * as Infrastructure from './popups/InfrastructurePopups';
import * as Social from './popups/SocialPopups';
import * as Natural from './popups/NaturalPopups';
import * as Tech from './popups/TechPopups';
import * as Finance from './popups/FinancePopups';
import * as Misc from './popups/MiscPopups';
import * as Flight from './popups/FlightPopups';

export type PopupType = 'conflict' | 'hotspot' | 'earthquake' | 'weather' | 'base' | 'waterway' | 'apt' | 'cyberThreat' | 'nuclear' | 'economic' | 'irradiator' | 'pipeline' | 'cable' | 'cable-advisory' | 'repair-ship' | 'outage' | 'datacenter' | 'datacenterCluster' | 'ais' | 'protest' | 'protestCluster' | 'flight' | 'militaryFlight' | 'militaryVessel' | 'militaryFlightCluster' | 'militaryVesselCluster' | 'natEvent' | 'port' | 'spaceport' | 'mineral' | 'startupHub' | 'cloudRegion' | 'techHQ' | 'accelerator' | 'techEvent' | 'techHQCluster' | 'techEventCluster' | 'techActivity' | 'geoActivity' | 'stockExchange' | 'financialCenter' | 'centralBank' | 'commodityHub' | 'iranEvent' | 'gpsJamming';

interface PopupData {
  type: PopupType;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any;
  relatedNews?: NewsItem[];
  x: number;
  y: number;
}

export class MapPopup {
  private container: HTMLElement;
  private popup: HTMLElement | null = null;
  private onClose?: () => void;
  private cableAdvisories: CableAdvisory[] = [];
  private repairShips: RepairShip[] = [];
  private isMobileSheet = false;
  private sheetTouchStartY: number | null = null;
  private sheetCurrentOffset = 0;
  private readonly mobileDismissThreshold = 96;
  private outsideListenerTimeoutId: number | null = null;

  constructor(container: HTMLElement) {
    this.container = container;
  }

  public show(data: PopupData): void {
    this.hide();

    this.isMobileSheet = isMobileDevice();
    this.popup = document.createElement('div');
    this.popup.className = this.isMobileSheet ? 'map-popup map-popup-sheet' : 'map-popup';

    const content = this.renderContent(data);
    this.popup.innerHTML = this.isMobileSheet
      ? `<button class="map-popup-sheet-handle" aria-label="${t('common.close')}"></button>${content}`
      : content;

    const containerRect = this.container.getBoundingClientRect();

    if (this.isMobileSheet) {
      this.popup.style.left = '';
      this.popup.style.top = '';
      this.popup.style.transform = '';
    } else {
      this.positionDesktopPopup(data, containerRect);
    }

    document.body.appendChild(this.popup);

    this.popup.querySelector('.popup-close')?.addEventListener('click', () => this.hide());
    this.popup.querySelector('.map-popup-sheet-handle')?.addEventListener('click', () => this.hide());

    if (this.isMobileSheet) {
      this.popup.addEventListener('touchstart', this.handleSheetTouchStart, { passive: true });
      this.popup.addEventListener('touchmove', this.handleSheetTouchMove, { passive: false });
      this.popup.addEventListener('touchend', this.handleSheetTouchEnd);
      this.popup.addEventListener('touchcancel', this.handleSheetTouchEnd);
      requestAnimationFrame(() => {
        if (!this.popup) return;
        this.popup.classList.add('open');
        this.popup.addEventListener('transitionend', () => {
          if (this.popup) this.popup.style.willChange = 'auto';
        }, { once: true });
      });
    }

    if (this.outsideListenerTimeoutId !== null) {
      window.clearTimeout(this.outsideListenerTimeoutId);
    }
    this.outsideListenerTimeoutId = window.setTimeout(() => {
      document.addEventListener('click', this.handleOutsideClick);
      document.addEventListener('touchstart', this.handleOutsideClick);
      document.addEventListener('keydown', this.handleEscapeKey);
      this.outsideListenerTimeoutId = null;
    }, 0);
  }

  private positionDesktopPopup(data: PopupData, containerRect: DOMRect): void {
    if (!this.popup) return;

    const popupWidth = 380;
    const bottomBuffer = 50;
    const topBuffer = 60;

    this.popup.style.visibility = 'hidden';
    this.popup.style.top = '0';
    this.popup.style.left = '-9999px';
    document.body.appendChild(this.popup);
    const popupHeight = this.popup.offsetHeight;
    document.body.removeChild(this.popup);
    this.popup.style.visibility = '';

    const viewportX = containerRect.left + data.x;
    const viewportY = containerRect.top + data.y;

    const maxX = window.innerWidth - popupWidth - 20;
    let left = viewportX + 20;
    if (left > maxX) {
      left = Math.max(10, viewportX - popupWidth - 20);
    }

    const availableBelow = window.innerHeight - viewportY - bottomBuffer;
    const availableAbove = viewportY - topBuffer;

    let top: number;
    if (availableBelow >= popupHeight) {
      top = viewportY + 10;
    } else if (availableAbove >= popupHeight) {
      top = viewportY - popupHeight - 10;
    } else {
      top = topBuffer;
    }

    top = Math.max(topBuffer, top);
    const maxTop = window.innerHeight - popupHeight - bottomBuffer;
    if (maxTop > topBuffer) {
      top = Math.min(top, maxTop);
    }

    this.popup.style.left = `${left}px`;
    this.popup.style.top = `${top}px`;
  }

  private handleOutsideClick = (e: Event) => {
    if (this.popup && !this.popup.contains(e.target as Node)) {
      this.hide();
    }
  };

  private handleEscapeKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      this.hide();
    }
  };

  private handleSheetTouchStart = (e: TouchEvent): void => {
    if (!this.popup || !this.isMobileSheet || e.touches.length !== 1) return;

    const target = e.target as HTMLElement | null;
    const popupBody = this.popup.querySelector('.popup-body');
    if (target?.closest('.popup-body') && popupBody && popupBody.scrollTop > 0) {
      this.sheetTouchStartY = null;
      return;
    }

    this.sheetTouchStartY = e.touches[0]?.clientY ?? null;
    this.sheetCurrentOffset = 0;
    this.popup.classList.add('dragging');
  };

  private handleSheetTouchMove = (e: TouchEvent): void => {
    if (!this.popup || !this.isMobileSheet || this.sheetTouchStartY === null) return;

    const currentY = e.touches[0]?.clientY;
    if (currentY == null) return;

    const delta = Math.max(0, currentY - this.sheetTouchStartY);
    if (delta <= 0) return;

    this.sheetCurrentOffset = delta;
    this.popup.style.transform = `translate3d(0, ${delta}px, 0)`;
    e.preventDefault();
  };

  private handleSheetTouchEnd = (): void => {
    if (!this.popup || !this.isMobileSheet || this.sheetTouchStartY === null) return;

    const shouldDismiss = this.sheetCurrentOffset >= this.mobileDismissThreshold;
    this.popup.classList.remove('dragging');
    this.sheetTouchStartY = null;

    if (shouldDismiss) {
      this.hide();
      return;
    }

    this.sheetCurrentOffset = 0;
    this.popup.style.transform = '';
    this.popup.classList.add('open');
  };

  public hide(): void {
    if (this.outsideListenerTimeoutId !== null) {
      window.clearTimeout(this.outsideListenerTimeoutId);
      this.outsideListenerTimeoutId = null;
    }

    if (this.popup) {
      this.popup.removeEventListener('touchstart', this.handleSheetTouchStart);
      this.popup.removeEventListener('touchmove', this.handleSheetTouchMove);
      this.popup.removeEventListener('touchend', this.handleSheetTouchEnd);
      this.popup.removeEventListener('touchcancel', this.handleSheetTouchEnd);
      this.popup.remove();
      this.popup = null;
      this.isMobileSheet = false;
      this.sheetTouchStartY = null;
      this.sheetCurrentOffset = 0;
      document.removeEventListener('click', this.handleOutsideClick);
      document.removeEventListener('touchstart', this.handleOutsideClick);
      document.removeEventListener('keydown', this.handleEscapeKey);
      this.onClose?.();
    }
  }

  public setOnClose(callback: () => void): void {
    this.onClose = callback;
  }

  public setCableActivity(advisories: CableAdvisory[], repairShips: RepairShip[]): void {
    this.cableAdvisories = advisories;
    this.repairShips = repairShips;
  }

  private renderContent(data: PopupData): string {
    switch (data.type) {
      case 'conflict':
        return ConflictHotspot.renderConflictPopup(data.data as ConflictZone);
      case 'hotspot':
        return ConflictHotspot.renderHotspotPopup(data.data as Hotspot, data.relatedNews);
      case 'earthquake':
        return Natural.renderEarthquakePopup(data.data as Earthquake);
      case 'weather':
        return Natural.renderWeatherPopup(data.data as WeatherAlert);
      case 'base':
        return MilitaryCyber.renderBasePopup(data.data as MilitaryBase);
      case 'waterway':
        return Infrastructure.renderWaterwayPopup(data.data as StrategicWaterway);
      case 'apt':
        return MilitaryCyber.renderAPTPopup(data.data as APTGroup);
      case 'cyberThreat':
        return MilitaryCyber.renderCyberThreatPopup(data.data as CyberThreat);
      case 'nuclear':
        return MilitaryCyber.renderNuclearPopup(data.data as NuclearFacility);
      case 'economic':
        return Infrastructure.renderEconomicPopup(data.data as EconomicCenter);
      case 'irradiator':
        return MilitaryCyber.renderIrradiatorPopup(data.data as GammaIrradiator);
      case 'pipeline':
        return Infrastructure.renderPipelinePopup(data.data as Pipeline);
      case 'cable':
        return Infrastructure.renderCablePopup(data.data as UnderseaCable, this.cableAdvisories, this.repairShips);
      case 'cable-advisory':
        return Infrastructure.renderCableAdvisoryPopup(data.data as CableAdvisory);
      case 'repair-ship':
        return Infrastructure.renderRepairShipPopup(data.data as RepairShip);
      case 'outage':
        return Infrastructure.renderOutagePopup(data.data as InternetOutage);
      case 'datacenter':
        return Infrastructure.renderDatacenterPopup(data.data as AIDataCenter);
      case 'datacenterCluster':
        return Infrastructure.renderDatacenterClusterPopup(data.data);
      case 'ais':
        return Infrastructure.renderAisPopup(data.data as AisDisruptionEvent);
      case 'protest':
        return Social.renderProtestPopup(data.data as SocialUnrestEvent);
      case 'protestCluster':
        return Social.renderProtestClusterPopup(data.data);
      case 'flight':
        return Flight.renderFlightPopup(data.data as AirportDelayAlert);
      case 'militaryFlight':
        return MilitaryCyber.renderMilitaryFlightPopup(data.data as MilitaryFlight);
      case 'militaryVessel':
        return MilitaryCyber.renderMilitaryVesselPopup(data.data as MilitaryVessel);
      case 'militaryFlightCluster':
        return MilitaryCyber.renderMilitaryFlightClusterPopup(data.data as MilitaryFlightCluster);
      case 'militaryVesselCluster':
        return MilitaryCyber.renderMilitaryVesselClusterPopup(data.data as MilitaryVesselCluster);
      case 'natEvent':
        return Natural.renderNaturalEventPopup(data.data as NaturalEvent);
      case 'port':
        return Infrastructure.renderPortPopup(data.data as Port);
      case 'spaceport':
        return MilitaryCyber.renderNuclearPopup(data.data); // Fallback to nuclear for spaceport/mineral style if needed, or specific ones
      case 'mineral':
        return MilitaryCyber.renderNuclearPopup(data.data);
      case 'startupHub':
        return Tech.renderStartupHubPopup(data.data as StartupHub);
      case 'cloudRegion':
        return Tech.renderCloudRegionPopup(data.data as CloudRegion);
      case 'techHQ':
        return Tech.renderTechHQPopup(data.data as TechHQ);
      case 'accelerator':
        return Tech.renderAcceleratorPopup(data.data as Accelerator);
      case 'techEvent':
        return Tech.renderTechEventPopup(data.data);
      case 'techHQCluster':
        return Tech.renderTechHQClusterPopup(data.data);
      case 'techEventCluster':
        return Tech.renderTechEventClusterPopup(data.data);
      case 'stockExchange':
        return Finance.renderStockExchangePopup(data.data);
      case 'financialCenter':
        return Finance.renderFinancialCenterPopup(data.data);
      case 'centralBank':
        return Finance.renderCentralBankPopup(data.data);
      case 'commodityHub':
        return Finance.renderCommodityHubPopup(data.data);
      case 'iranEvent':
        return Misc.renderIranEventPopup(data.data);
      case 'gpsJamming':
        return Misc.renderGpsJammingPopup(data.data);
      default:
        return '';
    }
  }

  public async loadHotspotGdeltContext(hotspot: Hotspot): Promise<void> {
    if (!this.popup) return;

    const container = this.popup.querySelector('.hotspot-gdelt-context');
    if (!container) return;

    try {
      const articles = await fetchHotspotContext(hotspot);

      if (!this.popup || !container.isConnected) return;

      if (articles.length === 0) {
        container.innerHTML = `
          <div class="hotspot-gdelt-header">${t('popups.liveIntel')}</div>
          <div class="hotspot-gdelt-loading">${t('popups.noCoverage')}</div>
        `;
        return;
      }

      container.innerHTML = `
        <div class="hotspot-gdelt-header">${t('popups.liveIntel')}</div>
        <div class="hotspot-gdelt-articles">
          ${articles.slice(0, 5).map(article => Utils.renderGdeltArticle(article)).join('')}
        </div>
      `;
    } catch (error) {
      if (container.isConnected) {
        container.innerHTML = `
          <div class="hotspot-gdelt-header">${t('popups.liveIntel')}</div>
          <div class="hotspot-gdelt-loading">${t('common.error')}</div>
        `;
      }
    }
  }
}
