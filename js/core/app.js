import { PROVINCES_RDC } from '../config/constants.js';
import { printSettingsService } from '../services/print-settings.service.js';
import { openPrintOptionsModal } from '../ui/print-dialog.js';
import { router } from './router.js';
import { store } from './store.js';

function showToast(message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function openModal({ title, body, footer = '', onMount }) {
  const backdrop = document.getElementById('modal-backdrop');
  const box = document.getElementById('modal-box');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-footer').innerHTML = footer;
  backdrop.classList.remove('hidden');
  onMount?.(box);
}

function closeModal() {
  document.getElementById('modal-backdrop')?.classList.add('hidden');
}

function setDrawerOpen(open) {
  const drawer = document.getElementById('hamburger-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const btn = document.getElementById('btn-hamburger');
  if (drawer) drawer.style.transform = '';
  drawer?.classList.toggle('open', open);
  backdrop?.classList.toggle('hidden', !open);
  btn?.setAttribute('aria-expanded', String(open));
}

function setupDrawerSwipe() {
  const drawer = document.getElementById('hamburger-drawer');
  const edge = document.getElementById('swipe-edge');
  if (!drawer) return;

  const drawerWidth = 290;
  let startX = 0;
  let startY = 0;
  let currentX = 0;
  let mode = null; // 'open' | 'close' | null

  const onTouchStart = (e, forceMode) => {
    const t = e.touches?.[0];
    if (!t) return;
    startX = t.clientX;
    startY = t.clientY;
    currentX = startX;
    mode = forceMode;
    drawer.style.transition = 'none';
  };

  const onTouchMove = (e) => {
    if (!mode) return;
    const t = e.touches?.[0];
    if (!t) return;
    currentX = t.clientX;
    const dx = currentX - startX;
    const dy = t.clientY - startY;

    if (Math.abs(dy) > Math.abs(dx) * 1.35 && Math.abs(dx) < 25) return;

    if (mode === 'open') {
      const clamped = Math.max(-drawerWidth, Math.min(0, -drawerWidth + Math.max(0, dx)));
      drawer.classList.add('open');
      drawer.style.transform = `translateX(${clamped}px)`;
    } else if (mode === 'close') {
      const clamped = Math.max(-drawerWidth, Math.min(0, Math.min(0, dx)));
      drawer.style.transform = `translateX(${clamped}px)`;
    }
  };

  const onTouchEnd = () => {
    if (!mode) return;
    const dx = currentX - startX;
    drawer.style.transition = 'transform .22s ease';

    if (mode === 'open') {
      setDrawerOpen(dx > 55);
    } else if (mode === 'close') {
      if (dx < -55) setDrawerOpen(false);
      else setDrawerOpen(true);
    }
    mode = null;
  };

  edge?.addEventListener('touchstart', (e) => onTouchStart(e, 'open'), { passive: true });
  window.addEventListener('touchstart', (e) => {
    if (mode) return;
    const t = e.touches?.[0];
    if (!t) return;
    const isOpen = drawer.classList.contains('open');
    if (!isOpen && t.clientX <= 28) {
      onTouchStart(e, 'open');
    } else if (isOpen && t.clientX <= drawerWidth + 24) {
      onTouchStart(e, 'close');
    }
  }, { passive: true });

  window.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
}

function applyTheme(darkMode) {
  document.body.classList.toggle('dark-mode', darkMode);
  document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  const btn = document.getElementById('btn-theme');
  if (btn) btn.textContent = darkMode ? '☀️' : '🌙';
}

function openProvinceModal() {
  const current = store.getState().province;
  const items = ['Toutes', ...PROVINCES_RDC]
    .map((p) => `<button type="button" class="drawer-item province-choice ${p === current ? 'active' : ''}" data-prov="${p}">${p}</button>`)
    .join('');

  openModal({
    title: 'Sélectionner une province',
    body: `<div style="display:flex;flex-direction:column;gap:4px;max-height:55vh;overflow:auto;">${items}</div>`,
    onMount: (box) => {
      box.querySelectorAll('.province-choice').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prov = btn.dataset.prov;
          store.setState({ province: prov });
          updateProvinceLabel(prov);
          router.render();
          closeModal();
          showToast(`Province active : ${prov}`);
        });
      });
    }
  });
}

function updateProvinceLabel(prov) {
  const btn = document.getElementById('btn-province');
  if (btn) btn.textContent = `📍 ${prov}`;
}

function openTutorialModal() {
  openModal({
    title: "📘 Tutoriel d'utilisation — EMM RDC",
    body: `
      <ol style="padding-left:18px;line-height:1.6;">
        <li><strong>Menu tactile</strong> : glissez le doigt de la gauche vers la droite pour ouvrir le menu, ou vers la gauche pour le fermer.</li>
        <li><strong>Retour rapide (←)</strong> : utilisez la flèche <strong>←</strong> en haut ou le bouton <em>← Retour</em> dans chaque module pour revenir jusqu'au Tableau de bord.</li>
        <li><strong>Province active</strong> : appuyez sur <em>📍 Toutes</em> en haut pour filtrer les 26 provinces de la RDC.</li>
        <li><strong>Impression PDF</strong> : utilisez le bouton <em>🖨️ Imprimer PDF</em> dans SUIVI DE VERSEMENT pour générer un relevé officiel.</li>
      </ol>
    `,
    footer: `<button type="button" id="btn-close-tuto">Fermer</button>`,
    onMount: (box) => box.querySelector('#btn-close-tuto')?.addEventListener('click', closeModal)
  });
}

export const app = {
  init() {
    printSettingsService.apply();
    const state = store.getState();
    applyTheme(state.darkMode);
    updateProvinceLabel(state.province);

    const userInfo = document.getElementById('drawer-user-info');
    if (userInfo && state.user) {
      userInfo.textContent = `${state.user.email} (${state.user.role})`;
    }

    const headerLeft = document.querySelector('.header-left');
    if (headerLeft && !document.getElementById('btn-back')) {
      const btnBack = document.createElement('button');
      btnBack.id = 'btn-back';
      btnBack.type = 'button';
      btnBack.className = 'icon-btn hidden';
      btnBack.title = 'Retour';
      btnBack.setAttribute('aria-label', 'Retour');
      btnBack.textContent = '←';
      headerLeft.insertBefore(btnBack, headerLeft.firstChild);
    }

    document.getElementById('btn-back')?.addEventListener('click', () => {
      const modalBackdrop = document.getElementById('modal-backdrop');
      if (modalBackdrop && !modalBackdrop.classList.contains('hidden')) {
        closeModal();
        return;
      }
      router.goBack();
    });

    document.getElementById('app-header')?.classList.remove('hidden');
    document.getElementById('bottom-nav')?.classList.remove('hidden');

    document.getElementById('btn-hamburger')?.addEventListener('click', () => setDrawerOpen(true));
    document.getElementById('btn-bottom-menu')?.addEventListener('click', () => setDrawerOpen(true));
    document.getElementById('btn-close-drawer')?.addEventListener('click', () => setDrawerOpen(false));
    document.getElementById('drawer-backdrop')?.addEventListener('click', () => setDrawerOpen(false));

    setupDrawerSwipe();

    document.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        router.navigate(btn.dataset.route);
        setDrawerOpen(false);
      });
    });

    document.getElementById('btn-open-tutorial')?.addEventListener('click', () => {
      setDrawerOpen(false);
      openTutorialModal();
    });

    document.getElementById('btn-open-print-options')?.addEventListener('click', () => {
      setDrawerOpen(false);
      openPrintOptionsModal({ openModal, closeModal, onToast: showToast });
    });

    document.getElementById('btn-province')?.addEventListener('click', openProvinceModal);
    document.getElementById('btn-theme')?.addEventListener('click', () => {
      const next = !store.getState().darkMode;
      store.setState({ darkMode: next });
      applyTheme(next);
    });

    document.getElementById('modal-close')?.addEventListener('click', closeModal);
    document.getElementById('modal-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });

    const syncOnlineStatus = () => {
      const online = navigator.onLine;
      store.setState({ online });
      document.getElementById('offline-banner')?.classList.toggle('hidden', online);
    };
    window.addEventListener('online', syncOnlineStatus);
    window.addEventListener('offline', syncOnlineStatus);
    syncOnlineStatus();

    router.setHelpers({ openModal, closeModal, onToast: showToast });
    router.render(state.route);
    router.updateBackButton();

    const splash = document.getElementById('splash-screen');
    if (splash) {
      setTimeout(() => {
        splash.classList.add('hidden');
        splash.style.display = 'none';
      }, 1200);
    }
  }
};
