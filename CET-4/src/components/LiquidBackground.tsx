/**
 * The wall of colour behind the workbench.
 *
 * Liquid Glass is mostly what it does to what is behind it, so the page needs
 * something worth bending. This fixed layer of soft blobs is what the glass
 * panels refract and frost; Chromium bends the live page behind them, other
 * browsers keep the frost and the lit rim.
 */
export function LiquidBackground() {
  return (
    <div className="liquid-bg" aria-hidden="true">
      <span className="liquid-bg__blob liquid-bg__blob--peach" />
      <span className="liquid-bg__blob liquid-bg__blob--lilac" />
      <span className="liquid-bg__blob liquid-bg__blob--mint" />
      <span className="liquid-bg__blob liquid-bg__blob--sky" />
      <span className="liquid-bg__blob liquid-bg__blob--rose" />
      <span className="liquid-bg__gloss" />
    </div>
  );
}
