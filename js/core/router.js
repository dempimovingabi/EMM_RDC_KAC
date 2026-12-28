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
  historyStack: ['dashboard'],

  setHelpers(helpers) {
    this.helpers = helpers;
  },

  canGoBack() {
    const current = store.getState().route;
    return this.historyStack.length > 1 || current !== 'dashboard';
  },

  updateBackButton() {
    const btnBack = document.getElementById('btn-back');
    if (btnBack) {
      btnBack.classList.toggle('hidden', !this.canGoBack());
    }
  },

  navigate(routeName, { pushHistory = true } = {}) {
    const route = ROUTES[routeName] ? routeName : 'dashboard';
    const current = store.getState().route;

    if (pushHistory && route !== current) {
      this.historyStack.push(route);
    }

    store.setState({ route });
    this.render(route);
    this.updateBackButton();
  },

  goBack() {
    if (this.historyStack.length > 1) {
      this.historyStack.pop();
      const prev = this.historyStack[this.historyStack.length - 1] || 'dashboard';
      store.setState({ route: prev });
      this.render(prev);
    } else {
      this.historyStack = ['dashboard'];
      store.setState({ route: 'dashboard' });
      this.render('dashboard');
    }
    this.updateBackButton();
  },

  render(routeName = store.getState().route) {
    const main = document.getElementById('app-main');
    if (!main) return;

    const { province } = store.getState();
    const ctx = {
      ...(this.helpers || {}),
      province,
      goBack: () => this.goBack(),
      goHome: () => this.navigate('dashboard')
    };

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
          <div class="flex-between mb-2">
            <h2>🗄️ Bibliothèque d'Archives</h2>
            <button type="button" class="btn-sm no-print" id="btn-mod-back">← Retour</button>
          </div>
          <p>Province active : <strong>${province}</strong></p>
          <p>Recherche, consultation et restauration des enregistrements clôturés (Fréquences, SUIVI DE VERSEMENT, Dépouillement, Patrimoine).</p>
        </section>`;
      main.querySelector('#btn-mod-back')?.addEventListener('click', () => this.goBack());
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
