import { describe, expect, it } from 'vitest';
import {
  checkDiagonalDominance,
  generateVariant20System,
  parseMatrixFile,
  solveGaussNoPivoting,
  solveGaussPivoting,
  solveJacobi,
  solveSeidel,
} from './slar';

describe('Лабораторна робота №2 — Варіант 20 (СЛАР)', () => {
  it('коректно генерує систему Варіанту 20 та перевіряє строгу діагональну перевагу для d=1 і d=0.1', () => {
    for (const n of [5, 10, 20]) {
      for (const d of [1, 0.1]) {
        const sys = generateVariant20System(n, d);
        expect(sys.A.length).toBe(n);
        expect(sys.b.length).toBe(n);
        expect(sys.exactX?.length).toBe(n);

        const dom = checkDiagonalDominance(sys.A);
        expect(dom.isStrict).toBe(true);
        expect(dom.minMargin).toBeCloseTo(d, 10);
      }
    }
  });

  it('метод Гаусса з вибором головного елемента точно розвʼязує системи n=5, 10, 20', () => {
    for (const n of [5, 10, 20]) {
      const sys = generateVariant20System(n, 1);
      const res = solveGaussPivoting(sys.A, sys.b, sys.exactX);
      expect(res.residualNorm).toBeLessThan(1e-11);
      expect(res.errorNorm).not.toBeNull();
      expect(res.errorNorm!).toBeLessThan(1e-11);
      expect(res.steps.length).toBe(n + 1);
    }
  });

  it('метод Якобі збігається для n=5, 10, 20 і Зейдель збігається не повільніше за Якобі', () => {
    for (const n of [5, 10, 20]) {
      const sys = generateVariant20System(n, 1);
      const jacobi = solveJacobi(sys.A, sys.b, 1e-8, 20000, sys.exactX);
      const seidel = solveSeidel(sys.A, sys.b, 1e-8, 20000, sys.exactX);

      expect(jacobi.converged).toBe(true);
      expect(seidel.converged).toBe(true);
      expect(jacobi.residualNorm).toBeLessThanOrEqual(1e-8);
      expect(seidel.residualNorm).toBeLessThanOrEqual(1e-8);
      expect(seidel.iterations).toBeLessThanOrEqual(jacobi.iterations);
    }
  });

  it('послаблення діагональної переваги (d=0.1 проти d=1) збільшує кількість ітерацій', () => {
    const sys1 = generateVariant20System(10, 1);
    const sys01 = generateVariant20System(10, 0.1);

    const jac1 = solveJacobi(sys1.A, sys1.b, 1e-8, 20000, sys1.exactX);
    const jac01 = solveJacobi(sys01.A, sys01.b, 1e-8, 20000, sys01.exactX);

    expect(jac01.iterations).toBeGreaterThan(jac1.iterations);
  });

  it('обробляє вироджену матрицю (кидає помилку)', () => {
    const singularA = [
      [1, 2, 3],
      [2, 4, 6],
      [0, 1, 1],
    ];
    const b = [6, 12, 2];
    expect(() => solveGaussPivoting(singularA, b)).toThrow(/вироджена/i);
  });

  it('критичний тест AI: Гаусс без вибору головного елемента падає при a11=0, а з вибором — працює', () => {
    const A = [
      [0, 2, 1],
      [3, 1, 2],
      [1, 1, 4],
    ];
    const exact = [1, 2, 3];
    const b = A.map((row) => row.reduce((acc, v, j) => acc + v * exact[j], 0));

    expect(() => solveGaussNoPivoting(A, b)).toThrow(/Ділення на нуль/i);
    const fixed = solveGaussPivoting(A, b, exact);
    expect(fixed.errorNorm!).toBeLessThan(1e-12);
  });

  it('коректно парсить систему з текстового CSV/TXT файлу', () => {
    const csv = `4, -1, 0, 3\n-1, 4, -1, 2\n0, -1, 4, 3`;
    const sys = parseMatrixFile(csv);
    expect(sys.n).toBe(3);
    expect(sys.A[0]).toEqual([4, -1, 0]);
    expect(sys.b).toEqual([3, 2, 3]);
  });
});
