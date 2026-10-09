// Brain Dump — Multi-Repo Knowledge Graph & Documentation Wiki
// Functional JavaScript Web Component: article browser, markdown viewer, entity graph links

export class OpenwikiCard extends HTMLElement {
  constructor() {
    super();
    this.articles = [
      { id: 'arch-runtime', title: 'Runtime Architecture', tags: ['core', 'vfs'], content: 'Host sandbox provides isolated process execution with memory capsules.' },
      { id: 'plugin-mesh', title: 'Mesh Topology Guide', tags: ['network', 'tailscale'], content: 'Zero-trust peer connectivity across droplet and builder daemons.' },
      { id: 'vault-memory', title: 'Vault Memory Contract', tags: ['memory', 'okf'], content: 'Canonical JSON rules are synchronized across repo trees fail-closed.' }
    ];
    this.selectedId = 'arch-runtime';
  }

  connectedCallback() {
    this.render();
  }

  selectArticle(id) {
    this.selectedId = id;
    this.render();
  }

  render() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const current = this.articles.find(a => a.id === this.selectedId) || this.articles[0];

    root.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
          color: #fef08a;
          background: #1c1917;
          border: 2px solid #facc15;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.4);
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 14px;
          background: #422006;
          border-bottom: 1px solid #713f12;
        }

        .brand-title {
          font-family: 'JetBrains Mono', monospace;
          font-weight: 900;
          font-size: 13px;
          color: #fde047;
          letter-spacing: 0.1em;
        }

        .article-count {
          font-size: 10px;
          color: #ca8a04;
          font-family: 'JetBrains Mono', monospace;
        }

        .body {
          padding: 14px;
          display: flex;
          gap: 12px;
          background: #0c0a09;
        }

        .sidebar {
          width: 120px;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .nav-item {
          padding: 6px 8px;
          border-radius: 4px;
          background: #292524;
          color: #fde047;
          font-size: 11px;
          cursor: pointer;
          border: 1px solid transparent;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .nav-item.active {
          background: #ca8a04;
          color: #ffffff;
          border-color: #facc15;
          font-weight: 700;
        }

        .content-panel {
          flex: 1;
          background: #18181b;
          border: 1px solid #27272a;
          border-radius: 6px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .article-head {
          font-size: 12px;
          font-weight: 800;
          color: #fef08a;
        }

        .article-body {
          font-size: 11px;
          color: #d4d4d8;
          line-height: 1.4;
        }

        .tags-row {
          display: flex;
          gap: 4px;
          margin-top: auto;
        }

        .tag-pill {
          font-size: 9px;
          font-family: 'JetBrains Mono', monospace;
          background: #27272a;
          color: #a1a1aa;
          padding: 2px 6px;
          border-radius: 3px;
        }
      </style>

      <div class="header">
        <div class="brand-title">[BRAIN//DUMP]</div>
        <div class="article-count">${this.articles.length} TOPICS</div>
      </div>

      <div class="body">
        <div class="sidebar">
          ${this.articles.map(a => `
            <div class="nav-item ${a.id === this.selectedId ? 'active' : ''}" data-id="${a.id}">
              ${a.title}
            </div>
          `).join('')}
        </div>

        <div class="content-panel">
          <div class="article-head">${current.title}</div>
          <div class="article-body">${current.content}</div>
          <div class="tags-row">
            ${current.tags.map(t => `<span class="tag-pill">#${t}</span>`).join('')}
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        this.selectArticle(item.getAttribute('data-id'));
      });
    });
  }
}

if (!customElements.get('openwiki-card')) {
  customElements.define('openwiki-card', OpenwikiCard);
}
if (!customElements.get('tr-openwiki-card')) {
  customElements.define('tr-openwiki-card', OpenwikiCard);
}
