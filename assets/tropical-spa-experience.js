import { Component } from '@theme/component';
import { prefersReducedMotion } from '@theme/utilities';

/**
 * Scroll-triggered fade-in for the Tropical Spa Experience section.
 * Plain IntersectionObserver, no external animation libraries. Respects
 * prefers-reduced-motion by revealing all content immediately.
 */
class TropicalSpaExperience extends Component {
  connectedCallback() {
    super.connectedCallback();

    if (this.dataset.animate !== 'true' || prefersReducedMotion()) {
      this.#revealAll();
      return;
    }

    this.#observer = new IntersectionObserver(this.#handleIntersect, {
      threshold: 0.15,
      rootMargin: '0px 0px -10% 0px',
    });

    for (const target of this.#animatedElements) {
      this.#observer.observe(target);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.#observer?.disconnect();
  }

  get #animatedElements() {
    return this.querySelectorAll('[data-spa-animate]');
  }

  #revealAll() {
    for (const target of this.#animatedElements) {
      target.classList.add('spa-animate--visible');
    }
  }

  #handleIntersect = (/** @type {IntersectionObserverEntry[]} */ entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      entry.target.classList.add('spa-animate--visible');
      this.#observer?.unobserve(entry.target);
    }
  };

  /** @type {IntersectionObserver | null} */
  #observer = null;
}

if (!customElements.get('tropical-spa-experience')) {
  customElements.define('tropical-spa-experience', TropicalSpaExperience);
}
