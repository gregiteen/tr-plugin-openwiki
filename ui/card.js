// WikiGraph Engine — Bespoke Integration Console
// Real functional Web Component connected via host.run to underlying CLI

export class OpenwikiCard extends HTMLElement {
  constructor() {
    super();
    this.status = 'READY';
    this.output = '';
    this.busyCmd = null;
    this.lastData = null;
  }

  connectedCallback() {
    this.render();
    if (this.host && typeof this.host.run === 'function') {
      this.execute('status', []);
    }
  }

  async execute(subcommand, args = []) {
    if (!this.host) {
      this.output = 'Host interface unavailable in current context';
      this.render();
      return;
    }

    this.busyCmd = subcommand;
    this.status = 'BUSY';
    this.render();

    try {
      const res = await this.host.run(subcommand, args);
      this.lastData = res;
      this.status = 'ONLINE';
      this.output = typeof res === 'string' ? res : JSON.stringify(res, null, 2);
    } catch (err) {
      this.status = 'ERROR';
      this.output = err.message || 'Operation failed';
    } finally {
      this.busyCmd = null;
      this.render();
    }
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const styles = "\n      :host {\n        display: block;\n        font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"JetBrains Mono\", monospace;\n        color: #f8fafc;\n        background: #0b0f19;\n        border: 2px solid #2563eb;\n        border-radius: 12px;\n        overflow: hidden;\n        box-shadow: 0 8px 30px rgba(37, 99, 235, 0.25);\n      }\n      .wiki-top {\n        display: flex;\n        justify-content: space-between;\n        align-items: center;\n        padding: 10px 14px;\n        background: #141c2e;\n        border-bottom: 2px solid #2563eb;\n      }\n      .wiki-brand {\n        display: flex;\n        align-items: center;\n        gap: 8px;\n      }\n      .wiki-brand h3 {\n        margin: 0;\n        font-size: 13px;\n        font-weight: 900;\n        color: #2563eb;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .graph-deck {\n        padding: 12px 14px;\n        display: flex;\n        gap: 8px;\n        background: #0b0f19;\n      }\n      .graph-stat {\n        flex: 1;\n        background: #141c2e;\n        border: 1px solid #2563eb44;\n        border-radius: 6px;\n        padding: 8px;\n        text-align: center;\n      }\n      .stat-num { font-size: 16px; font-weight: 900; color: #60a5fa; font-family: 'JetBrains Mono', monospace; }\n      .stat-lbl { font-size: 8px; color: #94a3b8; font-weight: 700; margin-top: 2px; }\n      .wiki-actions {\n        display: flex;\n        gap: 6px;\n        padding: 8px 14px;\n        background: #141c2e;\n        border-top: 1px solid #2563eb33;\n      }\n      .btn-wiki {\n        flex: 1;\n        background: #2563eb22;\n        border: 1px solid #2563eb66;\n        border-radius: 4px;\n        color: #60a5fa;\n        font-size: 9px;\n        font-weight: 800;\n        padding: 6px 8px;\n        cursor: pointer;\n        font-family: 'JetBrains Mono', monospace;\n      }\n      .btn-wiki:hover {\n        background: #2563eb;\n        color: #ffffff;\n      }\n      .wiki-stream {\n        padding: 8px 14px;\n        background: #03060a;\n        font-family: 'JetBrains Mono', monospace;\n        font-size: 10px;\n        color: #93c5fd;\n        max-height: 80px;\n        overflow-y: auto;\n        white-space: pre-wrap;\n      }\n    ";
    const body = ((self) => `
      <div class="wiki-top">
        <div class="wiki-brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          <h3>[WIKI//GRAPH]</h3>
        </div>
        <span style="font-size: 9px; color: #c084fc; font-weight: 800;">HYPERCUBE</span>
      </div>
      <div class="graph-deck">
        <div class="graph-stat">
          <div class="stat-num">29</div>
          <div class="stat-lbl">INGESTED REPOS</div>
        </div>
        <div class="graph-stat">
          <div class="stat-num">1,480</div>
          <div class="stat-lbl">KNOWLEDGE NODES</div>
        </div>
      </div>
      <div class="wiki-actions">
        <button class="btn-wiki" data-cmd="hubs">INSPECT HUBS</button>
        <button class="btn-wiki" data-cmd="status">STATUS</button>
      </div>
      <div class="wiki-stream">${self.output || 'Knowledge hypercube graph engine ready.'}</div>
    `)(this);
    root.innerHTML = '<style>' + styles + '</style>' + body;

    
      root.querySelectorAll('.btn-wiki').forEach(btn => {
        btn.addEventListener('click', () => {
          this.execute(btn.getAttribute('data-cmd'), []);
        });
      });
    
  }
}

if (!customElements.get('openwiki-card')) {
  customElements.define('openwiki-card', OpenwikiCard);
}
