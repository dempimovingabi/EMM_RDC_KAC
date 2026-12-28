import { localDbService } from '../../services/local-db.service.js';

const KEY_PATRIMOINE = 'emm_patrimoine_biens';

export function renderPatrimoinePage(container, { openModal, closeModal, onToast, province }) {
  let biens = localDbService.get(KEY_PATRIMOINE, []);
  const save = () => localDbService.set(KEY_PATRIMOINE, biens);

  function openBienModal() {
    openModal({
      title: 'Ajouter un bien / équipement',
      body: `
        <div class="form-group"><label>Site / Lieu de culte</label><input id="pat-site" type="text" placeholder="Ex. Centre Kinshasa" /></div>
        <div class="form-group"><label>Désignation</label><input id="pat-des" type="text" placeholder="Ex. Chaises plastiques" /></div>
        <div class="grid-4">
          <div class="form-group"><label>Neuf</label><input id="pat-neuf" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Passable</label><input id="pat-pass" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Mauvais</label><input id="pat-mauv" type="number" min="0" value="0" /></div>
          <div class="form-group"><label>Cassé</label><input id="pat-cass" type="number" min="0" value="0" /></div>
        </div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-pat">Enregistrer</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-pat').addEventListener('click', () => {
          const neuf = Number(box.querySelector('#pat-neuf').value) || 0;
          const passable = Number(box.querySelector('#pat-pass').value) || 0;
          const mauvais = Number(box.querySelector('#pat-mauv').value) || 0;
          const casse = Number(box.querySelector('#pat-cass').value) || 0;
          biens.push({
            id: `b_${Date.now()}`,
            province: province || 'Toutes',
            site: box.querySelector('#pat-site').value.trim() || 'Site',
            designation: box.querySelector('#pat-des').value.trim() || 'Bien',
            neuf, passable, mauvais, casse,
            total: neuf + passable + mauvais + casse
          });
          save();
          closeModal();
          onToast?.('Bien enregistré.');
          draw();
        });
      }
    });
  }

  function draw() {
    container.innerHTML = `
      <section class="card printable-zone">
        <div class="flex-between mb-2">
          <h2>🏛️ Patrimoine & Équipements</h2>
          <button type="button" class="btn-primary" id="btn-add-pat">+ Ajouter un bien</button>
        </div>
        <div class="table-responsive">
          <table>
            <thead><tr><th>Site</th><th>Désignation</th><th>Neuf</th><th>Passable</th><th>Mauvais</th><th>Cassé</th><th>Total</th></tr></thead>
            <tbody>
              ${biens.map((b) => `<tr><td>${b.site}</td><td>${b.designation}</td><td>${b.neuf}</td><td>${b.passable}</td><td>${b.mauvais}</td><td>${b.casse}</td><td><strong>${b.total}</strong></td></tr>`).join('') || '<tr><td colspan="7" class="text-muted">Aucun bien inventorié</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    `;
    container.querySelector('#btn-add-pat')?.addEventListener('click', openBienModal);
  }

  draw();
}
