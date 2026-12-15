import wallpaper from '../assets/wallpaper.svg';

/**
 * The wall of colour behind the workbench.
 *
 * Liquid Glass is mostly what it does to what is behind it, so the page needs
 * something worth bending. The wallpaper is a crisp, detailed picture: marked
 * It is marked as `data-glisse-backdrop`: Glisse reads the picture's pixels
 * once and draws each glass face as a lens over that texture. That is far
 * cheaper than filtering the whole live page behind every large panel, it
 * behaves the same in every browser with WebGL2, and it lets large panels
 * bend the picture regardless of their area (Glisse's small-glass cap is
 * lifted too, see scripts/patch-glisse.mjs). The CSS gradient underneath is
 * the fallback while the picture loads.
 */
export function LiquidBackground() {
  return (
    <div className="liquid-bg" aria-hidden="true">
      <img
        className="liquid-bg__image"
        src={wallpaper}
        alt=""
        data-glisse-backdrop=""
        draggable={false}
      />
      <span className="liquid-bg__gloss" />
    </div>
  );
}
