import { PRINT_FONTS, STORAGE_KEYS } from '../config/constants.js';
import { localDbService } from './local-db.service.js';

const DEFAULT_PRINT_SETTINGS = {
  fontFamily: 'Arial',
  fontSize: 13
};

export const printSettingsService = {
  get() {
    const saved = localDbService.get(STORAGE_KEYS.PRINT_SETTINGS, DEFAULT_PRINT_SETTINGS);
    const fontFamily = PRINT_FONTS.includes(saved.fontFamily) ? saved.fontFamily : 'Arial';
    const fontSize = Math.min(24, Math.max(10, Number(saved.fontSize) || 13));
    return { fontFamily, fontSize };
  },
  apply(settings = this.get()) {
    const safe = {
      fontFamily: PRINT_FONTS.includes(settings.fontFamily) ? settings.fontFamily : 'Arial',
      fontSize: Math.min(24, Math.max(10, Number(settings.fontSize) || 13))
    };
    document.documentElement.style.setProperty('--print-font', `"${safe.fontFamily}", sans-serif`);
    document.documentElement.style.setProperty('--print-size', `${safe.fontSize}px`);
    localDbService.set(STORAGE_KEYS.PRINT_SETTINGS, safe);
    return safe;
  }
};
