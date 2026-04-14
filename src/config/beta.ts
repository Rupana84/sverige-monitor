export const BETA_MODE = typeof window !== 'undefined'
  && localStorage.getItem('sverigemonitor-beta-mode') === 'true';
