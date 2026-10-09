// Paste-your-key panel with auto-rotation. Emits `save-token`; the host pipes it to
// `total-recall openwiki token set --stdin` (stored in secrets, never shown again).
class OpenwikiPanel extends HTMLElement {
  set view(value) { this._view = value; this.render(); }
  get view() { return this._view; }
  connectedCallback() { this.render(); }
  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    root.replaceChildren();
    const present = Boolean(this._view && this._view.present);
    const style = document.createElement('style');
    style.textContent = ':host { display:block; color:var(--color-text); background:var(--color-surface); border:1px solid var(--color-border); border-radius:var(--radius-md); padding:var(--spacing-md); } .row { display:flex; gap:8px; margin-top:8px; flex-wrap:wrap; } input, select { flex:1; min-height:38px; padding:6px 8px; border-radius:var(--radius-md); border:1px solid var(--color-border); background:var(--color-surface); color:var(--color-text); } button { min-height:38px; padding:6px 12px; border-radius:var(--radius-md); border:1px solid var(--color-border); background:var(--color-surface); color:var(--color-text); font-weight:700; cursor:pointer; }';
    const title = document.createElement('h3');
    title.textContent = "OpenWiki Configuration & Secrets";
    const state = document.createElement('p');
    state.textContent = present ? 'A key is saved in the Total Recall secrets store. Paste a new one to replace or rotate it.' : 'No key yet. Paste it to start using this plugin.';
    const form = document.createElement('form');
    form.className = 'row';
    const input = document.createElement('input');
    input.type = 'password'; input.autocomplete = 'off'; input.required = true;
    input.placeholder = "OPENWIKI_API_KEY";
    input.setAttribute('aria-label', "OpenWiki API key");

    const rotSelect = document.createElement('select');
    rotSelect.setAttribute('aria-label', 'Auto-rotation schedule');
    [
      { val: '30', lbl: 'Rotate every 30 days (Recommended)' },
      { val: '60', lbl: 'Rotate every 60 days' },
      { val: '90', lbl: 'Rotate every 90 days' },
      { val: '0', lbl: 'Manual / No auto-rotation' }
    ].forEach((r) => {
      const ro = document.createElement('option');
      ro.value = r.val;
      ro.textContent = r.lbl;
      rotSelect.appendChild(ro);
    });

    const button = document.createElement('button');
    button.type = 'submit'; button.textContent = 'Save and test';
    form.append(input, rotSelect, button);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      this.dispatchEvent(new CustomEvent('save-token', {
        detail: { key: "OPENWIKI_API_KEY", token: input.value.trim(), rotation_days: parseInt(rotSelect.value, 10) },
        bubbles: true,
        composed: true
      }));
      input.value = '';
    });
    root.append(style, title, state, form);
  }
}
customElements.define('openwiki-panel', OpenwikiPanel);
