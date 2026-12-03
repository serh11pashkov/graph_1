import { describe, expect, it } from 'vitest';
import {
  BuggyRK4Strategy,
  EulerStrategy,
  HeunStrategy,
  OdeSolverContext,
  RK4Strategy,
  STABILITY_TEST_ODE,
  VARIANT_20_ODE,
  compileOdeExpression,
  exportSolutionsToCsv,
  solveLotkaVolterraRK4,
} from './ode';

describe('Лабораторна робота №3 — Варіант 20 (ОДУ)', () => {
  it('точний розвʼязок Варіанта 20 задовольняє початкову умову y(0)=1 та рівняння', () => {
    expect(VARIANT_20_ODE.exact(0)).toBeCloseTo(1, 12);
    // Чисельна перевірка похідної в точці x=1
    const x = 1;
    const dx = 1e-6;
    const numDeriv = (VARIANT_20_ODE.exact(x + dx) - VARIANT_20_ODE.exact(x - dx)) / (2 * dx);
    const rhs = VARIANT_20_ODE.f(x, VARIANT_20_ODE.exact(x));
    expect(numDeriv).toBeCloseTo(rhs, 8);
  });

  it('експериментально підтверджує порядок точності: Ейлер ≈ 2, Хойн ≈ 4, РК4 ≈ 16', () => {
    const ctx = new OdeSolverContext(new EulerStrategy());
    const e5 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 5, VARIANT_20_ODE.exact);
    const e10 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 10, VARIANT_20_ODE.exact);
    const e20 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 20, VARIANT_20_ODE.exact);
    const ratioEuler = e10.maxError! / e20.maxError!;
    expect(ratioEuler).toBeGreaterThan(1.8);
    expect(ratioEuler).toBeLessThan(2.5);
    expect(e5.maxError!).toBeGreaterThan(e10.maxError!);

    ctx.setStrategy(new HeunStrategy());
    const h10 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 10, VARIANT_20_ODE.exact);
    const h20 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 20, VARIANT_20_ODE.exact);
    const ratioHeun = h10.maxError! / h20.maxError!;
    expect(ratioHeun).toBeGreaterThan(3.5);
    expect(ratioHeun).toBeLessThan(5.0);

    ctx.setStrategy(new RK4Strategy());
    const r10 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 10, VARIANT_20_ODE.exact);
    const r20 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 20, VARIANT_20_ODE.exact);
    const ratioRK4 = r10.maxError! / r20.maxError!;
    expect(ratioRK4).toBeGreaterThan(14.5);
    expect(ratioRK4).toBeLessThan(18.0);
  });

  it('критичний тест AI: помилковий РК4 (крок h у k2/k3) дає порядок ~2 замість 16', () => {
    const ctx = new OdeSolverContext(new BuggyRK4Strategy());
    const b10 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 10, VARIANT_20_ODE.exact);
    const b20 = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 20, VARIANT_20_ODE.exact);
    const ratio = b10.maxError! / b20.maxError!;
    expect(ratio).toBeLessThan(5);
  });

  it('тест стійкості y\'=-20y: n=5 вибухає, n=10 осцилює (±1), n=20 не вибухає', () => {
    const ctx = new OdeSolverContext(new EulerStrategy());
    const s5 = ctx.solve(STABILITY_TEST_ODE.f, 0, 1, 1, 5, STABILITY_TEST_ODE.exact);
    const s10 = ctx.solve(STABILITY_TEST_ODE.f, 0, 1, 1, 10, STABILITY_TEST_ODE.exact);
    const s20 = ctx.solve(STABILITY_TEST_ODE.f, 0, 1, 1, 20, STABILITY_TEST_ODE.exact);

    expect(Math.abs(s5.points[5].y)).toBeGreaterThan(100); // (-3)^5 = -243
    expect(s10.points[1].y).toBeCloseTo(-1, 10);
    expect(s10.points[2].y).toBeCloseTo(1, 10);
    expect(s20.points[20].y).toBeCloseTo(0, 10);
  });

  it('компілює користувацький вираз, експортує CSV та розвʼязує систему Лотки–Вольтерри', () => {
    const fn = compileOdeExpression('exp(x - y)');
    expect(fn(0, 1)).toBeCloseTo(Math.exp(-1), 10);

    const ctx = new OdeSolverContext(new EulerStrategy());
    const e = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 5, VARIANT_20_ODE.exact);
    ctx.setStrategy(new HeunStrategy());
    const h = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 5, VARIANT_20_ODE.exact);
    ctx.setStrategy(new RK4Strategy());
    const r = ctx.solve(VARIANT_20_ODE.f, 0, 1, 2, 5, VARIANT_20_ODE.exact);

    const csv = exportSolutionsToCsv(e, h, r);
    expect(csv.split('\n').length).toBe(7); // header + 6 points

    const lv = solveLotkaVolterraRK4({
      alpha: 1.1,
      beta: 0.4,
      delta: 0.1,
      gamma: 0.4,
      x0: 10,
      y0: 5,
      tEnd: 15,
      steps: 150,
    });
    expect(lv.length).toBe(151);
    expect(lv[150].prey).toBeGreaterThan(0);
    expect(lv[150].predator).toBeGreaterThan(0);
  });
});
