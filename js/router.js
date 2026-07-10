// ─── Hash-based SPA Router ────────────────────────────────────────────────────

const views = {};
const navItems = document.querySelectorAll('[data-view]');

export function registerView(id, { init, activate }) {
  views[id] = { id, init, activate, initialised: false };
}

export function navigate(id) {
  const target = views[id] || views['dictionary'];
  if (!target) return;

  // Hide all views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('view-active'));

  // Show target
  const el = document.getElementById(`view-${target.id}`);
  if (el) el.classList.add('view-active');

  // Update nav
  navItems.forEach(n => n.classList.toggle('nav-active', n.dataset.view === target.id));

  // Init once, then activate
  if (!target.initialised) {
    target.init?.();
    target.initialised = true;
  }
  target.activate?.();

  // Update hash silently
  history.replaceState(null, '', `#${target.id}`);
}

export function initRouter() {
  navItems.forEach(item => {
    item.addEventListener('click', () => navigate(item.dataset.view));
  });

  const hash = location.hash.slice(1);
  navigate(hash && views[hash] ? hash : 'dashboard');
}
