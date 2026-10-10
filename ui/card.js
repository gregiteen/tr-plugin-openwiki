/**
 * OpenWiki — Multi-Repo Knowledge Graph & Documentation Wiki
 * Bespoke Animated Web Component Card Face with Live Knowledge Graph Constellation.
 *
 * Zero emojis, authentic commercial brand identity, touch-first ergonomics (>=44px).
 */

export class OpenWikiCard extends HTMLElement {
  constructor() {
    super();
    this.status = 'Ready';
    this.executing = false;
  }

  connectedCallback() {
    this.attachShadow({ mode: 'open' });
    this.render();
    this.initConstellationAnimation();
  }

  async execute(action, args = []) {
    const out = this.shadowRoot.querySelector('#card-out');
    const badge = this.shadowRoot.querySelector('#status-badge');
    if (out) out.textContent = `[OPENWIKI] Querying ${action.toUpperCase()}...`;
    if (badge) badge.textContent = 'INDEXING';
    this.executing = true;

    try {
      const res = await this.host?.run(action, args);
      let text = '';
      if (typeof res === 'object') {
        text = res.output || JSON.stringify(res, null, 2);
      } else {
        text = String(res || 'Execution completed without output.');
      }
      if (out) out.textContent = text.trim();
      if (badge) badge.textContent = 'SYNCHRONIZED';
    } catch (err) {
      if (out) out.textContent = `[WIKI ERROR] ${err.message}`;
      if (badge) badge.textContent = 'ERROR';
    } finally {
      this.executing = false;
    }
  }

  initConstellationAnimation() {
    const canvas = this.shadowRoot.querySelector('#wiki-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = [
      { x: 50, y: 30, vx: 0.2, vy: 0.15 },
      { x: 120, y: 18, vx: -0.15, vy: 0.2 },
      { x: 170, y: 48, vx: 0.18, vy: -0.22 },
      { x: 230, y: 22, vx: -0.2, vy: -0.1 },
      { x: 290, y: 40, vx: 0.15, vy: 0.25 },
      { x: 80, y: 50, vx: -0.1, vy: -0.18 }
    ];

    const draw = () => {
      if (!this.isConnected) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      // Update positions
      for (const s of stars) {
        const mult = this.executing ? 2.5 : 1;
        s.x += s.vx * mult;
        s.y += s.vy * mult;
        if (s.x < 15 || s.x > w - 15) s.vx *= -1;
        if (s.y < 12 || s.y > h - 12) s.vy *= -1;
      }

      // Constellation graph links
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)';
      ctx.lineWidth = 1;
      for (let i = 0; i < stars.length; i++) {
        for (let j = i + 1; j < stars.length; j++) {
          const dx = stars[i].x - stars[j].x;
          const dy = stars[i].y - stars[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 85) {
            ctx.beginPath();
            ctx.moveTo(stars[i].x, stars[i].y);
            ctx.lineTo(stars[j].x, stars[j].y);
            ctx.stroke();
          }
        }
      }

      // Constellation nodes
      for (const s of stars) {
        ctx.fillStyle = this.executing ? '#fde047' : '#d97706';
        ctx.shadowColor = '#f59e0b';
        ctx.shadowBlur = this.executing ? 8 : 4;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      requestAnimationFrame(draw);
    };

    requestAnimationFrame(draw);
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          background: #130f06;
          color: #fef3c7;
          border-radius: 8px;
          border: 1px solid rgba(217, 119, 6, 0.35);
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
          padding: 18px;
          box-sizing: border-box;
          overflow: hidden;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 14px;
        }
        .brand-meta {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .title {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #fde68a;
          margin: 0;
        }
        .subtitle {
          font-size: 11px;
          color: #d97706;
          letter-spacing: 0.02em;
          margin: 0;
        }
        .badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #f59e0b;
          background: rgba(217, 119, 6, 0.12);
          border: 1px solid rgba(217, 119, 6, 0.3);
          border-radius: 4px;
          padding: 4px 8px;
        }
        .visual-display {
          position: relative;
          background: #080602;
          border: 1px solid rgba(217, 119, 6, 0.2);
          border-radius: 6px;
          margin-bottom: 14px;
          overflow: hidden;
        }
        canvas {
          display: block;
          width: 100%;
          height: 64px;
        }
        .telemetry-row {
          display: flex;
          justify-content: space-between;
          padding: 6px 10px;
          background: rgba(255, 255, 255, 0.03);
          border-top: 1px solid rgba(217, 119, 6, 0.15);
          font-family: monospace;
          font-size: 11px;
          color: #fcd34d;
        }
        .actions-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 8px;
          margin-bottom: 12px;
        }
        .touch-btn {
          min-height: 44px;
          min-width: 44px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(217, 119, 6, 0.08);
          border: 1px solid rgba(217, 119, 6, 0.25);
          color: #fde68a;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          border-radius: 6px;
          cursor: pointer;
          transition: background 0.15s ease, border-color 0.15s ease;
          padding: 6px 8px;
          text-align: center;
        }
        .touch-btn:hover {
          background: rgba(217, 119, 6, 0.18);
          border-color: rgba(217, 119, 6, 0.5);
        }
        .touch-btn:active {
          transform: translateY(1px);
        }
        .output-box {
          background: #030201;
          border: 1px solid rgba(217, 119, 6, 0.2);
          border-radius: 6px;
          padding: 8px 10px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 11px;
          line-height: 1.45;
          color: #f59e0b;
          min-height: 48px;
          max-height: 85px;
          overflow-y: auto;
          white-space: pre-wrap;
          word-break: break-word;
        }
      </style>

      <div class="header">
        <div class="brand-meta">
          <h2 class="title">OpenWiki</h2>
          <p class="subtitle">Multi-Repo Knowledge Graph & Documentation Wiki</p>
        </div>
        <div id="status-badge" class="badge">READY</div>
      </div>

      <div class="visual-display">
        <canvas id="wiki-canvas" width="340" height="64"></canvas>
        <div class="telemetry-row">
          <span>Graph: Multi-Repo</span>
          <span>Index: Real-Time</span>
        </div>
      </div>

      <div class="actions-grid">
        <button id="btn-status" class="touch-btn" type="button">Status</button>
        <button id="btn-hubs" class="touch-btn" type="button">Indexed Hubs</button>
        <button id="btn-ingest" class="touch-btn" type="button">Ingest</button>
      </div>

      <div id="card-out" class="output-box">Knowledge graph index operational. Ready for cross-repo documentation queries.</div>
    `;

    this.shadowRoot.querySelector('#btn-status')?.addEventListener('click', () => {
      this.execute('status');
    });
    this.shadowRoot.querySelector('#btn-hubs')?.addEventListener('click', () => {
      this.execute('hubs');
    });
    this.shadowRoot.querySelector('#btn-ingest')?.addEventListener('click', () => {
      this.execute('ingest');
    });
  }
}

if (!customElements.get('tr-openwiki-card')) {
  customElements.define('tr-openwiki-card', OpenWikiCard);
}
if (!customElements.get('openwiki-card')) {
  customElements.define('openwiki-card', OpenWikiCard);
}
