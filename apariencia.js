// La apariencia del taller es independiente de las tintas de la lámina.
// Se aplica antes de cargar el CSS para evitar un destello al abrir el editor.
(() => {
  'use strict';
  const key = 'atlas-libre.apariencia';
  const root = document.documentElement;
  const bar = document.querySelector('meta[name="theme-color"]');
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let choice = null;
  let toggle, reset;
  const valid = value => value === 'light' || value === 'dark' ? value : null;
  try { choice = valid(localStorage.getItem(key)); } catch { /* Almacenamiento bloqueado. */ }

  function apply() {
    const mode = choice || (system.matches ? 'dark' : 'light');
    const dark = mode === 'dark';
    root.dataset.appearance = mode;
    bar.content = dark ? '#15191d' : '#fffefa';
    if (!toggle) return;
    const label = dark ? 'Modo claro' : 'Modo oscuro';
    toggle.querySelector('span').textContent = label;
    toggle.title = 'Activar ' + label.toLowerCase();
    toggle.setAttribute('aria-label', toggle.title);
    reset.hidden = !choice;
  }

  function choose(value) {
    choice = value;
    apply();
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch { /* La elección sigue vigente en esta pestaña. */ }
  }

  apply();
  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.getElementById('appearance');
    reset = document.getElementById('systemAppearance');
    toggle.onclick = () => choose(root.dataset.appearance === 'dark' ? 'light' : 'dark');
    reset.onclick = () => choose(null);
    apply();
  }, {once: true});
  system.addEventListener('change', () => { if (!choice) apply(); });
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    choice = valid(event.newValue);
    apply();
  });
})();
