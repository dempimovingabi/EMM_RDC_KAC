import { localDbService } from '../../services/local-db.service.js';

const KEY_DEPOUILLEMENT = 'emm_depouillements';

export function renderDepouillementPage(container, { openModal, closeModal, onToast, province }) {
  let seances = localDbService.get(KEY_DEPOUILLEMENT, []);
  const save = () => localDbService.set(KEY_DEPOUILLEMENT, seances);

  function openSeanceModal() {
    openModal({
      title: 'Nouvelle séance de dépouillement',
      body: `
        <div class="grid-2">
          <div class="form-group"><label>Date</label><input id="dep-date" type="date" value="${new Date().toISOString().slice(0, 10)}" /></div>
          <div class="form-group"><label>Phase</label><select id="dep-phase"><option>Phase 1</option><option>Phase 2</option><option>Phase 3</option><option>Phase 4</option></select></div>
        </div>
        <div class="form-group"><label>Entité</label><input id="dep-entite" type="text" placeholder="Ex. Johrei Center Gombe" /></div>
        <div class="grid-2">
          <div class="form-group"><label>Offrandes Construction (FC)</label><input id="dep-const-fc" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Offrandes Normales (FC)</label><input id="dep-norm-fc" type="number" min="0" value="0" /></div>
        </div>
        <div class="form-group"><label>Frais de transport (FC)</label><input id="dep-transport" type="number" min="0" value="0" /></div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-dep">Enregistrer</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-dep').addEventListener('click', () => {
          const constFc = Number(box.querySelector('#dep-const-fc').value) || 0;
          const normFc = Number(box.querySelector('#dep-norm-fc').value) || 0;
          const transport = Number(box.querySelector('#dep-transport').value) || 0;
          seances.push({
            id: `d_${Date.now()}`,
            province: province || 'Toutes',
            date: box.querySelector('#dep-date').value,
            phase: box.querySelector('#dep-phase').value,
            entite: box.querySelector('#dep-entite').value.trim() || 'Entité',
            constFc,
            normFc,
            transport,
            soldeNetFc: constFc + normFc - transport
          });
          save();
          closeModal();
          onToast?.('Séance enregistrée.');
          draw();
        });
      }
    });
  }

  function draw() {
    const totalNet = seances.reduce((s, x) => s + (Number(x.soldeNetFc) || 0), 0);
    container.innerHTML = `
      <section class="card printable-zone">
        <div class="flex-between mb-2">
          <h2>📦 Dépouillement des Offrandes</h2>
          <button type="button" class="btn-primary" id="btn-add-dep">+ Nouvelle séance</button>
        </div>
        <div class="kpi-card mb-2">
          <div class="kpi-label">Solde net cumulé (après transport)</div>
          <div class="kpi-value">${totalNet.toLocaleString('fr-FR')} FC</div>
        </div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Date</th><th>Phase</th><th>Entité</th><th>Construction</th><th>Normales</th><th>Transport</th><th>Net (FC)</th></tr></thead>
            <tbody>
              ${seances.map((s) => `<tr><td>${s.date}</td><td>${s.phase}</td><td>${s.entite}</td><td>${s.constFc}</td><td>${s.normFc}</td><td>${s.transport}</td><td><strong>${s.soldeNetFc}</strong></td></tr>`).join('') || '<tr><td colspan="7" class="text-muted">Aucune séance enregistrée</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;
    container.querySelector('#btn-add-dep')?.addEventListener('click', openSeanceModal);
  }

  draw();
}

