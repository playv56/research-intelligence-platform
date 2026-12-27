import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

// jsdom has no layout, so the functions that need one are replaced.
Element.prototype.scrollIntoView = () => {};
Element.prototype.scrollTo = () => {};
window.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Newer Node versions define an empty `localStorage` that hides the one of jsdom.
const stored = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    clear: () => stored.clear(),
  },
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  window.location.hash = "";
});
