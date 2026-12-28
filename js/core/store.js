import { STORAGE_KEYS } from '../config/constants.js';
import { localDbService } from '../services/local-db.service.js';

const listeners = new Set();

const state = {
  route: 'dashboard',
  user: localDbService.get(STORAGE_KEYS.SESSION_USER, {
    email: 'local@emm-rdc.org',
    role: 'super_admin',
    province: 'Toutes',
    premium: true
  }),
  province: localDbService.get(STORAGE_KEYS.ACTIVE_PROVINCE, 'Toutes'),
  darkMode: Boolean(localDbService.get(STORAGE_KEYS.DARK_MODE, false)),
  online: navigator.onLine
};

export const store = {
  getState() {
    return { ...state };
  },
  setState(patch) {
    Object.assign(state, patch);
    if (patch.province !== undefined) {
      localDbService.set(STORAGE_KEYS.ACTIVE_PROVINCE, patch.province);
    }
    if (patch.darkMode !== undefined) {
      localDbService.set(STORAGE_KEYS.DARK_MODE, patch.darkMode);
    }
    if (patch.user !== undefined) {
      localDbService.set(STORAGE_KEYS.SESSION_USER, patch.user);
    }
    listeners.forEach((fn) => fn(store.getState()));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }
};
