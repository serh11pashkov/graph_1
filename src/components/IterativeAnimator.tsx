import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { IterativeResult } from '../types';
import { AutoScaledChart } from './AutoScaledChart';

interface IterativeAnimatorProps {
  jacobi: IterativeResult;
  seidel: IterativeResult;
  exactX: number[] | null;
}

/**
 * Покрокова анімація ітераційних методів Якобі та Зейделя:
 * синхронно оновлює графік збіжності нев'язки та вектор наближень x^(k).
 */
export const IterativeAnimator: React.FC<IterativeAnimatorProps> = ({
  jacobi,
  seidel,
  exactX,
}) => {
  const maxSteps = Math.max(jacobi.history.length, seidel.history.length) - 1;
  const [frame, setFrame] = useState(maxSteps);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setFrame(maxSteps);
    setPlaying(false);
  }, [maxSteps, jacobi, seidel]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setFrame((prev) => {
        if (prev >= maxSteps) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 180);
    return () => window.clearInterval(timer);
  }, [playing, maxSteps]);

  const jSlice = jacobi.history.slice(0, Math.min(frame + 1, jacobi.history.length));
  const sSlice = seidel.history.slice(0, Math.min(frame + 1, seidel.history.length));

  const jCurrent = jSlice[jSlice.length - 1];
  const sCurrent = sSlice[sSlice.length - 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Анімація ітераційної збіжності (Якобі vs Зейдель)
          </h3>
          <p className="text-xs text-slate-500">
            Ітерація k = {frame} з {maxSteps} | Нев&apos;язка Якобі:{' '}
            {jCurrent?.residualNorm.toExponential(3)} | Нев&apos;язка Зейделя:{' '}
            {sCurrent?.residualNorm.toExponential(3)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={Math.max(1, maxSteps)}
            value={frame}
            onChange={(e) => {
              setPlaying(false);
              setFrame(Number(e.target.value));
            }}
            className="w-40 accent-indigo-600"
          />
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setFrame(0);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            На початок
          </button>
          <button
            type="button"
            onClick={() => {
              if (frame >= maxSteps) setFrame(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? 'Пауза' : 'Анімувати'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AutoScaledChart
          title="Збіжність норми нев'язки ||Ax - b|| (log10)"
          xLabel="Ітерація k"
          yLabel="||Ax - b||"
          yLogScale
          series={[
            {
              id: 'jacobi',
              label: 'Якобі',
              color: '#2563eb',
              data: jSlice.map((s) => ({ x: s.iteration, y: s.residualNorm })),
              showPoints: jSlice.length <= 35,
            },
            {
              id: 'seidel',
              label: 'Зейдель',
              color: '#059669',
              data: sSlice.map((s) => ({ x: s.iteration, y: s.residualNorm })),
              showPoints: sSlice.length <= 35,
            },
          ]}
        />

        <AutoScaledChart
          title="Наближення компонент розв'язку x_i на поточній ітерації"
          xLabel="Індекс компоненти i"
          yLabel="x_i"
          series={[
            ...(exactX
              ? [
                  {
                    id: 'exact',
                    label: 'Точний x*',
                    color: '#0f172a',
                    dashed: true,
                    showPoints: true,
                    data: exactX.map((val, idx) => ({ x: idx + 1, y: val })),
                  },
                ]
              : []),
            {
              id: 'jacobi-x',
              label: 'Якобі x^(k)',
              color: '#2563eb',
              showPoints: true,
              data: (jCurrent?.x ?? []).map((val, idx) => ({ x: idx + 1, y: val })),
            },
            {
              id: 'seidel-x',
              label: 'Зейдель x^(k)',
              color: '#059669',
              showPoints: true,
              data: (sCurrent?.x ?? []).map((val, idx) => ({ x: idx + 1, y: val })),
            },
          ]}
        />
      </div>
    </div>
  );
};
