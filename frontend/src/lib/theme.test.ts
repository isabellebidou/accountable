import { applyTheme, followDevice, savedTheme } from "./theme";

let dark = false;
let listeners: (() => void)[] = [];

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  dark = false;
  listeners = [];
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return dark;
    },
    addEventListener: (_: string, l: () => void) => listeners.push(l),
    removeEventListener: (_: string, l: () => void) => {
      listeners = listeners.filter((x) => x !== l);
    },
  }));
});

const shown = () => document.documentElement.dataset.theme;

test("is Light when nothing is saved or the saved value is unknown", () => {
  expect(savedTheme()).toBe("light");
  localStorage.setItem("accountable-theme", "purple");
  expect(savedTheme()).toBe("light");
});

test.each(["light", "dark", "system"] as const)("%s is remembered", (theme) => {
  applyTheme(theme);
  expect(savedTheme()).toBe(theme);
});

test("light and dark ignore the device", () => {
  dark = true;
  applyTheme("light");
  expect(shown()).toBe("light");
  dark = false;
  applyTheme("dark");
  expect(shown()).toBe("dark");
});

test("system shows what the device asks for", () => {
  dark = true;
  applyTheme("system");
  expect(shown()).toBe("dark");
  dark = false;
  applyTheme("system");
  expect(shown()).toBe("light");
});

test("a change on the device is reported until we stop listening", () => {
  const changed = vi.fn();
  const stop = followDevice(changed);
  listeners.forEach((l) => l());
  expect(changed).toHaveBeenCalledTimes(1);
  stop();
  listeners.forEach((l) => l());
  expect(changed).toHaveBeenCalledTimes(1);
});
