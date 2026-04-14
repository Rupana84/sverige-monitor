import { Panel } from './Panel';
import type { ElectricityPriceData, ElZone } from '@/services/electricity-prices';
import { formatElPrice, getElPriceColor, getPriceLevel, ZONE_NAMES } from '@/services/electricity-prices';

export class ElectricityPricesPanel extends Panel {
  private data: ElectricityPriceData | null = null;
  private lastUpdate: Date | null = null;

  constructor() {
    super({ id: 'electricity-prices', title: 'Elpriser (SE1-SE4)' });
  }

  public update(data: ElectricityPriceData | null): void {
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
    if (!this.data || Object.keys(this.data.zones).length === 0) {
      this.setContent('<div class="panel-empty">Inga elpriser tillgängliga</div>');
      return;
    }

    const zones: ElZone[] = ['SE1', 'SE2', 'SE3', 'SE4'];

    const zonesHtml = zones
      .filter(zone => this.data!.zones[zone])
      .map(zone => {
        const z = this.data!.zones[zone]!;
        const currentPrice = z.current;
        const color = currentPrice !== null ? getElPriceColor(currentPrice) : '#666';
        const level = currentPrice !== null ? getPriceLevel(currentPrice) : 'medium';
        const priceText = currentPrice !== null ? formatElPrice(currentPrice) : 'N/A';

        const levelLabels: Record<string, string> = {
          low: 'Lågt',
          medium: 'Medel',
          high: 'Högt',
          extreme: 'Extremt',
        };

        return `
          <div class="el-zone" style="border-left: 3px solid ${color};">
            <div class="el-zone-header">
              <span class="el-zone-name">${zone}</span>
              <span class="el-zone-price" style="color: ${color};">${priceText}</span>
            </div>
            <div class="el-zone-detail">
              <span class="el-zone-region">${ZONE_NAMES[zone]}</span>
              <span class="el-zone-level" style="color: ${color};">${levelLabels[level] || level}</span>
            </div>
            <div class="el-zone-range">
              <span>Min: ${formatElPrice(z.min)}</span>
              <span>Snitt: ${formatElPrice(z.avg)}</span>
              <span>Max: ${formatElPrice(z.max)}</span>
            </div>
          </div>
        `;
      })
      .join('');

    const updateTime = this.lastUpdate
      ? this.lastUpdate.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
      : '';

    const html = `
      <div class="el-prices-container">
        <div class="el-prices-date">
          ${this.data.date} &middot; Uppdaterad ${updateTime}
        </div>
        ${zonesHtml}
      </div>
      <style>
        .el-prices-container {
          display: flex;
          flex-direction: column;
          gap: 8px;
          padding: 4px;
        }
        .el-prices-date {
          font-size: 0.75rem;
          color: var(--text-dim, #888);
          text-align: center;
          margin-bottom: 4px;
        }
        .el-zone {
          padding: 8px 10px;
          background: var(--surface-alt, rgba(255,255,255,0.03));
          border-radius: 4px;
        }
        .el-zone-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2px;
        }
        .el-zone-name {
          font-weight: 700;
          font-size: 1rem;
          color: var(--text-primary, #eee);
        }
        .el-zone-price {
          font-weight: 700;
          font-size: 1.1rem;
          font-variant-numeric: tabular-nums;
        }
        .el-zone-detail {
          display: flex;
          justify-content: space-between;
          font-size: 0.72rem;
          color: var(--text-dim, #888);
          margin-bottom: 4px;
        }
        .el-zone-level {
          font-weight: 600;
          text-transform: uppercase;
          font-size: 0.65rem;
          letter-spacing: 0.05em;
        }
        .el-zone-range {
          display: flex;
          justify-content: space-between;
          font-size: 0.68rem;
          color: var(--text-dim, #777);
          font-variant-numeric: tabular-nums;
        }
      </style>
    `;

    this.setContent(html);
  }
}
