import { MOTIFS_CANDIDAT, TYPES_ENTITE } from '../../config/constants.js';
import { localDbService } from '../../services/local-db.service.js';

const KEY_CANDIDATS = 'emm_candidats';
const KEY_VERSEMENTS = 'emm_versements';
const KEY_ARCHIVES = 'emm_archives';

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function toNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function readImageAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file) return resolve('');
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function printRelevePdf(htmlBody, subTitle = '') {
  const win = window.open('', '_blank');
  if (!win) {
    window.print();
    return;
  }
  const dateEdition = new Date().toLocaleDateString('fr-FR');
  win.document.write(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>ÉGLISE MESSIANIQUE MONDIALE — RELEVÉ DE VERSEMENT</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    body { font-family: Arial, sans-serif; color: #111; margin: 0; font-size: 12px; }
    .doc-header { text-align: center; border-bottom: 2px solid #0a6e2c; padding-bottom: 10px; margin-bottom: 16px; }
    .doc-header h1 { margin: 0; font-size: 18px; color: #0a6e2c; letter-spacing: 0.04em; }
    .doc-header h2 { margin: 4px 0 0; font-size: 15px; color: #111; text-transform: uppercase; }
    .doc-meta { font-size: 11px; color: #555; margin-top: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 14px; }
    th, td { border: 1px solid #bbb; padding: 6px 8px; text-align: left; }
    th { background: #eef4f0; font-weight: 700; }
    .kpi-grid { display: flex; gap: 10px; margin-bottom: 12px; }
    .kpi-box { flex: 1; border: 1px solid #bbb; padding: 8px; border-radius: 6px; background: #f8fbf9; }
    .kpi-box .lbl { font-size: 10px; color: #555; text-transform: uppercase; }
    .kpi-box .val { font-size: 14px; font-weight: 700; color: #0a6e2c; margin-top: 2px; }
    .doc-footer { margin-top: 24px; font-size: 10px; color: #666; text-align: right; border-top: 1px solid #ddd; padding-top: 6px; }
  </style>
</head>
<body>
  <div class="doc-header">
    <h1>ÉGLISE MESSIANIQUE MONDIALE</h1>
    <h2>RELEVÉ DE VERSEMENT</h2>
    <div class="doc-meta">${subTitle ? esc(subTitle) + ' — ' : ''}Édité le ${dateEdition}</div>
  </div>
  ${htmlBody}
  <div class="doc-footer">EMM RD CONGO — Document officiel généré depuis le module SUIVI DE VERSEMENT</div>
  <script>window.onload = function(){ window.print(); };<\/script>
</body>
</html>`);
  win.document.close();
}

export function renderFinancePage(container, { openModal, closeModal, onToast, province, goBack }) {
  let activeTab = 'candidats';
  let statusFilter = 'Tous';
  let selectedCandidatId = '';

  let candidats = localDbService.get(KEY_CANDIDATS, []);
  let versements = localDbService.get(KEY_VERSEMENTS, []);
  let archives = localDbService.get(KEY_ARCHIVES, []);

  function persistAll() {
    localDbService.set(KEY_CANDIDATS, candidats);
    localDbService.set(KEY_VERSEMENTS, versements);
    localDbService.set(KEY_ARCHIVES, archives);
  }

  function getCandidatTotals(candidatId) {
    const rows = versements.filter((v) => v.candidatId === candidatId);
    const totalFc = rows.filter((v) => v.devise === 'FC').reduce((s, v) => s + toNum(v.montant), 0);
    const totalUsdDirect = rows.filter((v) => v.devise === 'USD').reduce((s, v) => s + toNum(v.montant), 0);
    const totalVerseUsd = rows.reduce((s, v) => s + toNum(v.equivalentUsd), 0);
    return { rows, totalFc, totalUsdDirect, totalVerseUsd };
  }

  function syncCandidatStatuts() {
    candidats = candidats.map((c) => {
      const { totalVerseUsd } = getCandidatTotals(c.id);
      const prevu = toNum(c.montantPrevu);
      const statut = prevu > 0 && totalVerseUsd >= prevu ? 'Terminé' : 'En cours';
      return { ...c, statut };
    });
  }

  function openCandidatModal(existing = null) {
    const typesList = TYPES_ENTITE.filter((t) => t !== 'Noyau de salut');
    const typeOptions = (typesList.length ? typesList : TYPES_ENTITE)
      .map((t) => `<option value="${esc(t)}" ${existing?.typeEntite === t ? 'selected' : ''}>${esc(t)}</option>`)
      .join('');
    const motifOptions = MOTIFS_CANDIDAT
      .map((m) => `<option value="${esc(m)}" ${existing?.motif === m ? 'selected' : ''}>${esc(m)}</option>`)
      .join('');

    openModal({
      title: existing ? 'Modifier le candidat' : 'Nouveau candidat',
      body: `
        <div class="grid-2">
          <div class="form-group">
            <label>Type d'entité</label>
            <select id="cand-type">${typeOptions}</select>
          </div>
          <div class="form-group">
            <label>Nom d'entité</label>
            <input id="cand-entite" type="text" value="${esc(existing?.nomEntite || '')}" placeholder="Ex. Foyer Kananga" required />
          </div>
        </div>
        <div class="form-group">
          <label>Nom complet du candidat</label>
          <input id="cand-nom" type="text" value="${esc(existing?.nom || '')}" required />
        </div>
        <div class="grid-2">
          <div class="form-group">
            <label>Motif (8 catégories)</label>
            <select id="cand-motif">${motifOptions}</select>
          </div>
          <div class="form-group">
            <label>Montant prévu (USD $)</label>
            <input id="cand-montant" type="number" min="0" step="0.01" value="${toNum(existing?.montantPrevu)}" required />
          </div>
        </div>
        <div class="form-group">
          <label>Photo de profil</label>
          <input id="cand-photo" type="file" accept="image/*" />
          ${existing?.photo ? `<img src="${existing.photo}" alt="Aperçu" style="width:64px;height:64px;object-fit:cover;border-radius:8px;margin-top:6px;" />` : ''}
        </div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-cand">Enregistrer</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-cand').addEventListener('click', async () => {
          const nom = box.querySelector('#cand-nom').value.trim();
          const nomEntite = box.querySelector('#cand-entite').value.trim();
          const montantPrevu = toNum(box.querySelector('#cand-montant').value);
          if (!nom) return onToast?.('Veuillez saisir le nom complet.');
          if (!nomEntite) return onToast?.("Veuillez saisir le nom d'entité.");

          const file = box.querySelector('#cand-photo').files?.[0];
          const photo = file ? await readImageAsDataUrl(file) : (existing?.photo || '');

          if (existing) {
            candidats = candidats.map((c) => c.id === existing.id ? {
              ...c,
              province: province && province !== 'Toutes' ? province : c.province,
              typeEntite: box.querySelector('#cand-type').value,
              nomEntite,
              nom,
              motif: box.querySelector('#cand-motif').value,
              montantPrevu,
              photo
            } : c);
            onToast?.('Candidat modifié.');
          } else {
            candidats.push({
              id: `cand_${Date.now()}`,
              province: province && province !== 'Toutes' ? province : 'KINSHASA',
              typeEntite: box.querySelector('#cand-type').value,
              nomEntite,
              nom,
              motif: box.querySelector('#cand-motif').value,
              montantPrevu,
              statut: 'En cours',
              photo,
              createdAt: new Date().toISOString()
            });
            onToast?.('Candidat enregistré.');
          }

          syncCandidatStatuts();
          persistAll();
          closeModal();
          draw();
        });
      }
    });
  }

  function openVersementModal(preselectedId = '') {
    if (!candidats.length) return onToast?.('Ajoutez d’abord un candidat.');
    const defaultId = preselectedId || candidats[0].id;
    const options = candidats
      .map((c) => `<option value="${c.id}" ${c.id === defaultId ? 'selected' : ''}>${esc(c.nom)} — ${esc(c.nomEntite)} (${c.motif})</option>`)
      .join('');

    openModal({
      title: 'Enregistrer un versement (USD / FC)',
      body: `
        <div class="form-group">
          <label>Candidat</label>
          <select id="ver-cand">${options}</select>
        </div>
        <div class="grid-3">
          <div class="form-group">
            <label>Montant</label>
            <input id="ver-montant" type="number" min="0.01" step="0.01" required />
          </div>
          <div class="form-group">
            <label>Devise</label>
            <select id="ver-devise">
              <option value="USD">USD ($)</option>
              <option value="FC">FC</option>
            </select>
          </div>
          <div class="form-group">
            <label>Taux du jour (FC / 1 USD) *</label>
            <input id="ver-taux" type="number" min="1" step="0.01" placeholder="Ex. 2850" required />
          </div>
        </div>
        <div class="form-group">
          <label>Date du versement</label>
          <input id="ver-date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
        </div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-ver">Valider le versement</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-ver').addEventListener('click', () => {
          const candidatId = box.querySelector('#ver-cand').value;
          const cand = candidats.find((c) => c.id === candidatId);
          const montant = toNum(box.querySelector('#ver-montant').value);
          const devise = box.querySelector('#ver-devise').value;
          const taux = toNum(box.querySelector('#ver-taux').value);

          if (montant <= 0) return onToast?.('Montant invalide.');
          if (taux <= 0) return onToast?.('Le taux de change du jour est obligatoire (> 0).');

          const equivalentUsd = devise === 'FC' ? montant / taux : montant;

          versements.push({
            id: `ver_${Date.now()}`,
            candidatId,
            candidatNom: cand?.nom || '',
            province: cand?.province || 'Toutes',
            typeEntite: cand?.typeEntite || '',
            nomEntite: cand?.nomEntite || '',
            montant,
            devise,
            taux,
            equivalentUsd,
            date: box.querySelector('#ver-date').value
          });

          syncCandidatStatuts();
          persistAll();
          closeModal();
          onToast?.('Versement enregistré et statut mis à jour.');
          draw();
        });
      }
    });
  }

  function archiveCandidat(id) {
    const cand = candidats.find((c) => c.id === id);
    if (!cand) return;
    const { rows } = getCandidatTotals(id);
    archives.unshift({
      id: `arch_${Date.now()}`,
      collectionSource: 'candidats',
      originalId: cand.id,
      module: 'finance',
      entite: cand.nomEntite,
      province: cand.province,
      archivedAt: new Date().toISOString(),
      originalData: { candidat: cand, versements: rows }
    });
    candidats = candidats.filter((c) => c.id !== id);
    versements = versements.filter((v) => v.candidatId !== id);
    persistAll();
    onToast?.(`Dossier de ${cand.nom} archivé.`);
    draw();
  }

  function deleteCandidat(id) {
    const cand = candidats.find((c) => c.id === id);
    if (!cand) return;
    if (!confirm(`Supprimer définitivement le candidat "${cand.nom}" et ses versements ?`)) return;
    candidats = candidats.filter((c) => c.id !== id);
    versements = versements.filter((v) => v.candidatId !== id);
    persistAll();
    onToast?.('Candidat supprimé.');
    draw();
  }

  function handlePrintCurrentView(filteredCandidats, filteredVersements) {
    if (activeTab === 'etats') {
      const activeId = selectedCandidatId || filteredCandidats[0]?.id || '';
      const candSel = filteredCandidats.find((c) => c.id === activeId);
      const candTotals = candSel ? getCandidatTotals(candSel.id) : { rows: [], totalVerseUsd: 0 };
      const resteAPayer = candSel ? Math.max(0, toNum(candSel.montantPrevu) - candTotals.totalVerseUsd) : 0;

      const body = candSel ? `
        <h3>Relevé Individuel : ${esc(candSel.nom)} (${esc(candSel.typeEntite || '')} — ${esc(candSel.nomEntite || '')})</h3>
        <p><strong>Motif :</strong> ${esc(candSel.motif)} &nbsp;|&nbsp; <strong>Statut :</strong> ${esc(candSel.statut)}</p>
        <div class="kpi-grid">
          <div class="kpi-box"><div class="lbl">Montant prévu</div><div class="val">${toNum(candSel.montantPrevu).toFixed(2)} $</div></div>
          <div class="kpi-box"><div class="lbl">Total versé (USD)</div><div class="val">${candTotals.totalVerseUsd.toFixed(2)} $</div></div>
          <div class="kpi-box"><div class="lbl">Reste à payer</div><div class="val">${resteAPayer.toFixed(2)} $</div></div>
        </div>
        <table>
          <thead><tr><th>Date</th><th>Montant</th><th>Devise</th><th>Taux</th><th>Éq. USD</th></tr></thead>
          <tbody>
            ${candTotals.rows.map((r) => `<tr><td>${esc(r.date)}</td><td>${r.montant}</td><td>${r.devise}</td><td>${r.taux}</td><td>${toNum(r.equivalentUsd).toFixed(2)} $</td></tr>`).join('') || '<tr><td colspan="5">Aucun versement</td></tr>'}
          </tbody>
        </table>
      ` : '<p>Aucun candidat sélectionné.</p>';

      return printRelevePdf(body, `Province : ${province || 'Toutes'}`);
    }

    const totalFc = filteredVersements.filter((v) => v.devise === 'FC').reduce((s, v) => s + toNum(v.montant), 0);
    const totalUsd = filteredVersements.filter((v) => v.devise === 'USD').reduce((s, v) => s + toNum(v.montant), 0);
    const totalEqUsd = filteredVersements.reduce((s, v) => s + toNum(v.equivalentUsd), 0);

    const body = `
      <div class="kpi-grid">
        <div class="kpi-box"><div class="lbl">Cumul FC</div><div class="val">${totalFc.toLocaleString('fr-FR')} FC</div></div>
        <div class="kpi-box"><div class="lbl">Cumul USD</div><div class="val">${totalUsd.toFixed(2)} $</div></div>
        <div class="kpi-box"><div class="lbl">Équivalent total USD</div><div class="val">${totalEqUsd.toFixed(2)} $</div></div>
      </div>
      <table>
        <thead><tr><th>Date</th><th>Candidat</th><th>Entité</th><th>Montant</th><th>Devise</th><th>Taux</th><th>Éq. USD</th></tr></thead>
        <tbody>
          ${filteredVersements.map((v) => `<tr><td>${esc(v.date)}</td><td>${esc(v.candidatNom)}</td><td>${esc(v.nomEntite || '')}</td><td>${v.montant}</td><td>${v.devise}</td><td>${v.taux}</td><td><strong>${toNum(v.equivalentUsd).toFixed(2)} $</strong></td></tr>`).join('') || '<tr><td colspan="7">Aucun versement</td></tr>'}
        </tbody>
      </table>
    `;
    return printRelevePdf(body, `Province : ${province || 'Toutes'}`);
  }

  function renderEtatsComptables(filteredCandidats, filteredVersements) {
    const activeId = selectedCandidatId || filteredCandidats[0]?.id || '';
    const candSel = filteredCandidats.find((c) => c.id === activeId);
    const candTotals = candSel ? getCandidatTotals(candSel.id) : { rows: [], totalVerseUsd: 0 };
    const resteAPayer = candSel ? Math.max(0, toNum(candSel.montantPrevu) - candTotals.totalVerseUsd) : 0;

    const entityMap = new Map();
    filteredVersements.forEach((v) => {
      const key = `${v.province || 'Toutes'} | ${v.typeEntite || ''} | ${v.nomEntite || 'Entité'}`;
      if (!entityMap.has(key)) entityMap.set(key, { key, fc: 0, usd: 0, eqUsd: 0 });
      const row = entityMap.get(key);
      if (v.devise === 'FC') row.fc += toNum(v.montant);
      else row.usd += toNum(v.montant);
      row.eqUsd += toNum(v.equivalentUsd);
    });

    const totalPrevu = filteredCandidats.reduce((s, c) => s + toNum(c.montantPrevu), 0);
    const totalFc = filteredVersements.filter((v) => v.devise === 'FC').reduce((s, v) => s + toNum(v.montant), 0);
    const totalUsd = filteredVersements.filter((v) => v.devise === 'USD').reduce((s, v) => s + toNum(v.montant), 0);
    const totalEqUsd = filteredVersements.reduce((s, v) => s + toNum(v.equivalentUsd), 0);
    const soldeGlobal = Math.max(0, totalPrevu - totalEqUsd);

    return `
      <div class="card mb-2">
        <h3>(a) Relevé Individuel par Candidat</h3>
        <div class="form-group">
          <select id="select-releve-cand">
            ${filteredCandidats.map((c) => `<option value="${c.id}" ${c.id === activeId ? 'selected' : ''}>${esc(c.nom)} (${esc(c.nomEntite)})</option>`).join('') || '<option value="">Aucun candidat</option>'}
          </select>
        </div>
        ${candSel ? `
          <div class="grid-3 mb-2">
            <div class="kpi-card"><div class="kpi-label">Prévu</div><div class="kpi-value">${toNum(candSel.montantPrevu).toFixed(2)} $</div></div>
            <div class="kpi-card"><div class="kpi-label">Total versé (USD)</div><div class="kpi-value">${candTotals.totalVerseUsd.toFixed(2)} $</div></div>
            <div class="kpi-card"><div class="kpi-label">Reste à payer</div><div class="kpi-value">${resteAPayer.toFixed(2)} $</div></div>
          </div>
          <div class="table-responsive">
            <table><thead><tr><th>Date</th><th>Montant</th><th>Devise</th><th>Taux</th><th>Éq. USD</th></tr></thead><tbody>
              ${candTotals.rows.map((r) => `<tr><td>${esc(r.date)}</td><td>${r.montant}</td><td>${r.devise}</td><td>${r.taux}</td><td>${toNum(r.equivalentUsd).toFixed(2)} $</td></tr>`).join('') || '<tr><td colspan="5" class="text-muted">Aucun versement</td></tr>'}
            </tbody></table>
          </div>
        ` : ''}
      </div>

      <div class="card mb-2">
        <h3>(b) Relevé Financier par Entité</h3>
        <div class="table-responsive">
          <table><thead><tr><th>Entité</th><th>Cumul FC</th><th>Cumul USD</th><th>Équivalent USD</th></tr></thead><tbody>
            ${Array.from(entityMap.values()).map((r) => `<tr><td>${esc(r.key)}</td><td>${r.fc.toLocaleString('fr-FR')} FC</td><td>${r.usd.toFixed(2)} $</td><td><strong>${r.eqUsd.toFixed(2)} $</strong></td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">Aucune donnée</td></tr>'}
          </tbody></table>
        </div>
      </div>

      <div class="card">
        <h3>(c) Bilan Financier Global</h3>
        <div class="grid-4">
          <div class="kpi-card"><div class="kpi-label">Total prévu</div><div class="kpi-value">${totalPrevu.toFixed(2)} $</div></div>
          <div class="kpi-card"><div class="kpi-label">Cumul FC</div><div class="kpi-value">${totalFc.toLocaleString('fr-FR')} FC</div></div>
          <div class="kpi-card"><div class="kpi-label">Cumul USD / Éq.</div><div class="kpi-value">${totalUsd.toFixed(2)} $ / ${totalEqUsd.toFixed(2)} $</div></div>
          <div class="kpi-card"><div class="kpi-label">Reste global</div><div class="kpi-value">${soldeGlobal.toFixed(2)} $</div></div>
        </div>
      </div>
    `;
  }

  function draw() {
    syncCandidatStatuts();
    persistAll();

    const filteredCandidats = candidats.filter((c) => {
      const okProv = !province || province === 'Toutes' || c.province === province;
      const okStat = statusFilter === 'Tous' || c.statut === statusFilter;
      return okProv && okStat;
    });

    const filteredVersements = versements.filter((v) =>
      !province || province === 'Toutes' || v.province === province
    );

    container.innerHTML = `
      <section class="card printable-zone">
        <div class="flex-between mb-2">
          <h2>💰 Module SUIVI DE VERSEMENT</h2>
          <div class="flex-between no-print">
            <button type="button" class="btn-sm" id="btn-mod-back">← Retour</button>
            <button type="button" class="btn-sm" id="btn-print-pdf">🖨️ Imprimer PDF</button>
            <button type="button" class="btn-primary" id="btn-add-cand">+ Candidat</button>
            <button type="button" id="btn-add-ver">+ Versement</button>
          </div>
        </div>

        <div class="tabs-bar no-print">
          <button type="button" class="tab-btn ${activeTab === 'candidats' ? 'active' : ''}" data-tab="candidats">Candidats (${filteredCandidats.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'versements' ? 'active' : ''}" data-tab="versements">Versements (${filteredVersements.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'etats' ? 'active' : ''}" data-tab="etats">États & Relevés</button>
        </div>

        ${activeTab === 'candidats' ? `
          <div class="flex-between mb-2 no-print">
            <label style="display:inline-flex;align-items:center;gap:8px;width:auto;">
              Filtrer par statut :
              <select id="filter-statut" style="width:auto;">
                <option value="Tous" ${statusFilter === 'Tous' ? 'selected' : ''}>Tous</option>
                <option value="En cours" ${statusFilter === 'En cours' ? 'selected' : ''}>En cours</option>
                <option value="Terminé" ${statusFilter === 'Terminé' ? 'selected' : ''}>Terminé</option>
              </select>
            </label>
          </div>
          <div class="table-responsive">
            <table>
              <thead>
                <tr><th>Photo</th><th>Candidat</th><th>Entité</th><th>Motif</th><th>Prévu</th><th>Versé (USD)</th><th>Statut</th><th class="no-print">Actions</th></tr>
              </thead>
              <tbody>
                ${filteredCandidats.map((c) => {
                  const { totalVerseUsd } = getCandidatTotals(c.id);
                  return `
                    <tr>
                      <td>${c.photo ? `<img src="${c.photo}" style="width:36px;height:36px;object-fit:cover;border-radius:50%;" />` : '—'}</td>
                      <td><strong>${esc(c.nom)}</strong></td>
                      <td>${esc(c.typeEntite || '')} — ${esc(c.nomEntite || '')}</td>
                      <td>${esc(c.motif)}</td>
                      <td>${toNum(c.montantPrevu).toFixed(2)} $</td>
                      <td>${totalVerseUsd.toFixed(2)} $</td>
                      <td><span class="badge">${esc(c.statut)}</span></td>
                      <td class="no-print">
                        <button type="button" class="btn-sm btn-primary btn-verser" data-id="${c.id}">Verser</button>
                        <button type="button" class="btn-sm btn-edit" data-id="${c.id}">Modifier</button>
                        <button type="button" class="btn-sm btn-arch" data-id="${c.id}">Archiver</button>
                        <button type="button" class="btn-sm btn-danger btn-del" data-id="${c.id}">Supprimer</button>
                      </td>
                    </tr>`;
                }).join('') || '<tr><td colspan="8" class="text-muted">Aucun candidat trouvé</td></tr>'}
              </tbody>
            </table>
          </div>
        ` : activeTab === 'versements' ? `
          <div class="table-responsive">
            <table>
              <thead><tr><th>Date</th><th>Candidat</th><th>Entité</th><th>Montant</th><th>Devise</th><th>Taux</th><th>Éq. USD</th></tr></thead>
              <tbody>
                ${filteredVersements.map((v) => `
                  <tr>
                    <td>${esc(v.date)}</td>
                    <td>${esc(v.candidatNom)}</td>
                    <td>${esc(v.nomEntite || '')}</td>
                    <td>${v.montant}</td>
                    <td>${v.devise}</td>
                    <td>${v.taux}</td>
                    <td><strong>${toNum(v.equivalentUsd).toFixed(2)} $</strong></td>
                  </tr>`).join('') || '<tr><td colspan="7" class="text-muted">Aucun versement</td></tr>'}
              </tbody>
            </table>
          </div>
        ` : renderEtatsComptables(filteredCandidats, filteredVersements)}
      </section>
    `;

    container.querySelector('#btn-mod-back')?.addEventListener('click', () => goBack?.());
    container.querySelector('#btn-print-pdf')?.addEventListener('click', () => handlePrintCurrentView(filteredCandidats, filteredVersements));
    container.querySelector('#btn-add-cand')?.addEventListener('click', () => openCandidatModal());
    container.querySelector('#btn-add-ver')?.addEventListener('click', () => openVersementModal());
    container.querySelector('#filter-statut')?.addEventListener('change', (e) => {
      statusFilter = e.target.value;
      draw();
    });
    container.querySelector('#select-releve-cand')?.addEventListener('change', (e) => {
      selectedCandidatId = e.target.value;
      draw();
    });
    container.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        draw();
      });
    });

    container.querySelectorAll('.btn-verser').forEach((b) => b.addEventListener('click', () => openVersementModal(b.dataset.id)));
    container.querySelectorAll('.btn-edit').forEach((b) => {
      const c = candidats.find((x) => x.id === b.dataset.id);
      if (c) b.addEventListener('click', () => openCandidatModal(c));
    });
    container.querySelectorAll('.btn-arch').forEach((b) => b.addEventListener('click', () => archiveCandidat(b.dataset.id)));
    container.querySelectorAll('.btn-del').forEach((b) => b.addEventListener('click', () => deleteCandidat(b.dataset.id)));
  }

  draw();
}
