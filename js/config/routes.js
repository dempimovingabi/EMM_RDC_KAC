export const ROUTES = {
  login: { title: 'Connexion', module: 'auth', requiresAuth: false },
  dashboard: { title: 'Tableau de bord', module: 'dashboard', requiresAuth: true },
  frequences: { title: 'Fréquences', module: 'frequences', requiresAuth: true },
  finance: { title: 'SUIVI DE VERSEMENT', module: 'finance', requiresAuth: true },
  depouillement: { title: 'Dépouillement', module: 'depouillement', requiresAuth: true },
  patrimoine: { title: 'Patrimoine', module: 'patrimoine', requiresAuth: true },
  archives: { title: 'Archives', module: 'archives', requiresAuth: true },
  administration: { title: 'Administration', module: 'administration', requiresAuth: true },
  premium: { title: 'Espace Premium', module: 'premium', requiresAuth: true }
};
