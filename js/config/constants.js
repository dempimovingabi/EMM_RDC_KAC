export const PROVINCES_RDC = [
  'Bas-Uele', 'Équateur', 'Haut-Katanga', 'Haut-Lomami', 'Haut-Uele',
  'Ituri', 'Kasaï', 'Kasaï-Central', 'Kasaï-Oriental', 'Kinshasa',
  'Kongo-Central', 'Kwango', 'Kwilu', 'Lomami', 'Lualaba',
  'Mai-Ndombe', 'Maniema', 'Mongala', 'Nord-Kivu', 'Nord-Ubangi',
  'Sankuru', 'Sud-Kivu', 'Sud-Ubangi', 'Tanganyika', 'Tshopo', 'Tshuapa',
  'À CLASSER / AUTRES PROVINCES'
];

export const TYPES_ENTITE = [
  'Centre de formation',
  'Johrei Center',
  'Unité religieuse',
  'Foyer de Lumière',
  'Noyau de salut'
];

export const MOTIFS_CANDIDAT = [
  'Initiation', 'Ré-initiation', 'Goshintai', 'Shoku',
  'Kannon', 'Mitamaya', 'Sorei', 'Photo'
];

export const TARIFS_PREMIUM = [
  { duree: '1 mois', prix: '6 $' },
  { duree: '2 mois', prix: '10 $' },
  { duree: '3 mois', prix: '15 $' },
  { duree: 'Illimité', prix: 'À définir' }
];

export const PRINT_FONTS = [
  'Arial',
  'Times New Roman',
  'Georgia',
  'Calibri',
  'Verdana',
  'Tahoma',
  'Trebuchet MS',
  'Courier New',
  'Garamond',
  'Palatino Linotype',
  'Segoe UI',
  'Roboto'
];

export const PRINT_FONT_SIZES = Array.from({ length: 15 }, (_, i) => i + 10); // 10 à 24 px

export const STORAGE_KEYS = {
  DARK_MODE: 'emm_dark_mode',
  PRINT_SETTINGS: 'emm_print_settings',
  CULTES_DATA: 'emm_rdc_data',
  ACTIVE_PROVINCE: 'emm_active_province',
  OFFLINE_QUEUE: 'emm_offline_queue',
  SESSION_USER: 'emm_session_user'
};

