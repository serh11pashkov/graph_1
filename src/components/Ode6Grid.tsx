import React from 'react';
import { OdeSolution, StepCount } from '../types';
import { AutoScaledChart } from './AutoScaledChart';

export interface OdeGroup {
  n: StepCount;
  euler: OdeSolution;
  heun: OdeSolution;
  rk4: OdeSolution;
}

interface Ode6GridProps {
  groups: OdeGroup[];
}

/**
 * 6 обов'язкових графіків для ЛР №3:
 * - 3 графіки розв'язків (n = 5, 10, 20): точний розв'язок і 3 методи на одних осях
 * - 3 графіки похибки |y(x_i) - y_i| від x для кожного n
 */
export const Ode6Grid: React.FC<Ode6GridProps> = ({ groups }) => {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-600">
          1. Графіки розв&apos;язків (n = 5, 10, 20 кроків)
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {groups.map((g) => (
            <AutoScaledChart
              key={`sol-${g.n}`}
              title={`Розв'язок ОДУ (n = ${g.n}, h = ${g.euler.h.toFixed(3)})`}
              xLabel="x"
              yLabel="y(x)"
              height={240}
              series={[
                ...(g.euler.points[0].exactY !== null
                  ? [
                      {
                        id: 'exact',
                        label: 'Точний',
                        color: '#0f172a',
                        dashed: true,
                        data: g.euler.points.map((p) => ({ x: p.x, y: p.exactY ?? p.y })),
                      },
                    ]
                  : []),
                {
                  id: 'euler',
                  label: 'Ейлер',
                  color: '#dc2626',
                  showPoints: true,
                  data: g.euler.points.map((p) => ({ x: p.x, y: p.y })),
                },
                {
                  id: 'heun',
                  label: 'Хойн',
                  color: '#2563eb',
                  showPoints: true,
                  data: g.heun.points.map((p) => ({ x: p.x, y: p.y })),
                },
                {
                  id: 'rk4',
                  label: 'РК4',
                  color: '#059669',
                  showPoints: true,
                  data: g.rk4.points.map((p) => ({ x: p.x, y: p.y })),
                },
              ]}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-600">
          2. Графіки абсолютної похибки |y(x_i) − y_i| (n = 5, 10, 20)
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {groups.map((g) => (
            <AutoScaledChart
              key={`err-${g.n}`}
              title={`Похибка методів (n = ${g.n})`}
              subtitle={`Макс. РК4: ${g.rk4.maxError?.toExponential(2) ?? '—'}`}
              xLabel="x"
              yLabel="|y(x_i) - y_i|"
              height={240}
              series={[
                {
                  id: 'euler-err',
                  label: 'Ейлер',
                  color: '#dc2626',
                  showPoints: true,
                  data: g.euler.points.map((p) => ({ x: p.x, y: p.error ?? 0 })),
                },
                {
                  id: 'heun-err',
                  label: 'Хойн',
                  color: '#2563eb',
                  showPoints: true,
                  data: g.heun.points.map((p) => ({ x: p.x, y: p.error ?? 0 })),
                },
                {
                  id: 'rk4-err',
                  label: 'РК4',
                  color: '#059669',
                  showPoints: true,
                  data: g.rk4.points.map((p) => ({ x: p.x, y: p.error ?? 0 })),
                },
              ]}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
