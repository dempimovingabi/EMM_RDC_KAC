import { TARIFS_PREMIUM } from '../../config/constants.js';

export function renderPremiumPage(container) {
  const cards = TARIFS_PREMIUM.map(
    (t) => `<div class="kpi-card"><div class="kpi-label">${t.duree}</div><div class="kpi-value">${t.prix}</div></div>`
  ).join('');

  container.innerHTML = `
    <section class="card printable-zone">
      <h2>⭐ Espace Premium</h2>
      <p class="text-muted">Débloque l'impression officielle A4 personnalisée (12 polices / jusqu'à 24 px) et les exports Word / Excel / CSV.</p>
      <div class="grid-4 mt-2 mb-2">${cards}</div>
      <div class="card">
        <h3>Paiement Mobile Money</h3>
        <p>Airtel Money &amp; M-Pesa — Contactez l'administrateur via WhatsApp pour activer votre licence.</p>
      </div>
    </section>
  `;
}

