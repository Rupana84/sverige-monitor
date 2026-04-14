import { Panel } from './Panel';
import { escapeHtml } from '../utils/sanitize';
import type { SwedishAlert } from '@/services/swedish-alerts';
import { getAlertIcon, getAlertLevelColor } from '@/services/swedish-alerts';

const LEVEL_ORDER: Record<string, number> = { critical: 0, warning: 1, info: 2 };

function levelBorderColor(level: SwedishAlert['level']): string {
  switch (level) {
    case 'critical': return '#ef4444';
    case 'warning': return '#f97316';
    case 'info': return '#3b82f6';
    default: return '#555';
  }
}

function formatTimestamp(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  if (diff < 3_600_000) return `${Math.max(1, Math.round(diff / 60_000))} min sedan`;
  if (diff < 86_400_000) return `${Math.round(diff / 3_600_000)} tim sedan`;
  return date.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export class SwedishAlertsPanel extends Panel {
  private alerts: SwedishAlert[] = [];

  constructor() {
    super({ id: 'swedish-alerts', title: 'Krisvarningar' });
  }

  public update(alerts: SwedishAlert[]): void {
    this.alerts = alerts;
    this.setCount(alerts.length);
    this.render();
  }

  public setLoading(loading: boolean): void {
    if (loading) this.showLoading();
  }

  private render(): void {
    if (this.alerts.length === 0) {
      this.setContent('<div class="panel-empty">Inga aktiva krisvarningar</div>');
      return;
    }

    const sorted = [...this.alerts].sort((a, b) => {
      const levelDiff = (LEVEL_ORDER[a.level] ?? 2) - (LEVEL_ORDER[b.level] ?? 2);
      if (levelDiff !== 0) return levelDiff;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });

    const itemsHtml = sorted.map(alert => {
      const borderColor = levelBorderColor(alert.level);
      const icon = getAlertIcon(alert.category);
      const levelColor = getAlertLevelColor(alert.level);
      const title = escapeHtml(alert.title);
      const desc = escapeHtml(alert.description.slice(0, 200));
      const region = alert.region ? `<span class="sa-region">${escapeHtml(alert.region)}</span>` : '';
      const time = formatTimestamp(alert.timestamp);

      return `
        <a class="sa-item" href="${escapeHtml(alert.url)}" target="_blank" rel="noopener"
           style="border-left: 3px solid ${borderColor};">
          <div class="sa-item-header">
            <span class="sa-icon">${icon}</span>
            <span class="sa-title">${title}</span>
            <span class="sa-source" style="color:${levelColor}">${escapeHtml(alert.source)}</span>
          </div>
          <div class="sa-desc">${desc}</div>
          <div class="sa-meta">
            <span class="sa-level sa-level-${alert.level}">${alert.level.toUpperCase()}</span>
            ${region}
            <span class="sa-time">${time}</span>
          </div>
        </a>
      `;
    }).join('');

    this.setContent(`
      <div class="sa-list">${itemsHtml}</div>
      <style>
        .sa-list { display: flex; flex-direction: column; gap: 6px; padding: 4px; }
        .sa-item {
          display: block;
          padding: 8px 10px;
          background: var(--surface-alt, rgba(255,255,255,0.03));
          border-radius: 4px;
          text-decoration: none;
          color: inherit;
          transition: background 0.15s;
        }
        .sa-item:hover { background: var(--surface-hover, rgba(255,255,255,0.07)); }
        .sa-item-header { display: flex; align-items: center; gap: 6px; }
        .sa-icon { font-size: 0.9rem; flex-shrink: 0; }
        .sa-title {
          font-weight: 600; font-size: 0.82rem;
          color: var(--text-primary, #eee);
          flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        .sa-source {
          font-size: 0.62rem; font-weight: 700;
          padding: 1px 6px; border-radius: 8px;
          background: rgba(255,255,255,0.06);
          white-space: nowrap; flex-shrink: 0;
        }
        .sa-desc {
          font-size: 0.72rem; color: var(--text-dim, #888);
          margin-top: 4px; line-height: 1.35;
          display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
        }
        .sa-meta {
          display: flex; align-items: center; gap: 8px;
          margin-top: 5px; font-size: 0.62rem; color: var(--text-dim, #777);
        }
        .sa-level {
          padding: 1px 5px; border-radius: 3px; font-weight: 700;
          letter-spacing: 0.04em;
        }
        .sa-level-critical { background: rgba(239,68,68,0.2); color: #ef4444; }
        .sa-level-warning  { background: rgba(249,115,22,0.2); color: #f97316; }
        .sa-level-info     { background: rgba(59,130,246,0.2); color: #3b82f6; }
        .sa-region {
          padding: 1px 5px; border-radius: 3px;
          background: rgba(255,255,255,0.06); color: var(--text-dim, #aaa);
        }
        .sa-time { margin-left: auto; }
      </style>
    `);
  }
}
