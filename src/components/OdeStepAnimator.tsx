import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { OdeSolution } from '../types';
import { AutoScaledChart } from './AutoScaledChart';

interface OdeStepAnimatorProps {
  euler: OdeSolution;
  heun: OdeSolution;
  rk4: OdeSolution;
}

/**
 * Покрокова анімація побудови розв'язку ОДУ з відображенням
 * проміжних точок k1, k2, k3, k4 методу Рунге–Кутта 4-го порядку.
 */
export const OdeStepAnimator: React.FC<OdeStepAnimatorProps> = ({ euler, heun, rk4 }) => {
  const maxStep = rk4.n;
  const [step, setStep] = useState(maxStep);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStep(maxStep);
    setPlaying(false);
  }, [maxStep, rk4]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStep((prev) => {
        if (prev >= maxStep) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 550);
    return () => window.clearInterval(timer);
  }, [playing, maxStep]);

  const currentRk4 = rk4.points[Math.min(step, rk4.points.length - 1)];
  const prevRk4 = step > 0 ? rk4.points[step - 1] : null;
  const h = rk4.h;

  // Проміжні точки РК4 на кроці (x_{i-1} -> x_i)
  const rk4IntermediatePts =
    prevRk4 && currentRk4.k1 !== undefined
      ? [
          { x: prevRk4.x, y: prevRk4.y },
          { x: prevRk4.x + h / 2, y: prevRk4.y + (h / 2) * (currentRk4.k1 ?? 0) },
          { x: prevRk4.x + h / 2, y: prevRk4.y + (h / 2) * (currentRk4.k2 ?? 0) },
          { x: prevRk4.x + h, y: prevRk4.y + h * (currentRk4.k3 ?? 0) },
        ]
      : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Покрокова анімація розв&apos;язку та проміжних точок РК4 (k₁…k₄)
          </h3>
          <p className="text-xs text-slate-500">
            Крок {step} / {maxStep} | h = {h.toFixed(4)} | x = {currentRk4.x.toFixed(4)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStep(0);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Скинути
          </button>
          <button
            type="button"
            disabled={step === 0}
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.max(0, s - 1));
            }}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (step >= maxStep) setStep(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Пауза' : 'Анімувати'}
          </button>
          <button
            type="button"
            disabled={step >= maxStep}
            onClick={() => {
              setPlaying(false);
              setStep((s) => Math.min(maxStep, s + 1));
            }}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <AutoScaledChart
        title="Побудова інтегральних кривих крок за кроком"
        xLabel="x"
        yLabel="y(x)"
        height={320}
        series={[
          ...(euler.points[0].exactY !== null
            ? [
                {
                  id: 'exact',
                  label: 'Точний y(x)',
                  color: '#0f172a',
                  dashed: true,
                  data: rk4.points.map((p) => ({ x: p.x, y: p.exactY ?? p.y })),
                },
              ]
            : []),
          {
            id: 'euler',
            label: 'Ейлер',
            color: '#dc2626',
            showPoints: true,
            data: euler.points.slice(0, step + 1).map((p) => ({ x: p.x, y: p.y })),
          },
          {
            id: 'heun',
            label: 'Хойн',
            color: '#2563eb',
            showPoints: true,
            data: heun.points.slice(0, step + 1).map((p) => ({ x: p.x, y: p.y })),
          },
          {
            id: 'rk4',
            label: 'РК4',
            color: '#059669',
            showPoints: true,
            data: rk4.points.slice(0, step + 1).map((p) => ({ x: p.x, y: p.y })),
          },
          ...(rk4IntermediatePts.length > 0
            ? [
                {
                  id: 'rk4-k',
                  label: 'Проміжні точки k₁…k₄ (РК4)',
                  color: '#d97706',
                  pointsOnly: true,
                  pointRadius: 4.5,
                  data: rk4IntermediatePts,
                },
              ]
            : []),
        ]}
      />

      {currentRk4.k1 !== undefined && (
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 font-mono text-xs text-amber-950 sm:grid-cols-4">
          <div>
            <span className="font-sans font-semibold text-amber-800">k₁ (поч. нахил):</span>
            <div className="mt-1 text-sm">{currentRk4.k1?.toFixed(6)}</div>
          </div>
          <div>
            <span className="font-sans font-semibold text-amber-800">k₂ (середина 1):</span>
            <div className="mt-1 text-sm">{currentRk4.k2?.toFixed(6)}</div>
          </div>
          <div>
            <span className="font-sans font-semibold text-amber-800">k₃ (середина 2):</span>
            <div className="mt-1 text-sm">{currentRk4.k3?.toFixed(6)}</div>
          </div>
          <div>
            <span className="font-sans font-semibold text-amber-800">k₄ (кінець кроку):</span>
            <div className="mt-1 text-sm">{currentRk4.k4?.toFixed(6)}</div>
          </div>
        </div>
      )}
    </div>
  );
};
