import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { GaussStep } from '../types';

interface GaussMatrixAnimatorProps {
  steps: GaussStep[];
}

/**
 * Покрокова анімація методу Гаусса: зведення матриці до трикутного вигляду
 * з підсвічуванням головного (опорного) елемента та рядків перестановки.
 */
export const GaussMatrixAnimator: React.FC<GaussMatrixAnimatorProps> = ({ steps }) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [steps]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [playing, steps.length]);

  if (steps.length === 0) return null;
  const current = steps[Math.min(stepIdx, steps.length - 1)];
  const n = current.matrix.length;
  const compact = n > 10;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Анімація прямого ходу методу Гаусса
          </h3>
          <p className="text-xs text-slate-500">{current.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Скинути
          </button>
          <button
            type="button"
            disabled={stepIdx === 0}
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.max(0, s - 1));
            }}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (stepIdx >= steps.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Пауза' : 'Відтворити'}
          </button>
          <button
            type="button"
            disabled={stepIdx >= steps.length - 1}
            onClick={() => {
              setPlaying(false);
              setStepIdx((s) => Math.min(steps.length - 1, s + 1));
            }}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="ml-2 font-mono text-xs text-slate-500">
            Крок {stepIdx} / {steps.length - 1}
          </span>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-200 ring-1 ring-amber-500" />
          Головний елемент (pivot)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-indigo-50 ring-1 ring-indigo-300" />
          Активний рядок
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-50 ring-1 ring-emerald-300" />
          Занулені елементи
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse font-mono text-xs">
          <tbody>
            {current.matrix.map((row, i) => {
              const isPivotRow = i === current.pivotRow;
              return (
                <tr key={i} className={isPivotRow ? 'bg-indigo-50/70' : ''}>
                  {row.map((val, j) => {
                    const isPivot = i === current.pivotRow && j === current.pivotCol;
                    const isZeroed = i > j && Math.abs(val) < 1e-12 && j <= current.pivotCol;
                    return (
                      <td
                        key={j}
                        className={`border border-slate-200 text-right transition-colors ${
                          compact ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1.5'
                        } ${
                          isPivot
                            ? 'bg-amber-200 font-bold text-amber-950 ring-2 ring-inset ring-amber-500'
                            : isZeroed
                            ? 'bg-emerald-50/70 text-emerald-700'
                            : 'text-slate-700'
                        }`}
                      >
                        {Math.abs(val) < 1e-12 ? '0' : val.toFixed(compact ? 2 : 3)}
                      </td>
                    );
                  })}
                  <td
                    className={`border border-l-2 border-slate-300 bg-slate-50 text-right font-semibold text-slate-900 ${
                      compact ? 'px-1.5 py-1 text-[10px]' : 'px-2.5 py-1.5'
                    }`}
                  >
                    {current.rhs[i].toFixed(compact ? 2 : 3)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
