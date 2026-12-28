import { PRINT_FONTS, PRINT_FONT_SIZES } from '../config/constants.js';
import { printSettingsService } from '../services/print-settings.service.js';

export function openPrintOptionsModal({ openModal, closeModal, onToast }) {
  const current = printSettingsService.get();

  const fontOptions = PRINT_FONTS.map(
    (font) => `<option value="${font}" ${font === current.fontFamily ? 'selected' : ''}>${font}</option>`
  ).join('');

  const sizeOptions = PRINT_FONT_SIZES.map(
    (size) => `<option value="${size}" ${size === current.fontSize ? 'selected' : ''}>${size} px</option>`
  ).join('');

  openModal({
    title: "Options d'impression (12 polices / ≤ 24 px)",
    body: `
      <div class="print-field-row">
        <label for="print-font-select">Police de caractères (12 choix)</label>
        <select id="print-font-select">${fontOptions}</select>
      </div>
      <div class="print-field-row">
        <label for="print-size-select">Taille du texte (10 px à 24 px)</label>
        <select id="print-size-select">${sizeOptions}</select>
      </div>
      <div id="print-preview" class="print-preview-box">
        Aperçu officiel EMM-RDC — Fréquences, Finance & Rapports A4.
      </div>
    `,
    footer: `
      <button id="btn-print-now" type="button">🖨️ Imprimer A4</button>
      <button id="btn-save-print-settings" type="button">Enregistrer</button>
    `,
    onMount: (modalEl) => {
      const fontEl = modalEl.querySelector('#print-font-select');
      const sizeEl = modalEl.querySelector('#print-size-select');
      const previewEl = modalEl.querySelector('#print-preview');

      const syncPreview = () => {
        previewEl.style.fontFamily = `"${fontEl.value}", sans-serif`;
        previewEl.style.fontSize = `${sizeEl.value}px`;
      };

      fontEl.addEventListener('change', syncPreview);
      sizeEl.addEventListener('change', syncPreview);

      modalEl.querySelector('#btn-save-print-settings').addEventListener('click', () => {
        printSettingsService.apply({ fontFamily: fontEl.value, fontSize: Number(sizeEl.value) });
        onToast?.("Options d'impression enregistrées.");
        closeModal();
      });

      modalEl.querySelector('#btn-print-now').addEventListener('click', () => {
        printSettingsService.apply({ fontFamily: fontEl.value, fontSize: Number(sizeEl.value) });
        closeModal();
        setTimeout(() => window.print(), 120);
      });
    }
  });
}
