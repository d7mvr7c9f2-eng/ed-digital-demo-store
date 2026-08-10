import { Component } from '@theme/component';
import { clamp, isClickedOutside, isMobileBreakpoint, isTouchDevice } from '@theme/utilities';

const HOTSPOT_OPEN_EVENT = 'tropical-spa:hotspot-open';

/**
 * Wraps every hotspot marker for a single Tropical Spa Hotspots section.
 * Ensures only one product card is open at a time.
 */
class TropicalSpaHotspots extends Component {
  connectedCallback() {
    super.connectedCallback();
    this.addEventListener(HOTSPOT_OPEN_EVENT, this.#handleHotspotOpen);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener(HOTSPOT_OPEN_EVENT, this.#handleHotspotOpen);
  }

  /**
   * Closes every hotspot other than the one that just opened.
   * @param {CustomEvent<{ id: string }>} event
   */
  #handleHotspotOpen = (event) => {
    const hotspots = this.querySelectorAll('tropical-spa-hotspot');

    for (const hotspot of hotspots) {
      if (hotspot instanceof TropicalSpaHotspot && hotspot.dataset.id !== event.detail.id) {
        hotspot.close();
      }
    }
  };
}

/**
 * A single interactive hotspot marker and its product card.
 *
 * Desktop: hover reveals the card. Touch/mobile: tap toggles the card,
 * and tapping outside the hotspot closes it.
 *
 * @typedef {object} Refs
 * @property {HTMLButtonElement} marker
 * @property {HTMLElement} card
 * @extends Component<Refs>
 */
class TropicalSpaHotspot extends Component {
  requiredRefs = ['marker', 'card'];

  connectedCallback() {
    super.connectedCallback();

    const { marker } = this.refs;
    marker.addEventListener('click', this.#handleMarkerClick);
    marker.addEventListener('pointerenter', this.#handlePointerEnter);
    marker.addEventListener('pointerleave', this.#handlePointerLeave);
    this.addEventListener('keydown', this.#handleKeydown);
  }

  disconnectedCallback() {
    super.disconnectedCallback();

    const { marker } = this.refs;
    marker.removeEventListener('click', this.#handleMarkerClick);
    marker.removeEventListener('pointerenter', this.#handlePointerEnter);
    marker.removeEventListener('pointerleave', this.#handlePointerLeave);
    this.removeEventListener('keydown', this.#handleKeydown);
    document.removeEventListener('click', this.#handleDocumentClick);
    this.#clearHoverTimer();
  }

  get isOpen() {
    return this.classList.contains('is-open');
  }

  /** @param {MouseEvent} event */
  #handleMarkerClick = (event) => {
    event.stopPropagation();

    // event.detail is 0 for keyboard-triggered activations (Enter/Space on a
    // focused button). Keep this an "open" rather than a toggle so keyboard
    // users can't immediately re-close the card they just opened; Escape or
    // tabbing away closes it instead. Pointer clicks (mouse or touch) toggle.
    if (event.detail === 0) {
      this.open();
      return;
    }

    this.isOpen ? this.close() : this.open();
  };

  #handlePointerEnter = () => {
    if (isMobileBreakpoint() || isTouchDevice()) return;

    this.#clearHoverTimer();
    this.#hoverTimer = setTimeout(() => this.open(), 100);
  };

  #handlePointerLeave = () => {
    this.#clearHoverTimer();
    if (isMobileBreakpoint() || isTouchDevice()) return;

    this.close();
  };

  /** @param {KeyboardEvent} event */
  #handleKeydown = (event) => {
    if (event.key === 'Escape' && this.isOpen) {
      this.close();
      this.refs.marker.focus();
    }
  };

  #clearHoverTimer() {
    if (this.#hoverTimer) {
      clearTimeout(this.#hoverTimer);
      this.#hoverTimer = null;
    }
  }

  open = () => {
    if (this.isOpen) return;

    this.classList.add('is-open');
    this.refs.marker.setAttribute('aria-expanded', 'true');
    this.refs.card.setAttribute('aria-hidden', 'false');
    this.#positionCard();

    this.dispatchEvent(
      new CustomEvent(HOTSPOT_OPEN_EVENT, { bubbles: true, detail: { id: this.dataset.id ?? '' } })
    );
    document.addEventListener('click', this.#handleDocumentClick);
  };

  close = () => {
    if (!this.isOpen) return;

    this.classList.remove('is-open');
    this.refs.marker.setAttribute('aria-expanded', 'false');
    this.refs.card.setAttribute('aria-hidden', 'true');
    document.removeEventListener('click', this.#handleDocumentClick);
  };

  /** @param {MouseEvent} event */
  #handleDocumentClick = (event) => {
    if (isClickedOutside(event, this)) {
      this.close();
    }
  };

  /**
   * Positions the card so it stays within the image bounds on every edge.
   *
   * The card's CSS containing block is this hotspot's own (translated) box, so
   * the final inline offset is computed in viewport space against the image
   * container for clamping, then converted back to an offset relative to this
   * hotspot's rendered position — matching how its `left`/`top` are resolved.
   */
  #positionCard() {
    const { card } = this.refs;
    const container = this.closest('.tropical-spa-hotspots__markers');
    if (!container) return;

    const EDGE_GAP = 12;
    const containerRect = container.getBoundingClientRect();
    const hotspotRect = this.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();

    let left = hotspotRect.left + hotspotRect.width / 2 - cardRect.width / 2;
    let top = hotspotRect.bottom + EDGE_GAP;

    // Flip above the marker when there isn't room below within the image.
    if (top + cardRect.height > containerRect.bottom - EDGE_GAP) {
      top = hotspotRect.top - cardRect.height - EDGE_GAP;
    }

    left = clamp(left, containerRect.left + EDGE_GAP, Math.max(containerRect.left + EDGE_GAP, containerRect.right - cardRect.width - EDGE_GAP));
    top = clamp(top, containerRect.top + EDGE_GAP, Math.max(containerRect.top + EDGE_GAP, containerRect.bottom - cardRect.height - EDGE_GAP));

    card.style.left = `${left - hotspotRect.left}px`;
    card.style.top = `${top - hotspotRect.top}px`;
    card.style.translate = '0 0';
  }

  /** @type {number | null} */
  #hoverTimer = null;
}

if (!customElements.get('tropical-spa-hotspots-component')) {
  customElements.define('tropical-spa-hotspots-component', TropicalSpaHotspots);
}

if (!customElements.get('tropical-spa-hotspot')) {
  customElements.define('tropical-spa-hotspot', TropicalSpaHotspot);
}
