import { ROUTES } from '../config/routes.js';
import { renderFrequencesPage } from '../modules/frequences/frequences.page.js';
import { store } from './store.js';

export const router = {
  helpers: null,
  setHelpers(helpers) {
    this.helpers = helpers;
  },
  navigate(routeName) {
    const route = ROUTES[routeName] ? routeName : 'dashboard';
    store.setState({ route });
    this.render(route);
  },
  render(routeName = store.getState().route) {
    const main = document.getElementById('app-main');
    if (!main) return;

    const info = ROUTES[routeName] || ROUTES.dashboard;
    const { province } = store.getState();

    document.querySelectorAll('.drawer-item[data-route]').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === routeName);
    });
    document.querySelectorAll('.bottom-btn[data-route]').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === routeName);
    });

    if (routeName === 'frequences') {
      renderFrequencesPage(main, this.helpers || {});
      return;
    }

    if (routeName === 'archives') {
      main.innerHTML = `
        <section class="card printable-zone">
          <h2>🗄️ Bibliothèque d'Archives</h2>
          <p>Province active : <strong>${province}</strong></p>
          <p>Recherche, consultation et restauration des enregistrements clôturés (Fréquences, Finance, Dépouillement, Patrimoine).</p>
        </section>`;
      return;
    }

    main.innerHTML = `
      <section class="card printable-zone">
        <h2>${info.title}</h2>
        <p>Module : <code>${info.module}</code> — Province active : <strong>${province}</strong></p>
        <p>Prêt pour l'intégration complète des vues et services de ce module.</p>
      </section>`;
  }
};
