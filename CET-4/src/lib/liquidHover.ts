import { useEffect } from 'react';

/**
 * Controls that answer the pointer like something liquid: they lift, stretch a
 * little toward it and follow it with a soft spring-like lag, then settle back.
 * Big Glass panels are left to Glisse's own press physics; these are the small
 * things around them.
 */
const SELECTOR = [
  '.btn',
  '.icon-btn',
  '.audio-btn',
  '.segmented-btn',
  '.tab-btn',
  '.filter-chip',
  '.countdown-edit',
  '.profile-btn',
  '.side-settings',
  '.side-goal',
  '.side-close',
  '.search-clear',
  '.nav-link',
  '.plan-row',
  '.word-row',
  '.row-action',
  '.quiz-option',
  '.demo-chip',
  '.text-link',
  '.assess-btn',
  '.tag-select select',
  '.option-btn',
  '.speed-btn',
  '.player-ghost-btn',
  '.script-play',
  '.play-btn',
  '.prompt-tab',
  '.back-link',
  '.read-keywords summary',
  '.write-expressions summary',
].join(',');

/** Far enough from the pointer for the transition to have finished settling. */
const SETTLE = 460;

interface Pull {
  x: number;
  y: number;
}

/**
 * Installs the pointer response once for the whole document. It uses pointer
 * delegation, so routes and re-renders need no new wiring.
 */
export function useLiquidHover(): void {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let active: HTMLElement | null = null;
    const timers = new WeakMap<HTMLElement, number>();
    const pulls = new WeakMap<HTMLElement, Pull>();

    const clearTimer = (el: HTMLElement) => {
      const timer = timers.get(el);
      if (timer !== undefined) {
        window.clearTimeout(timer);
        timers.delete(el);
      }
    };

    const settle = (el: HTMLElement) => {
      clearTimer(el);
      el.style.transform = '';
      timers.set(
        el,
        window.setTimeout(() => {
          if (active !== el) {
            el.classList.remove('liquid-magnet');
            pulls.delete(el);
          }
          timers.delete(el);
        }, SETTLE),
      );
    };

    const release = () => {
      if (active) {
        settle(active);
        active = null;
      }
    };

    const targetOf = (event: PointerEvent): HTMLElement | null => {
      const target = event.target;
      if (!(target instanceof Element)) return null;
      const found = target.closest<HTMLElement>(SELECTOR);
      if (!found) return null;
      if (
        found.matches(
          ':disabled, [aria-disabled="true"], .is-speaking',
        )
      ) {
        return null;
      }
      return found;
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      const el = targetOf(event);
      if (el !== active) {
        release();
        active = el;
        if (el) {
          clearTimer(el);
          el.classList.add('liquid-magnet');
        }
      }
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.min(
        1,
        Math.max(-1, (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)),
      );
      const ny = Math.min(
        1,
        Math.max(-1, (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)),
      );
      const small = Math.min(rect.width, rect.height) <= 140;
      const reach = Math.min(
        11,
        Math.max(2.5, Math.min(rect.width, rect.height) * (small ? 0.11 : 0.05)),
      );
      const lift = small ? 0.055 : 0.028;
      const stretch = small ? 0.04 : 0.014;
      const sx = 1 + lift + stretch * Math.abs(nx);
      const sy = 1 + lift + stretch * Math.abs(ny);
      const rotate = small ? nx * 0.7 : 0;
      const x = nx * reach;
      const y = ny * reach * 0.85;
      pulls.set(el, { x, y });
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${sx.toFixed(
        3,
      )}, ${sy.toFixed(3)}) rotate(${rotate.toFixed(2)}deg)`;
    };

    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      if (event.relatedTarget) return;
      release();
    };

    const onBlur = () => release();

    document.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerdown', move, { passive: true });
    document.addEventListener('pointercancel', release, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave, {
      passive: true,
    });
    window.addEventListener('blur', onBlur);

    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerdown', move);
      document.removeEventListener('pointercancel', release);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', onBlur);
      release();
    };
  }, []);
}
