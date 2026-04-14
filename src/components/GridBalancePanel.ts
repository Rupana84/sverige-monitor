import { Panel } from './Panel';
import type { GridBalanceData } from '@/services/grid-balance';
import {
  getGridStatusColor,
  getCarbonLevel,
  getSourceLabel,
  getSourceColor,
} from '@/services/grid-balance';

export class GridBalancePanel extends Panel {
  private data: GridBalanceData | null = null;
  private lastUpdate: Date | null = null;

  constructor() {
    super({ id: 'grid-balance', title: 'Elnät Balans' });
  }

  public update(data: GridBalanceData | null): void {
    this.data = data;
    this.lastUpdate = new Date();
    this.render();
  }

  public setLoading(loading: boolean): void {
    if (loading) {
      this.showLoading();
    }
  }

  private render(): void {
    if (!this.data) {
      this.setContent('<div class="panel-empty">Ingen elnätsdata tillgänglig</div>');
      return;
    }

    const { production, consumption, carbonIntensity, fossilFuelPercentage, renewablePercentage, powerBreakdown } = this.data;

    // Production vs consumption bar
    const prodMW = production != null ? Math.round(production) : null;
    const consMW = consumption != null ? Math.round(consumption) : null;
    const balance = prodMW != null && consMW != null ? prodMW - consMW : null;
    const balanceSign = balance != null && balance >= 0 ? '+' : '';
    const balanceColor = balance != null ? (balance >= 0 ? '#44ff88' : '#ff4444') : '#666';

    // Production / consumption bar ratio
    let prodBarPct = 50;
    if (prodMW != null && consMW != null && (prodMW + consMW) > 0) {
      prodBarPct = (prodMW / (prodMW + consMW)) * 100;
    }

    // Carbon intensity
    const ciColor = getGridStatusColor(carbonIntensity);
    const ciLabel = getCarbonLevel(carbonIntensity);
    const ciValue = carbonIntensity != null ? `${Math.round(carbonIntensity)} gCO\u2082/kWh` : 'N/A';

    // Power mix breakdown — sorted by value descending
    const sources = Object.entries(powerBreakdown)
      .filter(([, mw]) => mw != null && mw > 0)
      .sort(([, a], [, b]) => (b as number) - (a as number));

    const totalProd = sources.reduce((sum, [, mw]) => sum + (mw as number), 0);

    const sourcesHtml = sources
      .map(([source, mw]) => {
        const pct = totalProd > 0 ? ((mw as number) / totalProd) * 100 : 0;
        const color = getSourceColor(source);
        return `
          <div class="gb-source">
            <div class="gb-source-header">
              <span class="gb-source-dot" style="background:${color};"></span>
              <span class="gb-source-name">${getSourceLabel(source)}</span>
              <span class="gb-source-val">${Math.round(mw as number)} MW</span>
              <span class="gb-source-pct" style="color:${color};">${pct.toFixed(1)}%</span>
            </div>
            <div class="gb-source-bar-bg">
              <div class="gb-source-bar" style="width:${pct}%;background:${color};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const updateTime = this.lastUpdate
      ? this.lastUpdate.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
      : '';

    const html = `
      <div class="gb-container">
        <div class="gb-update">Uppdaterad ${updateTime}</div>

        <div class="gb-section">
          <div class="gb-prod-cons">
            <div class="gb-metric">
              <span class="gb-metric-label">Produktion</span>
              <span class="gb-metric-value">${prodMW != null ? prodMW.toLocaleString('sv-SE') : 'N/A'} MW</span>
            </div>
            <div class="gb-metric" style="text-align:right;">
              <span class="gb-metric-label">Konsumtion</span>
              <span class="gb-metric-value">${consMW != null ? consMW.toLocaleString('sv-SE') : 'N/A'} MW</span>
            </div>
          </div>
          <div class="gb-bar-bg">
            <div class="gb-bar-prod" style="width:${prodBarPct}%;"></div>
          </div>
          ${balance != null ? `<div class="gb-balance" style="color:${balanceColor};">Balans: ${balanceSign}${balance.toLocaleString('sv-SE')} MW ${balance >= 0 ? '(export)' : '(import)'}</div>` : ''}
        </div>

        <div class="gb-section">
          <div class="gb-carbon">
            <span class="gb-carbon-label">Koldioxidintensitet</span>
            <span class="gb-carbon-value" style="color:${ciColor};">${ciValue}</span>
            <span class="gb-carbon-level" style="color:${ciColor};">${ciLabel}</span>
          </div>
          <div class="gb-renewables">
            <span>Förnybart: <strong style="color:#44ff88;">${renewablePercentage.toFixed(1)}%</strong></span>
            <span>Fossilt: <strong style="color:${fossilFuelPercentage > 10 ? '#ff8844' : '#888'};">${fossilFuelPercentage.toFixed(1)}%</strong></span>
          </div>
        </div>

        <div class="gb-section">
          <div class="gb-mix-title">Produktionsmix</div>
          ${sourcesHtml}
        </div>
      </div>
      <style>
        .gb-container {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 4px;
        }
        .gb-update {
          font-size: 0.72rem;
          color: var(--text-dim, #888);
          text-align: center;
        }
        .gb-section {
          padding: 8px 10px;
          background: var(--surface-alt, rgba(255,255,255,0.03));
          border-radius: 4px;
        }
        .gb-prod-cons {
          display: flex;
          justify-content: space-between;
          margin-bottom: 6px;
        }
        .gb-metric-label {
          display: block;
          font-size: 0.7rem;
          color: var(--text-dim, #888);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .gb-metric-value {
          font-weight: 700;
          font-size: 1rem;
          color: var(--text-primary, #eee);
          font-variant-numeric: tabular-nums;
        }
        .gb-bar-bg {
          height: 6px;
          background: rgba(255,68,68,0.3);
          border-radius: 3px;
          overflow: hidden;
        }
        .gb-bar-prod {
          height: 100%;
          background: #44ff88;
          border-radius: 3px;
          transition: width 0.5s ease;
        }
        .gb-balance {
          font-size: 0.75rem;
          font-weight: 600;
          text-align: center;
          margin-top: 4px;
        }
        .gb-carbon {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          margin-bottom: 6px;
        }
        .gb-carbon-label {
          font-size: 0.7rem;
          color: var(--text-dim, #888);
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .gb-carbon-value {
          font-weight: 700;
          font-size: 0.95rem;
          font-variant-numeric: tabular-nums;
        }
        .gb-carbon-level {
          font-weight: 600;
          font-size: 0.65rem;
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }
        .gb-renewables {
          display: flex;
          justify-content: space-between;
          font-size: 0.78rem;
          color: var(--text-dim, #aaa);
        }
        .gb-mix-title {
          font-size: 0.72rem;
          color: var(--text-dim, #888);
          text-transform: uppercase;
          letter-spacing: 0.04em;
          margin-bottom: 6px;
        }
        .gb-source {
          margin-bottom: 5px;
        }
        .gb-source-header {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 0.75rem;
          margin-bottom: 2px;
        }
        .gb-source-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .gb-source-name {
          color: var(--text-primary, #ddd);
          flex: 1;
        }
        .gb-source-val {
          color: var(--text-dim, #aaa);
          font-variant-numeric: tabular-nums;
        }
        .gb-source-pct {
          font-weight: 600;
          min-width: 42px;
          text-align: right;
          font-variant-numeric: tabular-nums;
        }
        .gb-source-bar-bg {
          height: 3px;
          background: rgba(255,255,255,0.06);
          border-radius: 2px;
          overflow: hidden;
        }
        .gb-source-bar {
          height: 100%;
          border-radius: 2px;
          transition: width 0.5s ease;
        }
      </style>
    `;

    this.setContent(html);
  }
}
