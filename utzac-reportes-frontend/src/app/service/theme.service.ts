import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'utzac-theme';
const THEME_COLORS: Record<ResolvedTheme, string> = {
  dark: '#1F3527',
  light: '#31533C',
};

/**
 * Tema claro / oscuro.
 * - "system" sigue la preferencia del sistema operativo.
 * - La elección se guarda en localStorage y se aplica como
 *   clase .theme-light / .theme-dark en <html>.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly media = window.matchMedia('(prefers-color-scheme: light)');
  private readonly modeSubject = new BehaviorSubject<ThemeMode>(this.readStored());
  readonly mode$ = this.modeSubject.asObservable();

  constructor() {
    this.apply(false);
    this.media.addEventListener('change', () => {
      if (this.mode === 'system') this.apply(true);
    });
  }

  get mode(): ThemeMode {
    return this.modeSubject.value;
  }

  get resolved(): ResolvedTheme {
    if (this.mode === 'system') return this.media.matches ? 'light' : 'dark';
    return this.mode;
  }

  setMode(mode: ThemeMode): void {
    if (mode === this.mode) return;
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      /* almacenamiento no disponible: se aplica solo en esta sesión */
    }
    this.modeSubject.next(mode);
    this.apply(true);
  }

  private readStored(): ThemeMode {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === 'light' || v === 'dark' || v === 'system') return v;
    } catch {
      /* ignore */
    }
    return 'system';
  }

  private apply(animate: boolean): void {
    const theme = this.resolved;
    const root = document.documentElement;
    const swap = () => {
      root.classList.toggle('theme-light', theme === 'light');
      root.classList.toggle('theme-dark', theme === 'dark');
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach((m) => m.setAttribute('content', THEME_COLORS[theme]));
    };

    const already = root.classList.contains(`theme-${theme}`);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };

    if (animate && !already && !reduce && typeof doc.startViewTransition === 'function') {
      doc.startViewTransition(swap);
    } else {
      swap();
    }
  }
}
