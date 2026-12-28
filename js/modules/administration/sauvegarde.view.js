import { STORAGE_KEYS } from '../../config/constants.js';

export function renderAdministrationPage(container, { onToast }) {
  function exportBackupJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      data: {}
    };
    Object.values(STORAGE_KEYS).forEach((key) => {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        try { payload.data[key] = JSON.parse(raw); } catch { payload.data[key] = raw; }
      }
    });
    ['emm_candidats', 'emm_versements', 'emm_depouillements', 'emm_patrimoine_biens'].forEach((key) => {
      const raw = localStorage.getItem(key);
      if (raw !== null) {
        try { payload.data[key] = JSON.parse(raw); } catch { payload.data[key] = raw; }
      }
    });

    const dateStr = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EMM_BACKUP_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast?.(`Sauvegarde EMM_BACKUP_${dateStr}.json générée.`);
  }

  container.innerHTML = `
    <section class="card printable-zone">
      <h2>⚙️ Administration & Sauvegarde</h2>
      <p class="text-muted">Sauvegardez ou restaurez l'intégralité des données locales de l'application.</p>
      <div class="flex-between mt-2">
        <button type="button" class="btn-primary" id="btn-export-backup">💾 Exporter Backup JSON</button>
        <label class="btn" style="cursor:pointer;">
          📂 Importer Backup JSON
          <input id="input-import-backup" type="file" accept=".json" class="hidden" />
        </label>
      </div>
    </section>
  `;

  container.querySelector('#btn-export-backup')?.addEventListener('click', exportBackupJson);
  container.querySelector('#input-import-backup')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed?.data && typeof parsed.data === 'object') {
          Object.entries(parsed.data).forEach(([k, v]) => {
            localStorage.setItem(k, JSON.stringify(v));
          });
          onToast?.('Sauvegarde restaurée avec succès.');
        }
      } catch {
        onToast?.('Fichier JSON invalide.');
      }
    };
    reader.readAsText(file);
  });
}
