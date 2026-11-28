import { useMemo } from 'react';
import { findBestDepartureWindows } from '../utils/commuteScore.js';
import { formatWindowRange } from '../utils/timeFormat.js';
import { Icon } from './Icon.jsx';

function formatTime(time) {
  return new Intl.DateTimeFormat(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(time));
}

/**
 * Render a lightweight SVG PM2.5 forecast with a table alternative.
 * @param {{forecast:Array<object>,t:Function}} props
 * @returns {JSX.Element}
 */
export function ForecastChart({ forecast, t }) {
  const chart = useMemo(() => {
    const values = forecast.map((item) => Number(item.pm25)).filter(Number.isFinite);
    const max = Math.max(20, ...values) * 1.15;
    const width = 720;
    const height = 220;
    const padding = 30;
    const points = forecast
      .filter((item) => Number.isFinite(Number(item.pm25)))
      .map((item, index, items) => ({
        x: padding + (index / Math.max(1, items.length - 1)) * (width - padding * 2),
        y: height - padding - (Number(item.pm25) / max) * (height - padding * 2),
        ...item,
      }));
    const line = points.map((point) => `${point.x},${point.y}`).join(' ');
    const area = points.length
      ? `M ${points[0].x} ${height - padding} L ${line.replaceAll(' ', ' L ')} L ${points.at(-1).x} ${height - padding} Z`
      : '';
    return { points, line, area, max, width, height, padding };
  }, [forecast]);

  const windows = useMemo(() => findBestDepartureWindows(forecast, 2), [forecast]);

  if (!forecast.length) {
    return <div className="empty-state">{t('forecast.empty')}</div>;
  }

  return (
    <article className="panel forecast-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{t('forecast.eyebrow')}</span>
          <h2>{t('forecast.title')}</h2>
        </div>
        <span className="soft-badge">
          <Icon name="clock" size={15} /> 24 h
        </span>
      </div>
      <div className="forecast-windows" aria-label={t('forecast.bestWindows')}>
        {windows.map((window) => (
          <span key={`${window.start}-${window.end}`}>
            <Icon name="leaf" size={15} />
            {formatWindowRange(window)} · {window.label}
          </span>
        ))}
      </div>
      <svg
        aria-label={t('forecast.chartLabel')}
        className="line-chart"
        role="img"
        viewBox={`0 0 ${chart.width} ${chart.height}`}
      >
        <defs>
          <linearGradient id="forecast-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#0f766e" stopOpacity=".28" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0" />
          </linearGradient>
        </defs>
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
        <path d={chart.area} fill="url(#forecast-fill)" />
        <polyline className="chart-line" fill="none" points={chart.line} />
        {chart.points.map((point, index) => (
          <g key={point.time}>
            <circle className="chart-point" cx={point.x} cy={point.y} r={index % 6 === 0 ? 4 : 2.5}>
              <title>{`${formatTime(point.time)}: ${point.pm25} µg/m³`}</title>
            </circle>
            {index % 6 === 0 && (
              <text className="chart-label" x={point.x} y={chart.height - 7} textAnchor="middle">
                {formatTime(point.time)}
              </text>
            )}
          </g>
        ))}
        <text className="chart-axis-label" x={chart.padding} y={17}>
          {Math.round(chart.max)} µg/m³
        </text>
      </svg>
      <details className="chart-data">
        <summary>{t('chart.viewData')}</summary>
        <div className="table-scroll">
          <table>
            <caption>{t('forecast.tableCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('chart.time')}</th>
                <th scope="col">PM2.5 (µg/m³)</th>
                <th scope="col">US AQI</th>
              </tr>
            </thead>
            <tbody>
              {forecast.map((item) => (
                <tr key={item.time}>
                  <th scope="row">{formatTime(item.time)}</th>
                  <td>{item.pm25 ?? '—'}</td>
                  <td>{item.usAqi ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </article>
  );
}
