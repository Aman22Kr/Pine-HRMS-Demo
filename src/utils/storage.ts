const PREFIX = 'pine_hrms_';

export const STORAGE_KEYS = {
  AUTH: `${PREFIX}auth_session`,
  THEME: `${PREFIX}theme`,
  STATE: `${PREFIX}workspace_data_v2`,
  SIDEBAR_LOCKED: `${PREFIX}sidebar_locked`,
  RECENT_SEARCHES: `${PREFIX}recent_searches`,
  DISMISSED_NOTICE: `${PREFIX}dismissed_demo_notice`,
} as const;

export function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage<T>(key: string, value: T): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function safeRemoveStorage(key: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}
