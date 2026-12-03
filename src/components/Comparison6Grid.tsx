import React from 'react';
import { ComparisonRow } from '../types';
import { AutoScaledChart } from './AutoScaledChart';

interface Comparison6GridProps {
  rows: ComparisonRow[];
  exactMap: Record<number, number[]>;
}

/**
 * Матриця з 6 графіків:
 * - 3 графіки збіжності (n = 5, 10, 20): норма нев'язки в логарифмічному масштабі
 * - 3 графіки розв'язку (n = 5, 10, 20): компоненти x_i (точний + Гаусс + Якобі + Зейдель)
 */
export const Comparison6Grid: React.FC<Comparison6GridProps> = ({ rows, exactMap }) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-600">
          1. Графіки збіжності ітераційних методів (n = 5, 10, 20)
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {rows.map((row) => (
            <AutoScaledChart
              key={`conv-${row.n}`}
              title={`Збіжність (n = ${row.n}, d = ${row.d})`}
              subtitle={`Якобі: ${row.jacobi.iterations} ітер. | Зейдель: ${row.seidel.iterations} ітер.`}
              xLabel="Ітерація k"
              yLabel="log10(||Ax - b||)"
              yLogScale
              height={240}
              series={[
                {
                  id: 'jacobi',
                  label: 'Якобі',
                  color: '#2563eb',
                  data: row.jacobi.history.map((h) => ({ x: h.iteration, y: h.residualNorm })),
                },
                {
                  id: 'seidel',
                  label: 'Зейдель',
                  color: '#059669',
                  data: row.seidel.history.map((h) => ({ x: h.iteration, y: h.residualNorm })),
                },
              ]}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-600">
          2. Графіки компонент розв&apos;язку x_i (n = 5, 10, 20)
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {rows.map((row) => {
            const exact = exactMap[row.n] ?? [];
            return (
              <AutoScaledChart
                key={`sol-${row.n}`}
                title={`Розв'язок x_i (n = ${row.n}, d = ${row.d})`}
                subtitle={`Похибка Гаусса: ${row.gauss.errorNorm?.toExponential(2) ?? '—'}`}
                xLabel="Індекс i"
                yLabel="x_i"
                height={240}
                series={[
                  {
                    id: 'exact',
                    label: 'Точний x*',
                    color: '#0f172a',
                    dashed: true,
                    showPoints: true,
                    data: exact.map((v, idx) => ({ x: idx + 1, y: v })),
                  },
                  {
                    id: 'gauss',
                    label: 'Гаусс',
                    color: '#dc2626',
                    showPoints: true,
                    data: row.gauss.x.map((v, idx) => ({ x: idx + 1, y: v })),
                  },
                  {
                    id: 'jacobi',
                    label: 'Якобі',
                    color: '#2563eb',
                    data: row.jacobi.x.map((v, idx) => ({ x: idx + 1, y: v })),
                  },
                  {
                    id: 'seidel',
                    label: 'Зейдель',
                    color: '#059669',
                    data: row.seidel.x.map((v, idx) => ({ x: idx + 1, y: v })),
                  },
                ]}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
