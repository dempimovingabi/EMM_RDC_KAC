import { ROUTES } from '../config/routes.js';
import { renderAdministrationPage } from '../modules/administration/sauvegarde.view.js';
import { renderDepouillementPage } from '../modules/depouillement/seance.form.js';
import { renderFinancePage } from '../modules/finance/candidat.form.js';
import { renderFrequencesPage } from '../modules/frequences/frequences.page.js';
import { renderPatrimoinePage } from '../modules/patrimoine/site.form.js';
import { renderPremiumPage } from '../modules/premium/premium.page.js';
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
    const ctx = { ...(this.helpers || {}), province };

    document.querySelectorAll('.drawer-item[data-route]').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === routeName);
    });
    document.querySelectorAll('.bottom-btn[data-route]').forEach((el) => {
      el.classList.toggle('active', el.dataset.route === routeName);
    });

    if (routeName === 'frequences') return renderFrequencesPage(main, ctx);
    if (routeName === 'finance') return renderFinancePage(main, ctx);
    if (routeName === 'depouillement') return renderDepouillementPage(main, ctx);
    if (routeName === 'patrimoine') return renderPatrimoinePage(main, ctx);
    if (routeName === 'administration') return renderAdministrationPage(main, ctx);
    if (routeName === 'premium') return renderPremiumPage(main, ctx);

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
        <h2>📊 Tableau de bord — EMM RD CONGO</h2>
        <p>Province active : <strong>${province}</strong></p>
        <p class="text-muted">Utilisez le menu <strong>☰</strong> ou la barre inférieure pour accéder à tous les modules.</p>
      </section>`;
  }
};
