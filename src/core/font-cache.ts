/**
 * Registers the same-origin service worker that precaches the three
 * approved self-hosted font assets. Failure is non-fatal: CSS system
 * fallback stacks remain available when service workers are unsupported.
 */
export function registerFontCacheWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext) return;
  void navigator.serviceWorker.register('/font-cache-sw.js', { scope: '/' }).catch(() => {
    // Preserve normal online font loading and system fallbacks.
  });
}
