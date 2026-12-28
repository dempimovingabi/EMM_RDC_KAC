import { MOTIFS_CANDIDAT } from '../../config/constants.js';
import { localDbService } from '../../services/local-db.service.js';

const KEY_CANDIDATS = 'emm_candidats';
const KEY_VERSEMENTS = 'emm_versements';

export function renderFinancePage(container, { openModal, closeModal, onToast, province }) {
  let activeTab = 'candidats';
  let candidats = localDbService.get(KEY_CANDIDATS, []);
  let versements = localDbService.get(KEY_VERSEMENTS, []);

  const saveCandidats = () => localDbService.set(KEY_CANDIDATS, candidats);
  const saveVersements = () => localDbService.set(KEY_VERSEMENTS, versements);

  function openCandidatModal() {
    const motifOptions = MOTIFS_CANDIDAT.map((m) => `<option value="${m}">${m}</option>`).join('');
    openModal({
      title: 'Nouveau candidat',
      body: `
        <div class="form-group"><label>Nom complet</label><input id="cand-nom" type="text" required /></div>
        <div class="form-group"><label>Motif</label><select id="cand-motif">${motifOptions}</select></div>
        <div class="grid-2">
          <div class="form-group"><label>Montant prévu (USD)</label><input id="cand-montant" type="number" min="0" step="0.01" value="0" /></div>
          <div class="form-group"><label>Statut</label><select id="cand-statut"><option>En cours</option><option>Terminé</option></select></div>
        </div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-cand">Enregistrer</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-cand').addEventListener('click', () => {
          const nom = box.querySelector('#cand-nom').value.trim();
          if (!nom) return onToast?.('Veuillez saisir le nom du candidat.');
          candidats.push({
            id: `c_${Date.now()}`,
            province: province || 'Toutes',
            nom,
            motif: box.querySelector('#cand-motif').value,
            montantPrevu: Number(box.querySelector('#cand-montant').value) || 0,
            statut: box.querySelector('#cand-statut').value,
            createdAt: new Date().toISOString()
          });
          saveCandidats();
          closeModal();
          onToast?.('Candidat enregistré.');
          draw();
        });
      }
    });
  }

  function openVersementModal() {
    if (!candidats.length) return onToast?.('Ajoutez d’abord un candidat.');
    const candOptions = candidats.map((c) => `<option value="${c.id}">${c.nom} (${c.motif})</option>`).join('');
    openModal({
      title: 'Nouveau versement (USD / FC)',
      body: `
        <div class="form-group"><label>Candidat</label><select id="ver-cand">${candOptions}</select></div>
        <div class="grid-3">
          <div class="form-group"><label>Montant</label><input id="ver-montant" type="number" min="0" step="0.01" value="0" /></div>
          <div class="form-group"><label>Devise</label><select id="ver-devise"><option>USD</option><option>FC</option></select></div>
          <div class="form-group"><label>Taux (si FC)</label><input id="ver-taux" type="number" min="1" value="2850" /></div>
        </div>
        <div class="form-group"><label>Date</label><input id="ver-date" type="date" value="${new Date().toISOString().slice(0, 10)}" /></div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-ver">Enregistrer</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-ver').addEventListener('click', () => {
          const candId = box.querySelector('#ver-cand').value;
          const cand = candidats.find((c) => c.id === candId);
          const montant = Number(box.querySelector('#ver-montant').value) || 0;
          const devise = box.querySelector('#ver-devise').value;
          const taux = Number(box.querySelector('#ver-taux').value) || 1;
          const equivalentUsd = devise === 'FC' ? montant / taux : montant;

          versements.push({
            id: `v_${Date.now()}`,
            province: cand?.province || province || 'Toutes',
            candidatId: candId,
            candidatNom: cand?.nom || '',
            montant,
            devise,
            taux,
            equivalentUsd,
            date: box.querySelector('#ver-date').value
          });
          saveVersements();
          closeModal();
          onToast?.('Versement enregistré.');
          draw();
        });
      }
    });
  }

  function draw() {
    const filteredCand = province && province !== 'Toutes'
      ? candidats.filter((c) => c.province === province)
      : candidats;
    const filteredVer = province && province !== 'Toutes'
      ? versements.filter((v) => v.province === province)
      : versements;

    const totalUsd = filteredVer.reduce((sum, v) => sum + (Number(v.equivalentUsd) || 0), 0);

    container.innerHTML = `
      <section class="card printable-zone">
        <div class="flex-between mb-2">
          <h2>💰 Module SUIVI DE VERSEMENT</h2>
          <div class="flex-between">
            <button type="button" class="btn-primary" id="btn-add-cand">+ Candidat</button>
            <button type="button" id="btn-add-ver">+ Versement</button>
          </div>
        </div>
        <div class="kpi-card mb-2">
          <div class="kpi-label">Total encaissé (équivalent USD)</div>
          <div class="kpi-value">${totalUsd.toFixed(2)} $</div>
        </div>
        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeTab === 'candidats' ? 'active' : ''}" data-tab="candidats">Candidats (${filteredCand.length})</button>
          <button type="button" class="tab-btn ${activeTab === 'versements' ? 'active' : ''}" data-tab="versements">Versements (${filteredVer.length})</button>
        </div>
        ${
          activeTab === 'candidats'
            ? `<div class="table-responsive"><table><thead><tr><th>Nom</th><th>Motif</th><th>Prévu (USD)</th><th>Statut</th></tr></thead><tbody>
                ${filteredCand.map((c) => `<tr><td>${c.nom}</td><td>${c.motif}</td><td>${c.montantPrevu.toFixed(2)} $</td><td><span class="badge">${c.statut}</span></td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">Aucun candidat</td></tr>'}
              </tbody></table></div>`
            : `<div class="table-responsive"><table><thead><tr><th>Date</th><th>Candidat</th><th>Montant</th><th>Éq. USD</th></tr></thead><tbody>
                ${filteredVer.map((v) => `<tr><td>${v.date}</td><td>${v.candidatNom}</td><td>${v.montant} ${v.devise}</td><td>${v.equivalentUsd.toFixed(2)} $</td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">Aucun versement</td></tr>'}
              </tbody></table></div>`
        }
      </section>
    `;

    container.querySelector('#btn-add-cand')?.addEventListener('click', openCandidatModal);
    container.querySelector('#btn-add-ver')?.addEventListener('click', openVersementModal);
    container.querySelectorAll('.tab-btn[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        draw();
      });
    });
  }

  draw();
}
