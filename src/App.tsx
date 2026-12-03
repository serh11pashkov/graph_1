import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Download,
  Grid,
  Play,
  Sliders,
} from 'lucide-react';
import {
  EulerStrategy,
  HeunStrategy,
  OdeSolverContext,
  RK4Strategy,
  STABILITY_TEST_ODE,
  VARIANT_20_ODE,
  compileOdeExpression,
  exportSolutionsToCsv,
} from './lib/ode';
import { OdeMethodId, StepCount } from './types';
import { AutoScaledChart } from './components/AutoScaledChart';
import { LotkaVolterraView } from './components/LotkaVolterraView';
import { Ode6Grid, OdeGroup } from './components/Ode6Grid';
import { OdeStepAnimator } from './components/OdeStepAnimator';

type TabId = 'overview' | 'anim' | 'stability' | 'bonus';
type ProblemMode = 'variant20' | 'custom';

export function App() {
  const [tab, setTab] = useState<TabId>('overview');
  const [mode, setMode] = useState<ProblemMode>('variant20');
  const [stepCount, setStepCount] = useState<StepCount>(10);
  const [activeMethod, setActiveMethod] = useState<OdeMethodId | 'all'>('all');

  // Параметри користувацького ОДУ
  const [customExpr, setCustomExpr] = useState('exp(x - y)');
  const [customX0, setCustomX0] = useState(0);
  const [customY0, setCustomY0] = useState(1);
  const [customXEnd, setCustomXEnd] = useState(2);

  const problem = useMemo(() => {
    if (mode === 'variant20') {
      return {
        f: VARIANT_20_ODE.f,
        exact: VARIANT_20_ODE.exact,
        x0: VARIANT_20_ODE.x0,
        y0: VARIANT_20_ODE.y0,
        xEnd: VARIANT_20_ODE.xEnd,
        title: VARIANT_20_ODE.title,
        error: null as string | null,
      };
    }
    try {
      const f = compileOdeExpression(customExpr);
      return {
        f,
        exact: null,
        x0: customX0,
        y0: customY0,
        xEnd: customXEnd,
        title: `Користувацьке ОДУ: y' = ${customExpr}`,
        error: null as string | null,
      };
    } catch (e) {
      return {
        f: VARIANT_20_ODE.f,
        exact: VARIANT_20_ODE.exact,
        x0: VARIANT_20_ODE.x0,
        y0: VARIANT_20_ODE.y0,
        xEnd: VARIANT_20_ODE.xEnd,
        title: VARIANT_20_ODE.title,
        error: e instanceof Error ? e.message : 'Некоректний вираз ОДУ',
      };
    }
  }, [mode, customExpr, customX0, customY0, customXEnd]);

  // Обчислення для n = 5, 10, 20 через патерн Strategy
  const groups: OdeGroup[] = useMemo(() => {
    const counts: StepCount[] = [5, 10, 20];
    const ctx = new OdeSolverContext(new EulerStrategy());

    return counts.map((n) => {
      ctx.setStrategy(new EulerStrategy());
      const euler = ctx.solve(problem.f, problem.x0, problem.y0, problem.xEnd, n, problem.exact);

      ctx.setStrategy(new HeunStrategy());
      const heun = ctx.solve(problem.f, problem.x0, problem.y0, problem.xEnd, n, problem.exact);

      ctx.setStrategy(new RK4Strategy());
      const rk4 = ctx.solve(problem.f, problem.x0, problem.y0, problem.xEnd, n, problem.exact);

      return { n, euler, heun, rk4 };
    });
  }, [problem]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.n === stepCount) ?? groups[1],
    [groups, stepCount]
  );

  // Обов'язковий тест стійкості: y' = -20y, y(0) = 1, [0; 1]
  const stabilityGroups = useMemo(() => {
    const counts: StepCount[] = [5, 10, 20];
    const ctx = new OdeSolverContext(new EulerStrategy());
    return counts.map((n) => ({
      n,
      euler: ctx.solve(
        STABILITY_TEST_ODE.f,
        STABILITY_TEST_ODE.x0,
        STABILITY_TEST_ODE.y0,
        STABILITY_TEST_ODE.xEnd,
        n,
        STABILITY_TEST_ODE.exact
      ),
    }));
  }, []);

  const handleExportCsv = () => {
    const csv = exportSolutionsToCsv(activeGroup.euler, activeGroup.heun, activeGroup.rk4);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ode_variant20_n${activeGroup.n}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const ratio = (a: number | null, b: number | null) =>
    a !== null && b !== null && b > 1e-16 ? (a / b).toFixed(2) : '—';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                ЛР №3 • Варіант 20
              </span>
              <span className="text-xs text-slate-500">Пашков Сергій Андрійович</span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Задача Коші для ОДУ: Ейлер, Хойн та Рунге–Кутта (РК4)
            </h1>
            <p className="text-xs text-slate-500">
              y&apos; = e^(x − y), y(0) = 1, [0; 2], точний розв&apos;язок y(x) = ln(e^x + e − 1)
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'overview', label: '6 графіків та порядок точності', icon: Grid },
                { id: 'anim', label: 'Анімація кроків (k₁…k₄)', icon: Play },
                { id: 'stability', label: "Тест стійкості (y' = −20y)", icon: Activity },
                { id: 'bonus', label: 'Бонус: Хижак–Жертва', icon: Sliders },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  tab === id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Керування розрахунком</h2>

            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Кількість кроків (n)
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {([5, 10, 20] as StepCount[]).map((nVal) => (
                    <button
                      key={nVal}
                      type="button"
                      onClick={() => setStepCount(nVal)}
                      className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                        stepCount === nVal
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      n = {nVal}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Метод (Strategy) на активному графіку
                </label>
                <select
                  value={activeMethod}
                  onChange={(e) => setActiveMethod(e.target.value as OdeMethodId | 'all')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value="all">Усі три методи</option>
                  <option value="euler">Тільки Ейлер (1-й порядок)</option>
                  <option value="heun">Тільки Хойн (2-й порядок)</option>
                  <option value="rk4">Тільки РК4 (4-й порядок)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Експорт результатів у CSV
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Режим задачі Коші</h2>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('variant20')}
                className={`rounded-lg border py-1.5 text-xs font-medium ${
                  mode === 'variant20'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                Варіант 20
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`rounded-lg border py-1.5 text-xs font-medium ${
                  mode === 'custom'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                Власне ОДУ
              </button>
            </div>

            {mode === 'custom' && (
              <div className="mt-3 space-y-2 text-xs">
                <label className="block">
                  <span className="text-slate-600">y&apos; = f(x, y)</span>
                  <input
                    type="text"
                    value={customExpr}
                    onChange={(e) => setCustomExpr(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-slate-600">x₀</span>
                    <input
                      type="number"
                      value={customX0}
                      onChange={(e) => setCustomX0(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600">y₀</span>
                    <input
                      type="number"
                      value={customY0}
                      onChange={(e) => setCustomY0(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-600">x_end</span>
                    <input
                      type="number"
                      value={customXEnd}
                      onChange={(e) => setCustomXEnd(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                </div>
              </div>
            )}

            {problem.error && (
              <p className="mt-2 flex items-center gap-1.5 rounded bg-rose-50 p-2 text-xs text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {problem.error}
              </p>
            )}
          </div>
        </aside>

        <section className="space-y-6 lg:col-span-9">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <AutoScaledChart
                  title={`Активний розв'язок: ${problem.title} (n = ${activeGroup.n})`}
                  xLabel="x"
                  yLabel="y(x)"
                  series={[
                    ...(problem.exact
                      ? [
                          {
                            id: 'exact',
                            label: 'Точний y(x)',
                            color: '#0f172a',
                            dashed: true,
                            data: activeGroup.rk4.points.map((p) => ({
                              x: p.x,
                              y: p.exactY ?? p.y,
                            })),
                          },
                        ]
                      : []),
                    ...(activeMethod === 'all' || activeMethod === 'euler'
                      ? [
                          {
                            id: 'euler',
                            label: 'Ейлер',
                            color: '#dc2626',
                            showPoints: true,
                            data: activeGroup.euler.points.map((p) => ({ x: p.x, y: p.y })),
                          },
                        ]
                      : []),
                    ...(activeMethod === 'all' || activeMethod === 'heun'
                      ? [
                          {
                            id: 'heun',
                            label: 'Хойн',
                            color: '#2563eb',
                            showPoints: true,
                            data: activeGroup.heun.points.map((p) => ({ x: p.x, y: p.y })),
                          },
                        ]
                      : []),
                    ...(activeMethod === 'all' || activeMethod === 'rk4'
                      ? [
                          {
                            id: 'rk4',
                            label: 'РК4',
                            color: '#059669',
                            showPoints: true,
                            data: activeGroup.rk4.points.map((p) => ({ x: p.x, y: p.y })),
                          },
                        ]
                      : []),
                  ]}
                />

                <AutoScaledChart
                  title={`Похибка |y(x_i) − y_i| (n = ${activeGroup.n})`}
                  xLabel="x"
                  yLabel="Похибка"
                  series={[
                    ...(activeMethod === 'all' || activeMethod === 'euler'
                      ? [
                          {
                            id: 'euler-err',
                            label: 'Ейлер',
                            color: '#dc2626',
                            showPoints: true,
                            data: activeGroup.euler.points.map((p) => ({
                              x: p.x,
                              y: p.error ?? 0,
                            })),
                          },
                        ]
                      : []),
                    ...(activeMethod === 'all' || activeMethod === 'heun'
                      ? [
                          {
                            id: 'heun-err',
                            label: 'Хойн',
                            color: '#2563eb',
                            showPoints: true,
                            data: activeGroup.heun.points.map((p) => ({
                              x: p.x,
                              y: p.error ?? 0,
                            })),
                          },
                        ]
                      : []),
                    ...(activeMethod === 'all' || activeMethod === 'rk4'
                      ? [
                          {
                            id: 'rk4-err',
                            label: 'РК4',
                            color: '#059669',
                            showPoints: true,
                            data: activeGroup.rk4.points.map((p) => ({
                              x: p.x,
                              y: p.error ?? 0,
                            })),
                          },
                        ]
                      : []),
                  ]}
                />
              </div>

              {/* Таблиця похибок і порядку точності */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-2 text-sm font-semibold text-slate-900">
                    Аналіз точності для n = 5, 10, 20
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 font-sans text-slate-600">
                          <th className="px-2 py-1.5">n</th>
                          <th className="px-2 py-1.5">Метод</th>
                          <th className="px-2 py-1.5">Макс. похибка</th>
                          <th className="px-2 py-1.5">Кінц. похибка</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {groups.map((g) => (
                          <React.Fragment key={g.n}>
                            <tr>
                              <td className="px-2 py-1.5 font-bold" rowSpan={3}>
                                {g.n}
                              </td>
                              <td className="px-2 py-1.5 font-sans text-rose-700">Ейлер</td>
                              <td className="px-2 py-1.5">{g.euler.maxError?.toExponential(3) ?? '—'}</td>
                              <td className="px-2 py-1.5">{g.euler.endError?.toExponential(3) ?? '—'}</td>
                            </tr>
                            <tr>
                              <td className="px-2 py-1.5 font-sans text-blue-700">Хойн</td>
                              <td className="px-2 py-1.5">{g.heun.maxError?.toExponential(3) ?? '—'}</td>
                              <td className="px-2 py-1.5">{g.heun.endError?.toExponential(3) ?? '—'}</td>
                            </tr>
                            <tr>
                              <td className="px-2 py-1.5 font-sans text-emerald-700">РК4</td>
                              <td className="px-2 py-1.5">{g.rk4.maxError?.toExponential(3) ?? '—'}</td>
                              <td className="px-2 py-1.5">{g.rk4.endError?.toExponential(3) ?? '—'}</td>
                            </tr>
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 className="mb-2 text-sm font-semibold text-slate-900">
                    Експериментальний порядок точності e(h)/e(h/2)
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 font-sans text-slate-600">
                          <th className="px-2 py-1.5">Метод</th>
                          <th className="px-2 py-1.5">5 → 10</th>
                          <th className="px-2 py-1.5">10 → 20</th>
                          <th className="px-2 py-1.5">Теорія</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-2 py-2 font-sans text-rose-700">Ейлер</td>
                          <td className="px-2 py-2">{ratio(groups[0].euler.maxError, groups[1].euler.maxError)}</td>
                          <td className="px-2 py-2">{ratio(groups[1].euler.maxError, groups[2].euler.maxError)}</td>
                          <td className="px-2 py-2 font-semibold">≈ 2</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-sans text-blue-700">Хойн</td>
                          <td className="px-2 py-2">{ratio(groups[0].heun.maxError, groups[1].heun.maxError)}</td>
                          <td className="px-2 py-2">{ratio(groups[1].heun.maxError, groups[2].heun.maxError)}</td>
                          <td className="px-2 py-2 font-semibold">≈ 4</td>
                        </tr>
                        <tr>
                          <td className="px-2 py-2 font-sans text-emerald-700">РК4</td>
                          <td className="px-2 py-2">{ratio(groups[0].rk4.maxError, groups[1].rk4.maxError)}</td>
                          <td className="px-2 py-2">{ratio(groups[1].rk4.maxError, groups[2].rk4.maxError)}</td>
                          <td className="px-2 py-2 font-semibold">≈ 16</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <Ode6Grid groups={groups} />
            </>
          )}

          {tab === 'anim' && (
            <OdeStepAnimator
              euler={activeGroup.euler}
              heun={activeGroup.heun}
              rk4={activeGroup.rk4}
            />
          )}

          {tab === 'stability' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-base font-semibold text-slate-900">
                  Обов&apos;язковий тест стійкості: y&apos; = −20y, y(0) = 1 на [0; 1] (метод Ейлера)
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Умова стійкості явного методу Ейлера для y&apos; = λy: |1 + hλ| ≤ 1, тобто h ≤ 2/|λ| = 0.1.
                  При n = 5 (h = 0.2): множник переходу (1 − 4) = −3, розв&apos;язок вибухає до (−3)⁵ = −243.
                  При n = 10 (h = 0.1): множник (1 − 2) = −1, розв&apos;язок осцилює між +1 та −1.
                  При n = 20 (h = 0.05): множник (1 − 1) = 0, метод стабілізується.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                {stabilityGroups.map((sg) => (
                  <AutoScaledChart
                    key={`stab-${sg.n}`}
                    title={`Стійкість (n = ${sg.n}, h = ${sg.euler.h.toFixed(2)})`}
                    xLabel="x"
                    yLabel="y(x)"
                    height={260}
                    series={[
                      {
                        id: 'exact',
                        label: 'Точний e^(-20x)',
                        color: '#0f172a',
                        dashed: true,
                        data: sg.euler.points.map((p) => ({ x: p.x, y: p.exactY ?? 0 })),
                      },
                      {
                        id: 'euler',
                        label: 'Ейлер',
                        color: '#dc2626',
                        showPoints: true,
                        data: sg.euler.points.map((p) => ({ x: p.x, y: p.y })),
                      },
                    ]}
                  />
                ))}
              </div>
            </div>
          )}

          {tab === 'bonus' && <LotkaVolterraView />}
        </section>
      </main>
    </div>
  );
}

export default App;
