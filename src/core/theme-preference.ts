import { ref } from 'vue';
export type ThemePreference = 'light';
export const themePreference = ref<ThemePreference>('light');
let initialized = false;
function applyLightTheme(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', 'light');
  document.documentElement.style.colorScheme = 'light';
}
export function initializeThemePreference(): void {
  if (initialized || typeof document === 'undefined') return;
  initialized = true;
  applyLightTheme();
}
/** Compatibility API: light is the only supported theme. */
export function setThemePreference(preference: ThemePreference = 'light'): void {
  if (preference !== 'light') return;
  themePreference.value = 'light';
  applyLightTheme();
}
export function resetThemePreferenceForTests(): void {
  initialized = false;
  themePreference.value = 'light';
}
