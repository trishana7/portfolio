/**
 * Slower computers and phones get fewer pixels instead of fewer pictures.
 * Call the result once for every picture. It says how sharp to draw, up to 1.
 */
export function watchPace() {
  let quality = 1;
  let slow = 0;
  let last = 0;
  return () => {
    const now = performance.now();
    const took = now - last;
    last = now;
    // Longer gaps are a hidden tab or a pause.
    if (took > 120) return quality;
    slow = slow * 0.97 + took * 0.03;
    if (slow < 20 || quality <= 0.6) return quality;
    quality *= 0.82;
    slow = 16;
    return quality;
  };
}
