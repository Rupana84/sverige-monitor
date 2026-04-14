import { Panel } from './Panel';
import type { BeredskapsData } from '@/services/beredskapsindex';
import { getLevelColor, getLevelLabel } from '@/services/beredskapsindex';

export class BeredskapsindexPanel extends Panel {
  private data: BeredskapsData | null = null;

  constructor() {
    super({ id: 'beredskapsindex', title: 'Beredskapsindex' });
  }

  public update(data: BeredskapsData): void {
    this.data = data;
    this.render();
  }

  public setLoading(loading: boolean): void {
    if (loading) this.showLoading();
  }

  private render(): void {
    if (!this.data) {
      this.setContent('<div class="panel-empty">Beräknar beredskapsindex...</div>');
      return;
    }

    const { national, nationalLevel, counties } = this.data;
    const color = getLevelColor(nationalLevel);
    const label = getLevelLabel(nationalLevel);

    // National score ring (SVG)
    const radius = 40;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (national / 100) * circumference;

    const ringHtml = `
      <div class="bi-national">
        <svg class="bi-ring" viewBox="0 0 100 100" width="100" height="100">
          <circle cx="50" cy="50" r="${radius}" fill="none" stroke="var(--surface-alt, #222)" stroke-width="8" />
          <circle cx="50" cy="50" r="${radius}" fill="none" stroke="${color}" stroke-width="8"
            stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
            stroke-linecap="round" transform="rotate(-90 50 50)" />
          <text x="50" y="46" text-anchor="middle" fill="${color}" font-size="22" font-weight="700">${national}</text>
          <text x="50" y="62" text-anchor="middle" fill="var(--text-dim, #888)" font-size="9">${label}</text>
        </svg>
        <div class="bi-national-label">Nationellt Beredskapsindex</div>
      </div>
    `;

    // Top counties (show all with score > 0, then first 5 normal ones)
    const elevated = counties.filter(c => c.score > 0);
    const normal = counties.filter(c => c.score === 0).slice(0, 3);
    const shown = [...elevated, ...normal];

    const countiesHtml = shown.map(c => {
      const cColor = getLevelColor(c.level);
      const barWidth = Math.max(c.score, 2);

      return `
        <div class="bi-county">
          <div class="bi-county-header">
            <span class="bi-county-name">${c.lan}</span>
            <span class="bi-county-score" style="color:${cColor}">${c.score}</span>
          </div>
          <div class="bi-county-bar-bg">
            <div class="bi-county-bar" style="width:${barWidth}%; background:${cColor};"></div>
          </div>
          ${c.activeWarnings.length > 0 ? `
            <div class="bi-county-warnings">
              ${c.activeWarnings.slice(0, 2).map(w => `<span class="bi-warning-tag">${w}</span>`).join('')}
            </div>
          ` : ''}
          <div class="bi-county-components">
            <span>V\u00E4der: ${c.components.weather}</span>
            <span>Energi: ${c.components.energy}</span>
            <span>Zon: ${c.elZone}</span>
          </div>
        </div>
      `;
    }).join('');

    this.setContent(`
      <div class="bi-container">
        ${ringHtml}
        <div class="bi-counties-title">Per Län</div>
        ${countiesHtml}
      </div>
      <style>
        .bi-container { display: flex; flex-direction: column; gap: 8px; padding: 4px; }
        .bi-national { display: flex; flex-direction: column; align-items: center; padding: 8px 0; }
        .bi-ring { filter: drop-shadow(0 0 6px rgba(0,0,0,0.3)); }
        .bi-national-label {
          font-size: 0.75rem; color: var(--text-dim, #888);
          margin-top: 4px; text-transform: uppercase; letter-spacing: 0.05em;
        }
        .bi-counties-title {
          font-size: 0.7rem; color: var(--text-dim, #888);
          text-transform: uppercase; letter-spacing: 0.05em;
          border-bottom: 1px solid var(--border, #333); padding-bottom: 4px;
        }
        .bi-county {
          padding: 6px 8px;
          background: var(--surface-alt, rgba(255,255,255,0.03));
          border-radius: 4px;
        }
        .bi-county-header { display: flex; justify-content: space-between; align-items: center; }
        .bi-county-name { font-weight: 600; font-size: 0.85rem; color: var(--text-primary, #eee); }
        .bi-county-score { font-weight: 700; font-size: 0.9rem; font-variant-numeric: tabular-nums; }
        .bi-county-bar-bg {
          height: 3px; background: var(--surface, #222); border-radius: 2px;
          margin: 4px 0;
        }
        .bi-county-bar { height: 100%; border-radius: 2px; transition: width 0.5s ease; }
        .bi-county-warnings { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
        .bi-warning-tag {
          font-size: 0.6rem; padding: 1px 6px; border-radius: 8px;
          background: rgba(255,200,68,0.15); color: #ffcc44;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 220px;
        }
        .bi-county-components {
          display: flex; gap: 10px;
          font-size: 0.62rem; color: var(--text-dim, #777);
          margin-top: 3px;
        }
      </style>
    `);
  }
}
