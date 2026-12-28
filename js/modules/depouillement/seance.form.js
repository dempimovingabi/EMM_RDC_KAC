import { PROVINCES_RDC, TYPES_ENTITE } from '../../config/constants.js';
import { localDbService } from '../../services/local-db.service.js';

const KEY_SEANCES = 'emm_depouillements';
const KEY_LIGNES = 'emm_depouillement_lignes';
const KEY_ARCHIVES = 'emm_archives';

const RUBRIQUES_7 = [
  'Initiation',
  'Sorei Saichi',
  'Kannon',
  'Photo Sacrée',
  'Shinrei Saichi',
  'Goshintai Familial',
  'Mitamaya'
];

const TYPES_DEPOUILLEMENT = TYPES_ENTITE.filter((t) => t !== 'Centre de formation');

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function toNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function printDepouillementPdf(title, htmlBody) {
  const win = window.open('', '_blank');
  if (!win) return window.print();
  const dateEdition = new Date().toLocaleDateString('fr-FR');
  win.document.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>ÉGLISE MESSIANIQUE MONDIALE — ${esc(title)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: Arial, sans-serif; color: #111; margin: 0; font-size: 12px; }
    .doc-header { text-align: center; border-bottom: 2px solid #0a6e2c; padding-bottom: 10px; margin-bottom: 14px; }
    .doc-header h1 { margin: 0; font-size: 18px; color: #0a6e2c; }
    .doc-header h2 { margin: 4px 0 0; font-size: 14px; text-transform: uppercase; }
    .doc-meta { font-size: 11px; color: #555; margin-top: 5px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; }
    th, td { border: 1px solid #bbb; padding: 6px 8px; text-align: left; }
    th { background: #eef4f0; }
    .kpi-grid { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
    .kpi-box { flex: 1; min-width: 150px; border: 1px solid #bbb; padding: 8px; border-radius: 6px; background: #f8fbf9; }
    .kpi-box .lbl { font-size: 10px; color: #555; text-transform: uppercase; }
    .kpi-box .val { font-size: 13px; font-weight: 700; color: #0a6e2c; margin-top: 2px; }
    .doc-footer { margin-top: 20px; font-size: 10px; color: #666; text-align: right; border-top: 1px solid #ddd; padding-top: 6px; }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1>ÉGLISE MESSIANIQUE MONDIALE</h1>
    <h2>${esc(title)}</h2>
    <div class="doc-meta">Édité le ${dateEdition}</div>
  </div>
  ${htmlBody}
  <div class="doc-footer">EMM RD CONGO — Module Dépouillement des Offrandes</div>
  <script>window.onload = function(){ window.print(); };<\/script>
</body>
</html>`);
  win.document.close();
}

export function renderDepouillementPage(container, { openModal, closeModal, onToast, province, goBack }) {
  let activeTab = 'seances';
  let seances = localDbService.get(KEY_SEANCES, []);
  let lignes = localDbService.get(KEY_LIGNES, []);
  let archives = localDbService.get(KEY_ARCHIVES, []);
  let selectedSeanceId = seances[0]?.id || '';
  let selectedLigneId = '';

  function persist() {
    localDbService.set(KEY_SEANCES, seances);
    localDbService.set(KEY_LIGNES, lignes);
    localDbService.set(KEY_ARCHIVES, archives);
  }

  function computeLigneTotals(l) {
    const g = l.globaux || {};
    const constFc = toNum(g.constructionFc);
    const constUsd = toNum(g.constructionUsd);
    const normFc = toNum(g.normalesFc);
    const normUsd = toNum(g.normalesUsd);

    const rubriques = l.rubriques || [];
    const rubFc = rubriques.reduce((s, r) => s + toNum(r.montantFc), 0);
    const rubUsd = rubriques.reduce((s, r) => s + toNum(r.montantUsd), 0);

    const totalFc = constFc + normFc + rubFc;
    const totalUsd = constUsd + normUsd + rubUsd;
    const transportFc = toNum(l.transportFc);
    const soldeFc = totalFc - transportFc;

    return { constFc, constUsd, normFc, normUsd, rubFc, rubUsd, totalFc, totalUsd, transportFc, soldeFc };
  }

  function openSeanceModal() {
    const now = new Date();
    const defaultProv = province && province !== 'Toutes' ? province : 'KINSHASA';
    const provOptions = PROVINCES_RDC
      .map((p) => `<option value="${esc(p)}" ${p.toUpperCase() === defaultProv.toUpperCase() ? 'selected' : ''}>${esc(p)}</option>`)
      .join('');
    const typeOptions = (TYPES_DEPOUILLEMENT.length ? TYPES_DEPOUILLEMENT : TYPES_ENTITE)
      .map((t) => `<option value="${esc(t)}">${esc(t)}</option>`)
      .join('');

    openModal({
      title: 'Ouverture de Séance (SeanceForm)',
      body: `
        <div class="grid-3">
          <div class="form-group"><label>Province</label><select id="s-prov">${provOptions}</select></div>
          <div class="form-group"><label>Année</label><input id="s-annee" type="number" value="${now.getFullYear()}" /></div>
          <div class="form-group"><label>Mois</label><input id="s-mois" type="number" min="1" max="12" value="${now.getMonth() + 1}" /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Phase</label><select id="s-phase"><option>Phase 1</option><option>Phase 2</option><option>Phase 3</option><option>Phase 4</option></select></div>
          <div class="form-group"><label>Date</label><input id="s-date" type="date" value="${now.toISOString().slice(0, 10)}" /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Type d'entité</label><select id="s-type">${typeOptions}</select></div>
          <div class="form-group"><label>Nom de l'entité</label><input id="s-entite" type="text" placeholder="Ex. Johrei Center Gombe" required /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Responsable</label><input id="s-resp" type="text" placeholder="Nom du responsable" required /></div>
          <div class="form-group"><label>Statut</label><input id="s-statut" type="text" value="Ouverte" readonly /></div>
        </div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-seance">Ouvrir la séance</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-seance').addEventListener('click', () => {
          const nomEntite = box.querySelector('#s-entite').value.trim();
          const responsable = box.querySelector('#s-resp').value.trim();
          if (!nomEntite || !responsable) return onToast?.("Renseignez l'entité et le responsable.");

          const created = {
            id: `seance_${Date.now()}`,
            province: box.querySelector('#s-prov').value,
            annee: toNum(box.querySelector('#s-annee').value, now.getFullYear()),
            mois: toNum(box.querySelector('#s-mois').value, now.getMonth() + 1),
            phase: box.querySelector('#s-phase').value,
            date: box.querySelector('#s-date').value,
            typeEntite: box.querySelector('#s-type').value,
            nomEntite,
            responsable,
            statut: 'Ouverte',
            depensesGeneralesFc: 0
          };
          seances.unshift(created);
          selectedSeanceId = created.id;
          persist();
          closeModal();
          onToast?.('Séance ouverte.');
          draw();
        });
      }
    });
  }

  function openSaisieEntiteModal(seanceId) {
    const seance = seances.find((s) => s.id === seanceId) || seances[0];
    if (!seance) return onToast?.("Ouvrez d'abord une séance.");

    const rubInputs = RUBRIQUES_7.map((r, i) => `
      <div class="grid-3" style="margin-bottom:6px;">
        <div class="form-group" style="margin:0;"><label>${esc(r)} — Donateur</label><input class="rub-don" data-idx="${i}" type="text" placeholder="Nom" /></div>
        <div class="form-group" style="margin:0;"><label>Montant FC</label><input class="rub-fc" data-idx="${i}" type="number" min="0" value="0" /></div>
        <div class="form-group" style="margin:0;"><label>Montant USD</label><input class="rub-usd" data-idx="${i}" type="number" min="0" step="0.01" value="0" /></div>
      </div>
    `).join('');

    openModal({
      title: `Saisie Détaillée — ${esc(seance.nomEntite)}`,
      body: `
        <div class="form-group"><label>Entité concernée</label><input id="l-entite" type="text" value="${esc(seance.nomEntite)}" required /></div>
        <h4>(1) Montants globaux</h4>
        <div class="grid-3">
          <div class="form-group"><label>Nb enveloppes</label><input id="l-env" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Construction FC</label><input id="l-const-fc" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Construction USD</label><input id="l-const-usd" type="number" min="0" step="0.01" value="0" /></div>
        </div>
        <div class="grid-2">
          <div class="form-group"><label>Normales FC</label><input id="l-norm-fc" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Normales USD</label><input id="l-norm-usd" type="number" min="0" step="0.01" value="0" /></div>
        </div>
        <h4>(2) Détail nominatif (7 rubriques)</h4>
        ${rubInputs}
        <h4>(3) Dépenses de transport</h4>
        <div class="form-group"><label>Transport (FC)</label><input id="l-trans-fc" type="number" min="0" value="0" /></div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-ligne">Enregistrer la saisie</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-ligne').addEventListener('click', () => {
          const rubriques = RUBRIQUES_7.map((rubrique, i) => ({
            rubrique,
            donateur: box.querySelector(`.rub-don[data-idx="${i}"]`)?.value.trim() || '',
            montantFc: toNum(box.querySelector(`.rub-fc[data-idx="${i}"]`)?.value),
            montantUsd: toNum(box.querySelector(`.rub-usd[data-idx="${i}"]`)?.value)
          }));

          const newLigne = {
            id: `ligne_${Date.now()}`,
            seanceId: seance.id,
            dateSeance: seance.date,
            province: seance.province,
            entityName: box.querySelector('#l-entite').value.trim() || seance.nomEntite,
            globaux: {
              enveloppes: toNum(box.querySelector('#l-env').value),
              constructionFc: toNum(box.querySelector('#l-const-fc').value),
              constructionUsd: toNum(box.querySelector('#l-const-usd').value),
              normalesFc: toNum(box.querySelector('#l-norm-fc').value),
              normalesUsd: toNum(box.querySelector('#l-norm-usd').value)
            },
            rubriques,
            transportFc: toNum(box.querySelector('#l-trans-fc').value)
          };

          lignes.push(newLigne);
          selectedLigneId = newLigne.id;
          persist();
          closeModal();
          onToast?.('Saisie entité enregistrée.');
          draw();
        });
      }
    });
  }

  function archiveSeance(seanceId) {
    const s = seances.find((x) => x.id === seanceId);
    if (!s) return;
    const related = lignes.filter((l) => l.seanceId === seanceId);
    archives.unshift({
      id: `arch_${Date.now()}`,
      collectionSource: 'depouillements',
      originalId: s.id,
      module: 'depouillement',
      entite: s.nomEntite,
      province: s.province,
      annee: s.annee,
      mois: s.mois,
      archivedAt: new Date().toISOString(),
      originalData: { seance: s, lignes: related }
    });
    seances = seances.filter((x) => x.id !== seanceId);
    lignes = lignes.filter((l) => l.seanceId !== seanceId);
    persist();
    onToast?.('Séance archivée.');
    draw();
  }

  function renderRapports() {
    const seance = seances.find((s) => s.id === selectedSeanceId) || seances[0];
    if (!seance) return `<div class="card"><p class="text-muted">Aucune séance disponible.</p></div>`;

    const seanceLignes = lignes.filter((l) => l.seanceId === seance.id);
    const computedLignes = seanceLignes.map((l) => ({ ligne: l, calc: computeLigneTotals(l) }));

    // Rapport global : somme des soldes de toutes les entités, puis dépenses générales, puis solde à transférer à la banque
    const soldeTotalEntitesFc = computedLignes.reduce((s, x) => s + x.calc.soldeFc, 0);
    const totalUsdGlobal = computedLignes.reduce((s, x) => s + x.calc.totalUsd, 0);
    const depensesGeneralesFc = toNum(seance.depensesGeneralesFc);
    const soldeBanqueFc = soldeTotalEntitesFc - depensesGeneralesFc;

    // Rapport détaillé : uniquement transport déduit, puis solde (sans dépenses générales)
    const activeLigneObj = computedLignes.find((x) => x.ligne.id === selectedLigneId) || computedLignes[0];

    const globalHtml = `
      <div class="card mb-2">
        <div class="flex-between mb-2">
          <h3>Relevé Global de Séance — ${esc(seance.nomEntite)} (${esc(seance.phase)})</h3>
          <button type="button" class="btn-sm no-print" id="btn-print-global">🖨️ Imprimer PDF Global</button>
        </div>
        <div class="grid-4 mb-2">
          <div class="kpi-card"><div class="kpi-label">Solde total entités (FC)</div><div class="kpi-value">${soldeTotalEntitesFc.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-card"><div class="kpi-label">Dépenses générales (FC)</div><div class="kpi-value">${depensesGeneralesFc.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-card"><div class="kpi-label">Solde à transférer banque</div><div class="kpi-value">${soldeBanqueFc.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-card"><div class="kpi-label">Total USD</div><div class="kpi-value">${totalUsdGlobal.toFixed(2)} $</div></div>
        </div>
        <div class="form-group no-print" style="max-width:340px;">
          <label>Dépenses générales (après solde total des entités) — FC</label>
          <input id="input-dep-gen" type="number" min="0" value="${depensesGeneralesFc}" />
        </div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Entité</th><th>Enveloppes</th><th>Total FC</th><th>Total USD</th><th>Transport FC</th><th>Solde Entité FC</th></tr></thead>
            <tbody>
              ${computedLignes.map(({ ligne, calc }) => `
                <tr>
                  <td>${esc(ligne.entityName)}</td>
                  <td>${ligne.globaux?.enveloppes || 0}</td>
                  <td>${calc.totalFc.toLocaleString('fr-FR')}</td>
                  <td>${calc.totalUsd.toFixed(2)} $</td>
                  <td>${calc.transportFc.toLocaleString('fr-FR')}</td>
                  <td><strong>${calc.soldeFc.toLocaleString('fr-FR')}</strong></td>
                </tr>`).join('') || '<tr><td colspan="6" class="text-muted">Aucune ligne</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const detailHtml = `
      <div class="card">
        <div class="flex-between mb-2">
          <h3>Relevé Individuel / Détaillé par Entité</h3>
          <button type="button" class="btn-sm no-print" id="btn-print-detail">🖨️ Imprimer PDF Détaillé</button>
        </div>
        <div class="form-group no-print" style="max-width:360px;">
          <label>Choisir une entité saisie</label>
          <select id="select-detail-ligne">
            ${computedLignes.map(({ ligne }) => `<option value="${ligne.id}" ${ligne.id === activeLigneObj?.ligne.id ? 'selected' : ''}>${esc(ligne.entityName)}</option>`).join('') || '<option value="">Aucune saisie</option>'}
          </select>
        </div>
        ${activeLigneObj ? `
          <div class="grid-3 mb-2">
            <div class="kpi-card"><div class="kpi-label">Total brut (FC)</div><div class="kpi-value">${activeLigneObj.calc.totalFc.toLocaleString('fr-FR')} FC</div></div>
            <div class="kpi-card"><div class="kpi-label">Dépense transport (FC)</div><div class="kpi-value">${activeLigneObj.calc.transportFc.toLocaleString('fr-FR')} FC</div></div>
            <div class="kpi-card"><div class="kpi-label">Solde net (FC)</div><div class="kpi-value">${activeLigneObj.calc.soldeFc.toLocaleString('fr-FR')} FC</div></div>
          </div>
          <div class="table-responsive">
            <table>
              <thead><tr><th>Rubrique</th><th>Donateur</th><th>Montant FC</th><th>Montant USD</th></tr></thead>
              <tbody>
                ${(activeLigneObj.ligne.rubriques || []).map((r) => `
                  <tr><td>${esc(r.rubrique)}</td><td>${esc(r.donateur || '—')}</td><td>${toNum(r.montantFc).toLocaleString('fr-FR')}</td><td>${toNum(r.montantUsd).toFixed(2)} $</td></tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : '<p class="text-muted">Sélectionnez ou saisissez une entité.</p>'}
      </div>
    `;

    return `
      <div class="form-group no-print" style="max-width:360px;">
        <label>Séance active</label>
        <select id="select-rapport-seance">
          ${seances.map((s) => `<option value="${s.id}" ${s.id === seance.id ? 'selected' : ''}>${esc(s.date)} — ${esc(s.nomEntite)} (${esc(s.phase)})</option>`).join('')}
        </select>
      </div>
      ${globalHtml}
      ${detailHtml}
    `;
  }

  function draw() {
    const filteredSeances = province && province !== 'Toutes'
      ? seances.filter((s) => s.province === province)
      : seances;

    container.innerHTML = `
      <section class="card printable-zone">
        <div class="flex-between mb-2">
          <h2>📦 Module Dépouillement des Offrandes</h2>
          <div class="flex-between no-print">
            <button type="button" class="btn-sm" id="btn-mod-back">← Retour</button>
            <button type="button" class="btn-primary" id="btn-open-seance">+ Ouvrir Séance</button>
            <button type="button" id="btn-add-ligne">+ Saisie Entité</button>
          </div>
        </div>

        <div class="tabs-bar no-print">
          <button type="button" class="tab-btn ${activeTab === 'seances' ? 'active' : ''}" data-tab="seances">Séances (${filteredSeances.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'rapports' ? 'active' : ''}" data-tab="rapports">Rapports Global & Détaillé</button>
        </div>

        ${activeTab === 'seances' ? `
          <div class="table-responsive">
            <table>
              <thead><tr><th>Date</th><th>Mois/Année</th><th>Phase</th><th>Province</th><th>Type</th><th>Entité</th><th>Responsable</th><th>Statut</th><th class="no-print">Actions</th></tr></thead>
              <tbody>
                ${filteredSeances.map((s) => `
                  <tr>
                    <td>${esc(s.date)}</td>
                    <td>${s.mois}/${s.annee}</td>
                    <td>${esc(s.phase)}</td>
                    <td>${esc(s.province)}</td>
                    <td>${esc(s.typeEntite)}</td>
                    <td><strong>${esc(s.nomEntite)}</strong></td>
                    <td>${esc(s.responsable)}</td>
                    <td><span class="badge">${esc(s.statut)}</span></td>
                    <td class="no-print">
                      <button type="button" class="btn-sm btn-primary btn-saisie" data-id="${s.id}">Saisir</button>
                      <button type="button" class="btn-sm btn-arch" data-id="${s.id}">Archiver</button>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="9" class="text-muted">Aucune séance ouverte</td></tr>'}
              </tbody>
            </table>
          </div>
        ` : renderRapports()}
      </section>
    `;

    container.querySelector('#btn-mod-back')?.addEventListener('click', () => goBack?.());
    container.querySelector('#btn-open-seance')?.addEventListener('click', openSeanceModal);
    container.querySelector('#btn-add-ligne')?.addEventListener('click', () => openSaisieEntiteModal(selectedSeanceId));

    container.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        draw();
      });
    });

    container.querySelectorAll('.btn-saisie').forEach((b) => b.addEventListener('click', () => openSaisieEntiteModal(b.dataset.id)));
    container.querySelectorAll('.btn-arch').forEach((b) => b.addEventListener('click', () => archiveSeance(b.dataset.id)));

    container.querySelector('#select-rapport-seance')?.addEventListener('change', (e) => {
      selectedSeanceId = e.target.value;
      draw();
    });
    container.querySelector('#select-detail-ligne')?.addEventListener('change', (e) => {
      selectedLigneId = e.target.value;
      draw();
    });
    container.querySelector('#input-dep-gen')?.addEventListener('change', (e) => {
      const s = seances.find((x) => x.id === selectedSeanceId) || seances[0];
      if (!s) return;
      s.depensesGeneralesFc = toNum(e.target.value);
      persist();
      draw();
    });

    container.querySelector('#btn-print-global')?.addEventListener('click', () => {
      const s = seances.find((x) => x.id === selectedSeanceId) || seances[0];
      if (!s) return;
      const rows = lignes.filter((l) => l.seanceId === s.id).map((l) => ({ ligne: l, calc: computeLigneTotals(l) }));
      const soldeEntites = rows.reduce((sum, x) => sum + x.calc.soldeFc, 0);
      const depGen = toNum(s.depensesGeneralesFc);
      const banque = soldeEntites - depGen;
      printDepouillementPdf(`RELEVÉ GLOBAL DE SÉANCE — ${s.nomEntite}`, `
        <div class="kpi-grid">
          <div class="kpi-box"><div class="lbl">Solde total entités</div><div class="val">${soldeEntites.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-box"><div class="lbl">Dépenses générales</div><div class="val">${depGen.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-box"><div class="lbl">Solde à transférer banque</div><div class="val">${banque.toLocaleString('fr-FR')} FC</div></div>
        </div>
        <table><thead><tr><th>Entité</th><th>Total FC</th><th>Total USD</th><th>Transport FC</th><th>Solde FC</th></tr></thead><tbody>
          ${rows.map(({ ligne, calc }) => `<tr><td>${esc(ligne.entityName)}</td><td>${calc.totalFc.toLocaleString('fr-FR')}</td><td>${calc.totalUsd.toFixed(2)} $</td><td>${calc.transportFc.toLocaleString('fr-FR')}</td><td>${calc.soldeFc.toLocaleString('fr-FR')}</td></tr>`).join('')}
        </tbody></table>
      `);
    });

    container.querySelector('#btn-print-detail')?.addEventListener('click', () => {
      const rows = lignes.filter((l) => l.seanceId === selectedSeanceId).map((l) => ({ ligne: l, calc: computeLigneTotals(l) }));
      const active = rows.find((x) => x.ligne.id === selectedLigneId) || rows[0];
      if (!active) return;
      printDepouillementPdf(`RELEVÉ DÉTAILLÉ — ${active.ligne.entityName}`, `
        <div class="kpi-grid">
          <div class="kpi-box"><div class="lbl">Dépense transport</div><div class="val">${active.calc.transportFc.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-box"><div class="lbl">Solde</div><div class="val">${active.calc.soldeFc.toLocaleString('fr-FR')} FC</div></div>
        </div>
        <table><thead><tr><th>Rubrique</th><th>Donateur</th><th>FC</th><th>USD</th></tr></thead><tbody>
          ${(active.ligne.rubriques || []).map((r) => `<tr><td>${esc(r.rubrique)}</td><td>${esc(r.donateur || '—')}</td><td>${toNum(r.montantFc).toLocaleString('fr-FR')}</td><td>${toNum(r.montantUsd).toFixed(2)} $</td></tr>`).join('')}
        </tbody></table>
      `);
    });
  }

  draw();
}
