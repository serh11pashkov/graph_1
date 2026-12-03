import React, { useMemo, useState } from 'react';
import { solveLotkaVolterraRK4 } from '../lib/ode';
import { AutoScaledChart } from './AutoScaledChart';

/**
 * Бонусне завдання (+10 балів):
 * Система ОДУ «хижак–жертва» (Лотки–Вольтерри), розв'язана методом РК4,
 * з побудовою часової динаміки та фазового портрета.
 */
export const LotkaVolterraView: React.FC = () => {
  const [alpha, setAlpha] = useState(1.1);
  const [beta, setBeta] = useState(0.4);
  const [delta, setDelta] = useState(0.1);
  const [gamma, setGamma] = useState(0.4);
  const [x0, setX0] = useState(10);
  const [y0, setY0] = useState(5);

  const trajectory = useMemo(
    () =>
      solveLotkaVolterraRK4({
        alpha,
        beta,
        delta,
        gamma,
        x0,
        y0,
        tEnd: 30,
        steps: 300,
      }),
    [alpha, beta, delta, gamma, x0, y0]
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              Бонус (+10 балів)
            </span>
            <h3 className="mt-1 text-base font-semibold text-slate-900">
              Модель «Хижак–Жертва» (Лотки–Вольтерри) методом РК4
            </h3>
            <p className="font-mono text-xs text-slate-500">
              dx/dt = αx − βxy | dy/dt = δxy − γy
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-6">
          {[
            { label: 'α (приріст жертв)', val: alpha, set: setAlpha, step: 0.1 },
            { label: 'β (поїдання)', val: beta, set: setBeta, step: 0.05 },
            { label: 'δ (приріст хижаків)', val: delta, set: setDelta, step: 0.05 },
            { label: 'γ (смертність)', val: gamma, set: setGamma, step: 0.1 },
            { label: 'x₀ (жертви)', val: x0, set: setX0, step: 1 },
            { label: 'y₀ (хижаки)', val: y0, set: setY0, step: 1 },
          ].map((item) => (
            <label key={item.label} className="block text-xs text-slate-600">
              <span className="block truncate font-medium">{item.label}</span>
              <input
                type="number"
                step={item.step}
                min={0.01}
                value={item.val}
                onChange={(e) => item.set(Math.max(0.01, Number(e.target.value) || 0.1))}
                className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono text-xs text-slate-900"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AutoScaledChart
          title="Динаміка популяцій у часі (РК4)"
          xLabel="Час t"
          yLabel="Чисельність популяції"
          height={300}
          series={[
            {
              id: 'prey',
              label: 'Жертви x(t)',
              color: '#059669',
              data: trajectory.map((p) => ({ x: p.t, y: p.prey })),
            },
            {
              id: 'predator',
              label: 'Хижаки y(t)',
              color: '#dc2626',
              data: trajectory.map((p) => ({ x: p.t, y: p.predator })),
            },
          ]}
        />

        <AutoScaledChart
          title="Фазовий портрет (y від x)"
          subtitle="Замкнена фазова траєкторія навколо стану рівноваги"
          xLabel="Жертви x"
          yLabel="Хижаки y"
          height={300}
          series={[
            {
              id: 'phase',
              label: 'Фазова орбіта',
              color: '#4f46e5',
              data: trajectory.map((p) => ({ x: p.prey, y: p.predator })),
            },
          ]}
        />
      </div>
    </div>
  );
};
