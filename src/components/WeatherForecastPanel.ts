import { Panel } from './Panel';
import type { AllCityForecasts } from '@/services/smhi-forecast';
import { getCityDisplayName, getWeatherEmoji } from '@/services/smhi-forecast';

const KEY_CITIES = ['stockholm', 'goteborg', 'malmo', 'lulea', 'kiruna', 'umea', 'sundsvall', 'visby'];

export class WeatherForecastPanel extends Panel {
  private data: AllCityForecasts | null = null;

  constructor() {
    super({ id: 'weather-forecast', title: 'SMHI Väderprognos' });
  }

  public update(data: AllCityForecasts | null): void {
    this.data = data;
    this.render();
  }

  public setLoading(loading: boolean): void {
    if (loading) this.showLoading();
  }

  private render(): void {
    if (!this.data || Object.keys(this.data.cities).length === 0) {
      this.setContent('<div class="panel-empty">Ingen väderdata tillgänglig</div>');
      return;
    }

    const citiesHtml = KEY_CITIES
      .filter(city => this.data!.cities[city])
      .map(city => {
        const forecast = this.data!.cities[city];
        if (!forecast) return '';
        const now = forecast.hours[0];
        if (!now) return '';

        const tempColor = now.temp < 0 ? '#66ccff' : now.temp < 10 ? '#88ddaa' : now.temp < 20 ? '#ffcc44' : '#ff6644';

        // Next 6h mini forecast
        const next6h = forecast.hours.slice(1, 7).map(h => {
          const hour = new Date(h.time).getHours().toString().padStart(2, '0');
          return `<span class="fc-mini">${hour} ${getWeatherEmoji(h.symbol)} ${h.temp.toFixed(0)}\u00B0</span>`;
        }).join('');

        return `
          <div class="fc-city">
            <div class="fc-city-header">
              <span class="fc-city-name">${getCityDisplayName(city)}</span>
              <span class="fc-city-now">
                ${getWeatherEmoji(now.symbol)}
                <span class="fc-temp" style="color:${tempColor}">${now.temp.toFixed(1)}\u00B0C</span>
              </span>
            </div>
            <div class="fc-city-detail">
              <span>${now.symbolText}</span>
              <span>Vind: ${now.wind.toFixed(1)} m/s</span>
              <span>Fukt: ${now.humidity}%</span>
            </div>
            <div class="fc-city-next">${next6h}</div>
          </div>
        `;
      })
      .join('');

    this.setContent(`
      <div class="fc-container">
        ${citiesHtml}
      </div>
      <style>
        .fc-container { display: flex; flex-direction: column; gap: 6px; padding: 4px; }
        .fc-city {
          padding: 8px 10px;
          background: var(--surface-alt, rgba(255,255,255,0.03));
          border-radius: 4px;
        }
        .fc-city-header {
          display: flex; justify-content: space-between; align-items: center;
          margin-bottom: 3px;
        }
        .fc-city-name { font-weight: 700; font-size: 0.9rem; color: var(--text-primary, #eee); }
        .fc-city-now { font-size: 1rem; }
        .fc-temp { font-weight: 700; font-variant-numeric: tabular-nums; margin-left: 4px; }
        .fc-city-detail {
          display: flex; gap: 12px;
          font-size: 0.7rem; color: var(--text-dim, #888);
          margin-bottom: 4px;
        }
        .fc-city-next {
          display: flex; gap: 6px; flex-wrap: wrap;
          font-size: 0.65rem; color: var(--text-dim, #999);
          font-variant-numeric: tabular-nums;
        }
        .fc-mini {
          background: var(--surface, rgba(255,255,255,0.02));
          padding: 1px 4px; border-radius: 3px;
          white-space: nowrap;
        }
      </style>
    `);
  }
}
