import { Panel } from './Panel';
import type { TransportAlert } from '@/services/trafikverket';
import { getTransportIcon, getTransportSeverityColor } from '@/services/trafikverket';
import { formatTime } from '@/utils';

export class TransportPanel extends Panel {
  private alerts: TransportAlert[] = [];

  constructor() {
    super({ id: 'transport', title: 'Trafik & Transport', showCount: true });
  }

  public update(alerts: TransportAlert[]): void {
    this.alerts = alerts;
    this.setCount(alerts.length);
    this.render();
  }

  public setLoading(loading: boolean): void {
    if (loading) this.showLoading();
  }

  private render(): void {
    if (this.alerts.length === 0) {
      this.setContent('<div class="panel-empty">Inga trafikstörningar rapporterade</div>');
      return;
    }

    // Group by type
    const groups = new Map<TransportAlert['type'], TransportAlert[]>();
    for (const alert of this.alerts) {
      const existing = groups.get(alert.type);
      if (existing) {
        existing.push(alert);
      } else {
        groups.set(alert.type, [alert]);
      }
    }

    const typeLabels: Record<TransportAlert['type'], string> = {
      train: 'Tåg & Järnväg',
      road: 'Vägtrafik',
      flight: 'Flygtrafik',
      ferry: 'Färjetrafik',
    };

    // Render order
    const typeOrder: TransportAlert['type'][] = ['train', 'road', 'flight', 'ferry'];

    const groupsHtml = typeOrder
      .filter(type => groups.has(type))
      .map(type => {
        const items = groups.get(type)!;
        const icon = getTransportIcon(type);
        const label = typeLabels[type];

        const itemsHtml = items.map(alert => {
          const color = getTransportSeverityColor(alert.severity);
          const sevLabel = alert.severity === 'high' ? 'Allvarlig'
            : alert.severity === 'medium' ? 'Störning'
            : 'Info';

          return `
            <div class="tp-alert">
              <div class="tp-alert-header">
                <span class="tp-severity" style="color:${color}">${sevLabel}</span>
                <span class="tp-region">${alert.region}</span>
                <span class="tp-time">${formatTime(alert.timestamp)}</span>
              </div>
              <div class="tp-alert-title">${alert.title}</div>
              ${alert.description ? `<div class="tp-alert-desc">${alert.description}</div>` : ''}
            </div>
          `;
        }).join('');

        return `
          <div class="tp-group">
            <div class="tp-group-header">${icon} ${label} <span class="tp-group-count">(${items.length})</span></div>
            ${itemsHtml}
          </div>
        `;
      })
      .join('');

    this.setContent(`
      <div class="tp-container">
        ${groupsHtml}
      </div>
      <style>
        .tp-container { display: flex; flex-direction: column; gap: 8px; padding: 4px; }
        .tp-group {
          background: var(--surface-alt, rgba(255,255,255,0.03));
          border-radius: 4px;
          padding: 8px 10px;
        }
        .tp-group-header {
          font-weight: 700;
          font-size: 0.85rem;
          color: var(--text-primary, #eee);
          margin-bottom: 6px;
          padding-bottom: 4px;
          border-bottom: 1px solid var(--border, rgba(255,255,255,0.08));
        }
        .tp-group-count {
          font-weight: 400;
          font-size: 0.75rem;
          color: var(--text-dim, #888);
        }
        .tp-alert {
          padding: 6px 0;
          border-bottom: 1px solid var(--border, rgba(255,255,255,0.04));
        }
        .tp-alert:last-child { border-bottom: none; }
        .tp-alert-header {
          display: flex;
          gap: 8px;
          align-items: center;
          font-size: 0.7rem;
          margin-bottom: 2px;
        }
        .tp-severity { font-weight: 700; text-transform: uppercase; font-size: 0.65rem; }
        .tp-region { color: var(--text-dim, #999); }
        .tp-time { color: var(--text-dim, #777); margin-left: auto; font-variant-numeric: tabular-nums; }
        .tp-alert-title {
          font-size: 0.8rem;
          color: var(--text-primary, #ddd);
          line-height: 1.3;
        }
        .tp-alert-desc {
          font-size: 0.7rem;
          color: var(--text-dim, #999);
          margin-top: 2px;
          line-height: 1.3;
        }
      </style>
    `);
  }
}
