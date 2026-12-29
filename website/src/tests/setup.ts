import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

// jsdom lacks matchMedia/fullscreen — provide benign stubs.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} })
});
Element.prototype.requestFullscreen = Element.prototype.requestFullscreen ?? (function (this: Element) {
  return Promise.resolve();
} as typeof Element.prototype.requestFullscreen);
document.exitFullscreen = document.exitFullscreen ?? (function (this: Document) {
  return Promise.resolve();
} as typeof Document.prototype.exitFullscreen);
