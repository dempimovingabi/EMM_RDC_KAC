import { STORAGE_KEYS, TYPES_ENTITE } from '../../../config/constants.js';
import { localDbService } from '../../../services/local-db.service.js';

const DEFAULT_CULTES_DATA = {
  culteDate: '2026-11-15',
  provinces: [
    {
      province: 'KINSHASA',
      entites: [
        { nom: 'CENTRE DE FORMATION KINSHASA', type: 'Centre de formation', mb: 80, sy: 90, nv: 6, obs: '' },
        { nom: 'JOHREI CENTER GOMBE', type: 'Johrei Center', mb: 74, sy: 105, nv: 5, obs: '' },
        { nom: 'JOHREI CENTER NGALIEMA', type: 'Johrei Center', mb: 70, sy: 98, nv: 5, obs: '' }
      ]
    },
    {
      province: 'KASAÏ-CENTRAL',
      entites: [
        { nom: 'FOYER KANANGA CENTRAL', type: 'Foyer de Lumière', mb: 43, sy: 475, nv: 22, obs: 'DIM. NORMAL ET MERCREDI' }
      ]
    },
    {
      province: 'KASAÏ',
      entites: [
        { nom: 'JOHREI CENTER TSHIKAPA', type: 'Johrei Center', mb: 16, sy: 198, nv: 16, obs: '' }
      ]
    },
    {
      province: 'KASAÏ-ORIENTAL',
      entites: [
        { nom: 'JOHREI CENTER MBUJI-MAYI', type: 'Johrei Center', mb: 32, sy: 126, nv: 0, obs: '' }
      ]
    },
    {
      province: 'LOMAMI',
      entites: [
        { nom: 'FOYER KABINDA', type: 'Foyer de Lumière', mb: 4, sy: 61, nv: 1, obs: '' }
      ]
    },
    {
      province: 'HAUT-KATANGA',
      entites: [
        { nom: 'FOYER LUBUMBASHI', type: 'Foyer de Lumière', mb: 27, sy: 84, nv: 0, obs: '' }
      ]
    },
    {
      province: 'LUALABA',
      entites: [
        { nom: 'FOYER KOLWEZI', type: 'Foyer de Lumière', mb: 55, sy: 234, nv: 8, obs: '' }
      ]
    },
    {
      province: 'KONGO-CENTRAL',
      entites: [
        { nom: 'JOHREI CENTER MATADI', type: 'Johrei Center', mb: 44, sy: 98, nv: 6, obs: '' }
      ]
    },
    {
      province: 'KWILU',
      entites: [
        { nom: 'FOYER BANDUNDU', type: 'Foyer de Lumière', mb: 18, sy: 178, nv: 8, obs: '' }
      ]
    },
    {
      province: 'À CLASSER / AUTRES PROVINCES',
      entites: [
        { nom: 'ENTITÉ À RECLASSER', type: 'Foyer de Lumière', mb: 47, sy: 469, nv: 33, obs: '' }
      ]
    }
  ]
};

function sanitizeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function toNonNegInt(val) {
  const n = parseInt(val, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function loadCultesData() {
  const saved = localDbService.get(STORAGE_KEYS.CULTES_DATA, null);
  if (!saved || !Array.isArray(saved.provinces)) {
    const clone = structuredClone(DEFAULT_CULTES_DATA);
    localDbService.set(STORAGE_KEYS.CULTES_DATA, clone);
    return clone;
  }
  return saved;
}

export function saveCultesData(data) {
  localDbService.set(STORAGE_KEYS.CULTES_DATA, data);
}

export function computeCultesStats(data) {
  const provincesStats = data.provinces.map((p) => {
    let mb = 0, sy = 0, nv = 0, total = 0;
    const entites = (p.entites || []).map((e) => {
      const eMb = toNonNegInt(e.mb);
      const eSy = toNonNegInt(e.sy);
      const eNv = toNonNegInt(e.nv);
      const eTotal = eMb + eSy + eNv;
      mb += eMb; sy += eSy; nv += eNv; total += eTotal;
      return { ...e, mb: eMb, sy: eSy, nv: eNv, total: eTotal };
    });
    return { province: p.province, entites, mb, sy, nv, total };
  });

  const totalRdc = provincesStats.reduce(
    (acc, p) => ({
      mb: acc.mb + p.mb,
      sy: acc.sy + p.sy,
      nv: acc.nv + p.nv,
      total: acc.total + p.total,
      entites: acc.entites + p.entites.length
    }),
    { mb: 0, sy: 0, nv: 0, total: 0, entites: 0 }
  );

  const byType = TYPES_ENTITE.map((type) => ({
    type,
    count: 0,
    mb: 0,
    sy: 0,
    nv: 0,
    total: 0
  }));

  provincesStats.forEach((p) => {
    p.entites.forEach((e) => {
      const row = byType.find((t) => t.type === e.type);
      if (row) {
        row.count += 1;
        row.mb += e.mb;
        row.sy += e.sy;
        row.nv += e.nv;
        row.total += e.total;
      }
    });
  });

  return { provincesStats, totalRdc, byType };
}

export function exporterCSV(data) {
  const { provincesStats, totalRdc } = computeCultesStats(data);
  const lines = [
    ['PROVINCE', "TYPE D'ENTITÉ", 'DÉNOMINATION', 'MB', 'SY', 'NV', 'TOTAL', 'OBSERVATIONS'].join(';')
  ];

  provincesStats.forEach((p) => {
    p.entites.forEach((e) => {
      lines.push([
        p.province,
        e.type,
        e.nom,
        e.mb,
        e.sy,
        e.nv,
        e.total,
        (e.obs || '').replace(/;/g, ',')
      ].join(';'));
    });
    lines.push([p.province, 'SOUS-TOTAL', '', p.mb, p.sy, p.nv, p.total, ''].join(';'));
  });

  lines.push(['TOTAL GÉNÉRAL RDC', '', '', totalRdc.mb, totalRdc.sy, totalRdc.nv, totalRdc.total, ''].join(';'));

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Frequence_EMM_RDC.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export function renderStatistiquesCultes(container, { openModal, closeModal, onToast }) {
  let data = loadCultesData();
  let activeView = 'province';

  function openEntityModal(provName = data.provinces[0]?.province || 'KINSHASA', editIndex = null) {
    const provObj = data.provinces.find((p) => p.province === provName);
    const existing = editIndex !== null && provObj ? provObj.entites[editIndex] : null;

    const provOptions = data.provinces
      .map((p) => `<option value="${sanitizeText(p.province)}" ${p.province === provName ? 'selected' : ''}>${sanitizeText(p.province)}</option>`)
      .join('');

    const typeOptions = TYPES_ENTITE
      .map((t) => `<option value="${sanitizeText(t)}" ${existing?.type === t ? 'selected' : ''}>${sanitizeText(t)}</option>`)
      .join('');

    openModal({
      title: existing ? 'Modifier / Réaffecter une entité' : 'Ajouter une entité',
      body: `
        <div class="form-group"><label>Province</label><select id="ent-prov">${provOptions}</select></div>
        <div class="form-group"><label>Type d'entité</label><select id="ent-type">${typeOptions}</select></div>
        <div class="form-group"><label>Dénomination</label><input id="ent-nom" type="text" value="${sanitizeText(existing?.nom || '')}" required /></div>
        <div class="grid-3">
          <div class="form-group"><label>MB</label><input id="ent-mb" type="number" min="0" value="${existing?.mb ?? 0}" /></div>
          <div class="form-group"><label>SY</label><input id="ent-sy" type="number" min="0" value="${existing?.sy ?? 0}" /></div>
          <div class="form-group"><label>NV</label><input id="ent-nv" type="number" min="0" value="${existing?.nv ?? 0}" /></div>
        </div>
        <div class="form-group"><label>Observations</label><input id="ent-obs" type="text" value="${sanitizeText(existing?.obs || '')}" /></div>
      `,
      footer: `<button type="button" class="btn-primary" id="btn-save-ent">Enregistrer</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-ent').addEventListener('click', () => {
          const targetProv = box.querySelector('#ent-prov').value;
          const nom = box.querySelector('#ent-nom').value.trim().toUpperCase();
          if (!nom) return onToast?.('Veuillez saisir une dénomination.');

          const entityObj = {
            nom,
            type: box.querySelector('#ent-type').value,
            mb: toNonNegInt(box.querySelector('#ent-mb').value),
            sy: toNonNegInt(box.querySelector('#ent-sy').value),
            nv: toNonNegInt(box.querySelector('#ent-nv').value),
            obs: box.querySelector('#ent-obs').value.trim()
          };

          if (existing && provObj) {
            provObj.entites.splice(editIndex, 1);
          }
          const destProv = data.provinces.find((p) => p.province === targetProv);
          if (destProv) destProv.entites.push(entityObj);

          saveCultesData(data);
          closeModal();
          onToast?.('Entité enregistrée.');
          draw();
        });
      }
    });
  }

  function openProvinceModal() {
    openModal({
      title: 'Ajouter une province',
      body: `<div class="form-group"><label>Nom de la province</label><input id="new-prov-name" type="text" placeholder="Ex. NORD-KIVU" /></div>`,
      footer: `<button type="button" class="btn-primary" id="btn-save-prov">Ajouter</button>`,
      onMount: (box) => {
        box.querySelector('#btn-save-prov').addEventListener('click', () => {
          const name = box.querySelector('#new-prov-name').value.trim().toUpperCase();
          if (!name) return;
          if (!data.provinces.some((p) => p.province === name)) {
            data.provinces.push({ province: name, entites: [] });
            saveCultesData(data);
            onToast?.(`Province ${name} ajoutée.`);
          }
          closeModal();
          draw();
        });
      }
    });
  }

  function draw() {
    const { provincesStats, totalRdc, byType } = computeCultesStats(data);

    const blocksHtml = provincesStats
      .map((p) => {
        const rows = p.entites
          .map(
            (e, idx) => `
              <tr>
                <td>${sanitizeText(e.type)}</td>
                <td>${sanitizeText(e.nom)}</td>
                <td>${e.mb}</td>
                <td>${e.sy}</td>
                <td>${e.nv}</td>
                <td><strong>${e.total}</strong></td>
                <td>${sanitizeText(e.obs)}</td>
                <td>
                  <button type="button" class="btn-sm btn-edit-ent" data-prov="${sanitizeText(p.province)}" data-idx="${idx}">✏️</button>
                  <button type="button" class="btn-sm btn-danger btn-del-ent" data-prov="${sanitizeText(p.province)}" data-idx="${idx}">🗑️</button>
                </td>
              </tr>`
          )
          .join('');

        return `
          <div class="card">
            <div class="flex-between mb-2">
              <h3>${sanitizeText(p.province)} <span class="badge">${p.entites.length} entité(s)</span></h3>
              <button type="button" class="btn-sm btn-primary btn-add-prov-ent" data-prov="${sanitizeText(p.province)}">+ Entité</button>
            </div>
            <div class="table-responsive">
              <table>
                <thead>
                  <tr><th>Type</th><th>Dénomination</th><th>MB</th><th>SY</th><th>NV</th><th>Total</th><th>Obs</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  ${rows || '<tr><td colspan="8" class="text-muted">Aucune entité</td></tr>'}
                  <tr class="subtotal-row">
                    <td colspan="2">Sous-total ${sanitizeText(p.province)}</td>
                    <td>${p.mb}</td><td>${p.sy}</td><td>${p.nv}</td><td>${p.total}</td><td colspan="2"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>`;
      })
      .join('');

    const typeRows = byType
      .map((t) => `<tr><td>${sanitizeText(t.type)}</td><td>${t.count}</td><td>${t.mb}</td><td>${t.sy}</td><td>${t.nv}</td><td><strong>${t.total}</strong></td></tr>`)
      .join('');

    container.innerHTML = `
      <div class="card printable-zone">
        <div class="flex-between mb-2">
          <div>
            <h3>EMM-RDC — Fréquence Culte</h3>
            <label class="mt-1" style="display:inline-flex;align-items:center;gap:8px;">
              Culte du :
              <input id="culte-date-input" type="date" value="${sanitizeText(data.culteDate || '')}" style="width:auto;" />
            </label>
          </div>
          <div class="flex-between">
            <button type="button" class="btn-primary" id="btn-add-ent-global">+ Ajouter une Entité</button>
            <button type="button" id="btn-add-prov">+ Province</button>
            <button type="button" id="btn-export-csv">Exporter Excel (CSV)</button>
          </div>
        </div>

        <div class="tabs-bar">
          <button type="button" class="tab-btn ${activeView === 'province' ? 'active' : ''}" data-view="province">Saisie par Province</button>
          <button type="button" class="tab-btn ${activeView === 'type' ? 'active' : ''}" data-view="type">Synthèse Nationale par Type</button>
        </div>

        ${
          activeView === 'province'
            ? `${blocksHtml}
               <div class="card">
                 <strong>TOTAL GÉNÉRAL RDC</strong> : ${totalRdc.mb.toLocaleString('fr-FR')} MB /
                 ${totalRdc.sy.toLocaleString('fr-FR')} SY /
                 ${totalRdc.nv.toLocaleString('fr-FR')} NV —
                 <strong>${totalRdc.total.toLocaleString('fr-FR')}</strong> (${totalRdc.entites} entités)
               </div>`
            : `<div class="table-responsive">
                 <table>
                   <thead><tr><th>Type d'entité</th><th>Nb actives</th><th>MB</th><th>SY</th><th>NV</th><th>TOTAL</th></tr></thead>
                   <tbody>
                     ${typeRows}
                     <tr class="total-row">
                       <td>TOTAL NATIONAL</td>
                       <td>${totalRdc.entites}</td>
                       <td>${totalRdc.mb}</td>
                       <td>${totalRdc.sy}</td>
                       <td>${totalRdc.nv}</td>
                       <td>${totalRdc.total}</td>
                     </tr>
                   </tbody>
                 </table>
               </div>`
        }
      </div>
    `;

    container.querySelector('#culte-date-input')?.addEventListener('change', (e) => {
      data.culteDate = e.target.value;
      saveCultesData(data);
    });

    container.querySelectorAll('.tab-btn[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeView = btn.dataset.view;
        draw();
      });
    });

    container.querySelector('#btn-add-ent-global')?.addEventListener('click', () => openEntityModal());
    container.querySelector('#btn-add-prov')?.addEventListener('click', openProvinceModal);
    container.querySelector('#btn-export-csv')?.addEventListener('click', () => {
      exporterCSV(data);
      onToast?.('Export Frequence_EMM_RDC.csv généré.');
    });

    container.querySelectorAll('.btn-add-prov-ent').forEach((btn) => {
      btn.addEventListener('click', () => openEntityModal(btn.dataset.prov));
    });

    container.querySelectorAll('.btn-edit-ent').forEach((btn) => {
      btn.addEventListener('click', () => openEntityModal(btn.dataset.prov, Number(btn.dataset.idx)));
    });

    container.querySelectorAll('.btn-del-ent').forEach((btn) => {
      btn.addEventListener('click', () => {
        const provObj = data.provinces.find((p) => p.province === btn.dataset.prov);
        if (!provObj) return;
        const ent = provObj.entites[Number(btn.dataset.idx)];
        if (confirm(`Supprimer l'entité "${ent?.nom}" ?`)) {
          provObj.entites.splice(Number(btn.dataset.idx), 1);
          saveCultesData(data);
          onToast?.('Entité supprimée.');
          draw();
        }
      });
    });
  }

  draw();
}

