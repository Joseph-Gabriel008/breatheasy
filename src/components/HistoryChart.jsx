import { useMemo } from 'react';
import { Icon } from './Icon.jsx';

/**
 * Render a seven-day AQI trend and accessible data table.
 * @param {{history:Array<object>,t:Function}} props
 * @returns {JSX.Element}
 */
export function HistoryChart({ history, t }) {
  const chart = useMemo(() => {
    const values = history.map((item) => Number(item.usAqi)).filter(Number.isFinite);
    const max = Math.max(100, ...values) * 1.1;
    const width = 720;
    const height = 220;
    const padding = 32;
    const points = history.map((item, index) => ({
      ...item,
      x: padding + (index / Math.max(1, history.length - 1)) * (width - padding * 2),
      y: height - padding - (Number(item.usAqi || 0) / max) * (height - padding * 2),
    }));
    return {
      points,
      max,
      width,
      height,
      padding,
      line: points.map((point) => `${point.x},${point.y}`).join(' '),
    };
  }, [history]);

  if (!history.length) return <div className="empty-state">{t('history.empty')}</div>;

  return (
    <article className="panel history-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{t('history.eyebrow')}</span>
          <h3>{t('history.title')}</h3>
        </div>
        <span className="soft-badge">
          <Icon name="chart" size={15} /> 7 {t('history.days')}
        </span>
      </div>
      <svg
        aria-label={t('history.chartLabel')}
        className="line-chart"
        role="img"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
      >
        {[0, 0.5, 1].map((ratio) => (
          <line
            key={ratio}
            className="chart-grid-line"
            x1={chart.padding}
            x2={chart.width - chart.padding}
            y1={chart.height - chart.padding - ratio * (chart.height - chart.padding * 2)}
            y2={chart.height - chart.padding - ratio * (chart.height - chart.padding * 2)}
          />
        ))}
        <polyline className="chart-line history-line" fill="none" points={chart.line} />
        {chart.points.map((point) => (
          <g key={point.date}>
            <circle className="chart-point" cx={point.x} cy={point.y} r="4">
              <title>{`${point.date}: AQI ${Math.round(point.usAqi)}`}</title>
            </circle>
            <text className="chart-label" x={point.x} y={chart.height - 7} textAnchor="middle">
              {new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(
                new Date(point.date),
              )}
            </text>
          </g>
        ))}
      </svg>
      <details className="chart-data">
        <summary>{t('chart.viewData')}</summary>
        <div className="table-scroll">
          <table>
            <caption>{t('history.tableCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('chart.date')}</th>
                <th scope="col">US AQI</th>
                <th scope="col">PM2.5 (µg/m³)</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.date}>
                  <th scope="row">{item.date}</th>
                  <td>{item.usAqi === null ? '—' : Math.round(item.usAqi)}</td>
                  <td>{item.pm25 === null ? '—' : item.pm25.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </article>
  );
}
