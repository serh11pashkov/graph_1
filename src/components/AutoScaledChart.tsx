import React, { useEffect, useRef } from 'react';

export interface ChartPoint {
  x: number;
  y: number;
}

export interface ChartSeries {
  id: string;
  label: string;
  color: string;
  data: ChartPoint[];
  dashed?: boolean;
  showPoints?: boolean;
  lineWidth?: number;
}

interface AutoScaledChartProps {
  title: string;
  subtitle?: string;
  xLabel: string;
  yLabel: string;
  series: ChartSeries[];
  height?: number;
  yLogScale?: boolean;
}

/**
 * Полотно Canvas 2D з автоматичним масштабуванням осей X та Y.
 * Самостійно обчислює min/max по всіх активних серіях, щоб графік
 * завжди залишався у видимій зоні екрана.
 */
export const AutoScaledChart: React.FC<AutoScaledChartProps> = ({
  title,
  subtitle,
  xLabel,
  yLabel,
  series,
  height = 280,
  yLogScale = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    if (width <= 0) return;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const padLeft = 62;
    const padRight = 18;
    const padTop = 18;
    const padBottom = 38;
    const plotW = Math.max(10, width - padLeft - padRight);
    const plotH = Math.max(10, height - padTop - padBottom);

    // Трансформація даних (з підтримкою log10 по осі Y)
    const transformed = series.map((s) => ({
      ...s,
      pts: s.data
        .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && (!yLogScale || p.y > 0))
        .map((p) => ({
          x: p.x,
          y: yLogScale ? Math.log10(Math.max(p.y, 1e-16)) : p.y,
        })),
    }));

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const s of transformed) {
      for (const p of s.pts) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }

    if (!Number.isFinite(minX)) {
      minX = 0;
      maxX = 1;
      minY = 0;
      maxY = 1;
    }

    if (Math.abs(maxX - minX) < 1e-12) {
      minX -= 1;
      maxX += 1;
    }
    if (Math.abs(maxY - minY) < 1e-12) {
      minY -= 1;
      maxY += 1;
    }

    // Додаємо 6% відступу для комфортного відображення
    const xPad = (maxX - minX) * 0.04;
    const yPad = (maxY - minY) * 0.08;
    minX -= xPad;
    maxX += xPad;
    minY -= yPad;
    maxY += yPad;

    const toPxX = (x: number) => padLeft + ((x - minX) / (maxX - minX)) * plotW;
    const toPxY = (y: number) => padTop + plotH - ((y - minY) / (maxY - minY)) * plotH;

    // Сітка та підписи осей
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748b';

    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const val = minY + (i / yTicks) * (maxY - minY);
      const py = toPxY(val);
      ctx.beginPath();
      ctx.moveTo(padLeft, py);
      ctx.lineTo(padLeft + plotW, py);
      ctx.stroke();

      const label = yLogScale ? `1e${val.toFixed(1)}` : val.toFixed(Math.abs(val) < 0.1 ? 3 : 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, padLeft - 6, py);
    }

    const xTicks = 5;
    for (let i = 0; i <= xTicks; i++) {
      const val = minX + (i / xTicks) * (maxX - minX);
      const px = toPxX(val);
      ctx.beginPath();
      ctx.moveTo(px, padTop);
      ctx.lineTo(px, padTop + plotH);
      ctx.stroke();

      const label = Math.abs(val - Math.round(val)) < 0.05 ? String(Math.round(val)) : val.toFixed(1);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(label, px, padTop + plotH + 6);
    }

    // Рамка графіка
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(padLeft, padTop, plotW, plotH);

    // Малювання серій
    for (const s of transformed) {
      if (s.pts.length === 0) continue;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.lineWidth ?? 2;
      if (s.dashed) ctx.setLineDash([5, 4]);

      ctx.beginPath();
      s.pts.forEach((p, idx) => {
        const px = toPxX(p.x);
        const py = toPxY(p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      if (s.showPoints && s.pts.length <= 60) {
        ctx.fillStyle = s.color;
        for (const p of s.pts) {
          ctx.beginPath();
          ctx.arc(toPxX(p.x), toPxY(p.y), 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Підписи осей
    ctx.fillStyle = '#475569';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(xLabel, padLeft + plotW / 2, height - 2);

    ctx.save();
    ctx.translate(12, padTop + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }, [series, height, xLabel, yLabel, yLogScale]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
              />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <div ref={containerRef} className="w-full">
        <canvas ref={canvasRef} className="block w-full" />
      </div>
    </div>
  );
};
