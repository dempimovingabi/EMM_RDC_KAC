import { renderStatistiquesCultes } from './statistiques-cultes/index.js';

export function renderFrequencesPage(container, helpers) {
  let activeTab = 'cultes';

  function draw() {
    container.innerHTML = `
      <section class="card">
        <h2>📈 Module Fréquences</h2>
        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === 'cultes' ? 'active' : ''}" data-tab="cultes">Statistiques Cultes RDC</button>
          <button type="button" class="tab-btn ${activeTab === 'diffusion' ? 'active' : ''}" data-tab="diffusion">Diffusion</button>
          <button type="button" class="tab-btn ${activeTab === 'numerique' ? 'active' : ''}" data-tab="numerique">Rapport Numérique</button>
        </div>
        <div id="frequences-tab-content"></div>
      </section>
    `;

    container.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        draw();
      });
    });

    const host = container.querySelector('#frequences-tab-content');
    if (activeTab === 'cultes') {
      renderStatistiquesCultes(host, helpers);
    } else if (activeTab === 'diffusion') {
      host.innerHTML = `<div class="card"><p>Sous-module Diffusion (Saisies journalières & bilans mensuels) prêt pour branchement Firestore.</p></div>`;
    } else {
      host.innerHTML = `<div class="card"><p>Sous-module Rapport Numérique Mensuel (5 sections) prêt pour branchement Firestore.</p></div>`;
    }
  }

  draw();
}
