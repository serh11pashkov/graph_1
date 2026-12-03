import {
  IOdeStrategy,
  LotkaVolterraPoint,
  OdePoint,
  OdeSolution,
  OdeStepResult,
} from '../types';

/**
 * Стратегія 1: Явний метод Ейлера (1-й порядок точності).
 */
export class EulerStrategy implements IOdeStrategy {
  readonly id = 'euler' as const;
  readonly name = 'Метод Ейлера';
  readonly expectedOrder = 1;

  step(f: (x: number, y: number) => number, x: number, y: number, h: number): OdeStepResult {
    const k1 = f(x, y);
    return {
      nextY: y + h * k1,
      k1,
    };
  }
}

/**
 * Стратегія 2: Модифікований метод Ейлера / Хойна (2-й порядок точності).
 */
export class HeunStrategy implements IOdeStrategy {
  readonly id = 'heun' as const;
  readonly name = 'Метод Хойна (модиф. Ейлер)';
  readonly expectedOrder = 2;

  step(f: (x: number, y: number) => number, x: number, y: number, h: number): OdeStepResult {
    const k1 = f(x, y);
    const k2 = f(x + h, y + h * k1);
    return {
      nextY: y + (h / 2) * (k1 + k2),
      k1,
      k2,
    };
  }
}

/**
 * Стратегія 3: Класичний метод Рунге–Кутта 4-го порядку (РК4).
 */
export class RK4Strategy implements IOdeStrategy {
  readonly id = 'rk4' as const;
  readonly name = 'Метод Рунге–Кутта (РК4)';
  readonly expectedOrder = 4;

  step(f: (x: number, y: number) => number, x: number, y: number, h: number): OdeStepResult {
    const k1 = f(x, y);
    const k2 = f(x + h / 2, y + (h / 2) * k1);
    const k3 = f(x + h / 2, y + (h / 2) * k2);
    const k4 = f(x + h, y + h * k3);
    return {
      nextY: y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4),
      k1,
      k2,
      k3,
      k4,
    };
  }
}

/**
 * Помилкова версія РК4 (використовує крок h замість h/2 у k2, k3) для критичного аналізу AI.
 */
export class BuggyRK4Strategy implements IOdeStrategy {
  readonly id = 'rk4' as const;
  readonly name = 'РК4 (з помилкою кроку в k2/k3)';
  readonly expectedOrder = 4;

  step(f: (x: number, y: number) => number, x: number, y: number, h: number): OdeStepResult {
    const k1 = f(x, y);
    const k2 = f(x + h, y + h * k1);
    const k3 = f(x + h, y + h * k2);
    const k4 = f(x + h, y + h * k3);
    return {
      nextY: y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4),
      k1,
      k2,
      k3,
      k4,
    };
  }
}

/**
 * Контекст патерну Strategy для перемикання чисельних методів без зміни інтерфейсу.
 */
export class OdeSolverContext {
  private strategy: IOdeStrategy;

  constructor(strategy: IOdeStrategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy: IOdeStrategy): void {
    this.strategy = strategy;
  }

  getStrategy(): IOdeStrategy {
    return this.strategy;
  }

  solve(
    f: (x: number, y: number) => number,
    x0: number,
    y0: number,
    xEnd: number,
    n: number,
    exactFn: ((x: number) => number) | null = null
  ): OdeSolution {
    if (n <= 0 || !Number.isInteger(n)) {
      throw new Error('Кількість кроків n повинна бути додатним цілим числом.');
    }
    if (xEnd <= x0) {
      throw new Error('Кінець інтервалу xEnd має бути більшим за x0.');
    }

    const t0 = performance.now();
    const h = (xEnd - x0) / n;
    const points: OdePoint[] = [];

    let x = x0;
    let y = y0;
    const initExact = exactFn ? exactFn(x) : null;
    points.push({
      step: 0,
      x,
      y,
      exactY: initExact,
      error: initExact !== null ? Math.abs(initExact - y) : null,
    });

    let maxError = initExact !== null ? Math.abs(initExact - y) : null;

    for (let i = 1; i <= n; i++) {
      const res = this.strategy.step(f, x, y, h);
      x = x0 + i * h;
      y = res.nextY;
      const ex = exactFn ? exactFn(x) : null;
      const err = ex !== null ? Math.abs(ex - y) : null;

      if (err !== null && (maxError === null || err > maxError)) {
        maxError = err;
      }

      points.push({
        step: i,
        x,
        y,
        exactY: ex,
        error: err,
        k1: res.k1,
        k2: res.k2,
        k3: res.k3,
        k4: res.k4,
      });
    }

    const durationMs = performance.now() - t0;
    const last = points[points.length - 1];

    return {
      methodId: this.strategy.id,
      methodName: this.strategy.name,
      n,
      h,
      points,
      maxError,
      endError: last.error,
      durationMs,
    };
  }
}

/**
 * Параметри Варіанта 20:
 * y' = exp(x - y), y(0) = 1, x in [0, 2], точний розв'язок y(x) = ln(e^x + e - 1).
 */
export const VARIANT_20_ODE = {
  title: "Варіант 20: y' = e^(x - y), y(0) = 1, [0; 2]",
  expression: 'exp(x - y)',
  x0: 0,
  y0: 1,
  xEnd: 2,
  f: (x: number, y: number): number => Math.exp(x - y),
  exact: (x: number): number => Math.log(Math.exp(x) + Math.E - 1),
};

/**
 * Обов'язковий тест стійкості:
 * y' = -20y, y(0) = 1, [0; 1], точний розв'язок y(x) = e^(-20x).
 */
export const STABILITY_TEST_ODE = {
  title: "Тест стійкості: y' = -20y, y(0) = 1, [0; 1]",
  expression: '-20 * y',
  x0: 0,
  y0: 1,
  xEnd: 1,
  f: (_x: number, y: number): number => -20 * y,
  exact: (x: number): number => Math.exp(-20 * x),
};

/**
 * Компілює текстовий вираз f(x, y) у безпечну JS-функцію.
 */
export function compileOdeExpression(expr: string): (x: number, y: number) => number {
  const sanitized = expr.trim().replace(/\^/g, '**');
  if (!sanitized) {
    throw new Error('Вираз f(x, y) не може бути порожнім.');
  }
  // Забороняємо небезпечні конструкції
  if (/[;{}[\]`$\\]|window|document|globalThis|process|eval|Function/i.test(sanitized)) {
    throw new Error('Недопустимі символи у виразі f(x, y).');
  }

  const fn = new Function(
    'x',
    'y',
    `const { sin, cos, tan, exp, log, sqrt, abs, pow, PI, E } = Math;
     const ln = Math.log;
     const pi = Math.PI;
     const e = Math.E;
     return (${sanitized});`
  ) as (x: number, y: number) => number;

  const probe = fn(0, 1);
  if (typeof probe !== 'number' || Number.isNaN(probe)) {
    throw new Error('Вираз не повертає коректне число у точці (0, 1).');
  }
  return fn;
}

/**
 * Бонус: розв'язання системи ОДУ «хижак–жертва» (Лотки–Вольтерри) методом РК4.
 * dx/dt = alpha*x - beta*x*y
 * dy/dt = delta*x*y - gamma*y
 */
export function solveLotkaVolterraRK4(params: {
  alpha: number;
  beta: number;
  delta: number;
  gamma: number;
  x0: number;
  y0: number;
  tEnd: number;
  steps: number;
}): LotkaVolterraPoint[] {
  const { alpha, beta, delta, gamma, x0, y0, tEnd, steps } = params;
  const h = tEnd / steps;
  const fx = (x: number, y: number) => alpha * x - beta * x * y;
  const fy = (x: number, y: number) => delta * x * y - gamma * y;

  let t = 0;
  let x = x0;
  let y = y0;
  const result: LotkaVolterraPoint[] = [{ t, prey: x, predator: y }];

  for (let i = 1; i <= steps; i++) {
    const k1x = fx(x, y);
    const k1y = fy(x, y);

    const k2x = fx(x + 0.5 * h * k1x, y + 0.5 * h * k1y);
    const k2y = fy(x + 0.5 * h * k1x, y + 0.5 * h * k1y);

    const k3x = fx(x + 0.5 * h * k2x, y + 0.5 * h * k2y);
    const k3y = fy(x + 0.5 * h * k2x, y + 0.5 * h * k2y);

    const k4x = fx(x + h * k3x, y + h * k3y);
    const k4y = fy(x + h * k3x, y + h * k3y);

    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    y += (h / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
    t = i * h;

    result.push({ t, prey: x, predator: y });
  }

  return result;
}

/**
 * Формує CSV-рядок для експорту результатів розв'язання ОДУ.
 */
export function exportSolutionsToCsv(
  euler: OdeSolution,
  heun: OdeSolution,
  rk4: OdeSolution
): string {
  const header = 'step,x,exact,euler,heun,rk4,err_euler,err_heun,err_rk4';
  const lines = euler.points.map((ep, idx) => {
    const hp = heun.points[idx];
    const rp = rk4.points[idx];
    return [
      ep.step,
      ep.x.toFixed(6),
      ep.exactY !== null ? ep.exactY.toFixed(8) : '',
      ep.y.toFixed(8),
      hp.y.toFixed(8),
      rp.y.toFixed(8),
      ep.error !== null ? ep.error.toExponential(4) : '',
      hp.error !== null ? hp.error.toExponential(4) : '',
      rp.error !== null ? rp.error.toExponential(4) : '',
    ].join(',');
  });
  return [header, ...lines].join('\n');
}
