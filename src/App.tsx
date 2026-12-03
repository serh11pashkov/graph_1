import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  Grid,
  Layers,
  Play,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  checkDiagonalDominance,
  generateVariant20System,
  parseMatrixFile,
  solveGaussPivoting,
  solveJacobi,
  solveSeidel,
} from './lib/slar';
import { ComparisonRow, SlarSystem, SolverMethod, SystemSize } from './types';
import { AutoScaledChart } from './components/AutoScaledChart';
import { Comparison6Grid } from './components/Comparison6Grid';
import { GaussMatrixAnimator } from './components/GaussMatrixAnimator';
import { IterativeAnimator } from './components/IterativeAnimator';

type TabId = 'overview' | 'gauss-anim' | 'iter-anim' | 'matrix';

export function App() {
  const [size, setSize] = useState<SystemSize>(10);
  const [dParam, setDParam] = useState<number>(1);
  const [eps, setEps] = useState<number>(1e-8);
  const [maxIter, setMaxIter] = useState<number>(20000);
  const [activeMethod, setActiveMethod] = useState<SolverMethod | 'all'>('all');
  const [tab, setTab] = useState<TabId>('overview');

  const [customSystem, setCustomSystem] = useState<SlarSystem | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Поточна активна система (або Варіант 20, або завантажена з файлу)
  const activeSystem: SlarSystem = useMemo(() => {
    if (customSystem) return customSystem;
    return generateVariant20System(size, dParam);
  }, [customSystem, size, dParam]);

  const dominance = useMemo(
    () => checkDiagonalDominance(activeSystem.A),
    [activeSystem.A]
  );

  // Розв'язання поточної системи з обробкою помилок виродженості
  const activeSolution = useMemo(() => {
    let errorMsg: string | null = null;
    let gauss = null;
    let jacobi = null;
    let seidel = null;

    try {
      gauss = solveGaussPivoting(activeSystem.A, activeSystem.b, activeSystem.exactX);
    } catch (e) {
      errorMsg = e instanceof Error ? e.message : 'Помилка методу Гаусса';
    }

    try {
      jacobi = solveJacobi(activeSystem.A, activeSystem.b, eps, maxIter, activeSystem.exactX);
    } catch (e) {
      if (!errorMsg) errorMsg = e instanceof Error ? e.message : 'Помилка методу Якобі';
    }

    try {
      seidel = solveSeidel(activeSystem.A, activeSystem.b, eps, maxIter, activeSystem.exactX);
    } catch (e) {
      if (!errorMsg) errorMsg = e instanceof Error ? e.message : 'Помилка методу Зейделя';
    }

    return { gauss, jacobi, seidel, errorMsg };
  }, [activeSystem, eps, maxIter]);

  // Розрахунок порівняльної таблиці та 6 графіків для n = 5, 10, 20 Варіанта 20
  const comparisonData = useMemo(() => {
    const sizes: SystemSize[] = [5, 10, 20];
    const exactMap: Record<number, number[]> = {};
    const rows: ComparisonRow[] = sizes.map((n) => {
      const sys = generateVariant20System(n, dParam);
      if (sys.exactX) exactMap[n] = sys.exactX;
      return {
        n,
        d: dParam,
        dominance: checkDiagonalDominance(sys.A),
        gauss: solveGaussPivoting(sys.A, sys.b, sys.exactX),
        jacobi: solveJacobi(sys.A, sys.b, eps, maxIter, sys.exactX),
        seidel: solveSeidel(sys.A, sys.b, eps, maxIter, sys.exactX),
      };
    });
    return { rows, exactMap };
  }, [dParam, eps, maxIter]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseMatrixFile(String(reader.result ?? ''));
        setCustomSystem(parsed);
        setFileError(null);
      } catch (err) {
        setFileError(err instanceof Error ? err.message : 'Помилка читання файлу');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                ЛР №2 • Варіант 20
              </span>
              <span className="text-xs text-slate-500">Пашков Сергій Андрійович</span>
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              Прямі та ітераційні методи розв&apos;язання СЛАР
            </h1>
            <p className="text-xs text-slate-500">
              Метод Гаусса з вибором головного елемента, метод Якобі та метод Гаусса–Зейделя
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'overview', label: '6 графіків та порівняння', icon: Grid },
                { id: 'gauss-anim', label: 'Анімація Гаусса', icon: Layers },
                { id: 'iter-anim', label: 'Анімація Якобі / Зейделя', icon: Play },
                { id: 'matrix', label: 'Матриця [A|b] та x', icon: Sliders },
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
        {/* Бічна панель керування */}
        <aside className="space-y-4 lg:col-span-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Параметри системи</h2>

            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Розмірність системи (n)
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {([5, 10, 20] as SystemSize[]).map((nVal) => (
                    <button
                      key={nVal}
                      type="button"
                      onClick={() => {
                        setCustomSystem(null);
                        setSize(nVal);
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                        !customSystem && size === nVal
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
                  Параметр діагональної переваги (d)
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {[1, 0.1].map((dVal) => (
                    <button
                      key={dVal}
                      type="button"
                      onClick={() => {
                        setCustomSystem(null);
                        setDParam(dVal);
                      }}
                      className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                        !customSystem && dParam === dVal
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      d = {dVal}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Точність ε
                </label>
                <select
                  value={eps}
                  onChange={(e) => setEps(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value={1e-4}>1e-4</option>
                  <option value={1e-6}>1e-6</option>
                  <option value={1e-8}>1e-8</option>
                  <option value={1e-10}>1e-10</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Макс. кількість ітерацій (≥ 20 000)
                </label>
                <input
                  type="number"
                  min={20000}
                  step={5000}
                  value={maxIter}
                  onChange={(e) => setMaxIter(Math.max(20000, Number(e.target.value) || 20000))}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Фільтр методу на активному графіку
                </label>
                <select
                  value={activeMethod}
                  onChange={(e) => setActiveMethod(e.target.value as SolverMethod | 'all')}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                >
                  <option value="all">Усі методи (порівняння)</option>
                  <option value="gauss">Тільки Гаусс</option>
                  <option value="jacobi">Тільки Якобі</option>
                  <option value="seidel">Тільки Зейдель</option>
                </select>
              </div>
            </div>
          </div>

          {/* Завантаження з файлу та тестові сценарії */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-900">Файл / Крайові випадки</h2>
            <p className="mt-1 text-xs text-slate-500">
              Завантажте CSV/TXT (рядки виду a₁…aₙ, b) або JSON.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.json"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileUp className="h-3.5 w-3.5" />
                Завантажити з файлу
              </button>
              <button
                type="button"
                onClick={() => {
                  const sys = generateVariant20System(5, 1);
                  // Переставляємо рядки, щоб перевірити випадок без діагональної переваги
                  [sys.A[0], sys.A[1]] = [sys.A[1], sys.A[0]];
                  [sys.b[0], sys.b[1]] = [sys.b[1], sys.b[0]];
                  sys.label = 'Тест перестановки рядків (порушена ДП)';
                  setCustomSystem(sys);
                  setFileError(null);
                }}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                Тест без діаг. переваги
              </button>
              {customSystem && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomSystem(null);
                    setFileError(null);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  Повернутися до Варіанту 20
                </button>
              )}
            </div>
            {fileError && (
              <p className="mt-2 rounded-md bg-rose-50 p-2 text-xs text-rose-700">{fileError}</p>
            )}
          </div>

          {/* Статус діагональної переваги */}
          <div
            className={`rounded-xl border p-4 text-xs shadow-sm ${
              dominance.isStrict
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {dominance.isStrict ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              )}
              {dominance.isStrict
                ? 'Строга діагональна перевага'
                : 'Діагональна перевага відсутня'}
            </div>
            <p className="mt-1">
              Мінімальний запас: <span className="font-mono">{dominance.minMargin.toFixed(4)}</span>
            </p>
          </div>
        </aside>

        {/* Основна робоча область */}
        <section className="space-y-6 lg:col-span-9">
          {activeSolution.errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              <span>{activeSolution.errorMsg}</span>
            </div>
          )}

          {tab === 'overview' && (
            <>
              {/* Активні графіки вибраної системи */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {activeSolution.jacobi && activeSolution.seidel && (
                  <AutoScaledChart
                    title={`Збіжність: ${activeSystem.label}`}
                    xLabel="Ітерація k"
                    yLabel="log10(||Ax - b||)"
                    yLogScale
                    series={[
                      ...(activeMethod === 'all' || activeMethod === 'jacobi'
                        ? [
                            {
                              id: 'jacobi',
                              label: `Якобі (${activeSolution.jacobi.iterations})`,
                              color: '#2563eb',
                              data: activeSolution.jacobi.history.map((h) => ({
                                x: h.iteration,
                                y: h.residualNorm,
                              })),
                            },
                          ]
                        : []),
                      ...(activeMethod === 'all' || activeMethod === 'seidel'
                        ? [
                            {
                              id: 'seidel',
                              label: `Зейдель (${activeSolution.seidel.iterations})`,
                              color: '#059669',
                              data: activeSolution.seidel.history.map((h) => ({
                                x: h.iteration,
                                y: h.residualNorm,
                              })),
                            },
                          ]
                        : []),
                    ]}
                  />
                )}

                {activeSolution.gauss && (
                  <AutoScaledChart
                    title={`Компоненти розв'язку: ${activeSystem.label}`}
                    xLabel="Індекс i"
                    yLabel="x_i"
                    series={[
                      ...(activeSystem.exactX
                        ? [
                            {
                              id: 'exact',
                              label: 'Точний x*',
                              color: '#0f172a',
                              dashed: true,
                              showPoints: true,
                              data: activeSystem.exactX.map((v, idx) => ({ x: idx + 1, y: v })),
                            },
                          ]
                        : []),
                      ...(activeMethod === 'all' || activeMethod === 'gauss'
                        ? [
                            {
                              id: 'gauss',
                              label: 'Гаусс',
                              color: '#dc2626',
                              showPoints: true,
                              data: activeSolution.gauss.x.map((v, idx) => ({ x: idx + 1, y: v })),
                            },
                          ]
                        : []),
                      ...(activeSolution.jacobi &&
                      (activeMethod === 'all' || activeMethod === 'jacobi')
                        ? [
                            {
                              id: 'jacobi',
                              label: 'Якобі',
                              color: '#2563eb',
                              data: activeSolution.jacobi.x.map((v, idx) => ({
                                x: idx + 1,
                                y: v,
                              })),
                            },
                          ]
                        : []),
                      ...(activeSolution.seidel &&
                      (activeMethod === 'all' || activeMethod === 'seidel')
                        ? [
                            {
                              id: 'seidel',
                              label: 'Зейдель',
                              color: '#059669',
                              data: activeSolution.seidel.x.map((v, idx) => ({
                                x: idx + 1,
                                y: v,
                              })),
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
              </div>

              {/* Порівняльна таблиця для n = 5, 10, 20 */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 text-base font-semibold text-slate-900">
                  Порівняльний аналіз методів (Варіант 20, d = {dParam}, ε = {eps.toExponential(0)})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3 py-2">n</th>
                        <th className="px-3 py-2">Метод</th>
                        <th className="px-3 py-2">Ітерацій</th>
                        <th className="px-3 py-2">Нев&apos;язка ||Ax − b||</th>
                        <th className="px-3 py-2">Похибка ||x − x*||</th>
                        <th className="px-3 py-2">Час (мс)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono">
                      {comparisonData.rows.map((row) => (
                        <React.Fragment key={row.n}>
                          <tr>
                            <td className="px-3 py-2 font-bold" rowSpan={3}>
                              {row.n}
                            </td>
                            <td className="px-3 py-2 font-sans font-medium text-rose-700">
                              Гаусс (pivoting)
                            </td>
                            <td className="px-3 py-2">—</td>
                            <td className="px-3 py-2">{row.gauss.residualNorm.toExponential(3)}</td>
                            <td className="px-3 py-2">
                              {row.gauss.errorNorm?.toExponential(3) ?? '—'}
                            </td>
                            <td className="px-3 py-2">{row.gauss.durationMs.toFixed(3)}</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 font-sans font-medium text-blue-700">Якобі</td>
                            <td className="px-3 py-2">{row.jacobi.iterations}</td>
                            <td className="px-3 py-2">{row.jacobi.residualNorm.toExponential(3)}</td>
                            <td className="px-3 py-2">
                              {row.jacobi.errorNorm?.toExponential(3) ?? '—'}
                            </td>
                            <td className="px-3 py-2">{row.jacobi.durationMs.toFixed(3)}</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 font-sans font-medium text-emerald-700">
                              Зейдель
                            </td>
                            <td className="px-3 py-2">{row.seidel.iterations}</td>
                            <td className="px-3 py-2">{row.seidel.residualNorm.toExponential(3)}</td>
                            <td className="px-3 py-2">
                              {row.seidel.errorNorm?.toExponential(3) ?? '—'}
                            </td>
                            <td className="px-3 py-2">{row.seidel.durationMs.toFixed(3)}</td>
                          </tr>
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <Comparison6Grid rows={comparisonData.rows} exactMap={comparisonData.exactMap} />
            </>
          )}

          {tab === 'gauss-anim' && activeSolution.gauss && (
            <GaussMatrixAnimator steps={activeSolution.gauss.steps} />
          )}

          {tab === 'iter-anim' && activeSolution.jacobi && activeSolution.seidel && (
            <IterativeAnimator
              jacobi={activeSolution.jacobi}
              seidel={activeSolution.seidel}
              exactX={activeSystem.exactX}
            />
          )}

          {tab === 'matrix' && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-base font-semibold text-slate-900">
                Вектор розв&apos;язку ({activeSystem.label})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-sans text-slate-600">
                      <th className="px-3 py-2">i</th>
                      <th className="px-3 py-2">Точний x*</th>
                      <th className="px-3 py-2">Гаусс</th>
                      <th className="px-3 py-2">Якобі</th>
                      <th className="px-3 py-2">Зейдель</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {Array.from({ length: activeSystem.n }, (_, i) => (
                      <tr key={i}>
                        <td className="px-3 py-1.5 font-semibold">{i + 1}</td>
                        <td className="px-3 py-1.5">
                          {activeSystem.exactX ? activeSystem.exactX[i].toFixed(6) : '—'}
                        </td>
                        <td className="px-3 py-1.5">
                          {activeSolution.gauss ? activeSolution.gauss.x[i].toFixed(6) : '—'}
                        </td>
                        <td className="px-3 py-1.5">
                          {activeSolution.jacobi ? activeSolution.jacobi.x[i].toFixed(6) : '—'}
                        </td>
                        <td className="px-3 py-1.5">
                          {activeSolution.seidel ? activeSolution.seidel.x[i].toFixed(6) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
