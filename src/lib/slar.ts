import {
  DiagonalDominanceResult,
  GaussResult,
  GaussStep,
  IterativeResult,
  IterativeStep,
  SlarSystem,
} from '../types';

/**
 * Створює глибоку копію двовимірної матриці.
 */
export function cloneMatrix(A: number[][]): number[][] {
  return A.map((row) => [...row]);
}

/**
 * Обчислює евклідову (L2) норму вектора ||v||_2.
 */
export function vectorNorm2(v: number[]): number {
  let sum = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i] * v[i];
  }
  return Math.sqrt(sum);
}

/**
 * Обчислює норму нев'язки ||A*x - b||_2.
 */
export function computeResidualNorm(A: number[][], x: number[], b: number[]): number {
  const n = A.length;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    let ax_i = 0;
    for (let j = 0; j < n; j++) {
      ax_i += A[i][j] * x[j];
    }
    const diff = ax_i - b[i];
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq);
}

/**
 * Обчислює норму похибки ||x - x*||_2 відносно точного розв'язку.
 */
export function computeErrorNorm(x: number[], exactX: number[] | null): number | null {
  if (!exactX || exactX.length !== x.length) return null;
  let sumSq = 0;
  for (let i = 0; i < x.length; i++) {
    const diff = x[i] - exactX[i];
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq);
}

/**
 * Генерує систему СЛАР Ax = b для Варіанта 20:
 * - позадіагональні: a_ij = sin(i) * cos(j), i != j (індексація 1..n)
 * - діагональні: a_ii = sum_{j != i} |a_ij| + d
 * - точний розв'язок: x*_i = i^2 / n
 * - права частина: b = A * x*
 */
export function generateVariant20System(n: number, d: number = 1): SlarSystem {
  const A: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const exactX: number[] = new Array<number>(n).fill(0);

  for (let i = 0; i < n; i++) {
    const idxI = i + 1;
    exactX[i] = (idxI * idxI) / n;

    let offDiagAbsSum = 0;
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        const idxJ = j + 1;
        const val = Math.sin(idxI) * Math.cos(idxJ);
        A[i][j] = val;
        offDiagAbsSum += Math.abs(val);
      }
    }
    A[i][i] = offDiagAbsSum + d;
  }

  const b: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) {
      sum += A[i][j] * exactX[j];
    }
    b[i] = sum;
  }

  return {
    n,
    d,
    A,
    b,
    exactX,
    label: `Варіант 20 (n=${n}, d=${d})`,
  };
}

/**
 * Перевіряє матрицю A на наявність строгої або нестрогої діагональної переваги.
 * Повертає прапорці та запаси по кожному рядку: |a_ii| - sum_{j != i} |a_ij|.
 */
export function checkDiagonalDominance(A: number[][]): DiagonalDominanceResult {
  const n = A.length;
  const rowMargins: number[] = [];
  let isStrict = true;
  let isWeak = true;
  let minMargin = Infinity;

  for (let i = 0; i < n; i++) {
    let offDiagSum = 0;
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        offDiagSum += Math.abs(A[i][j]);
      }
    }
    const margin = Math.abs(A[i][i]) - offDiagSum;
    rowMargins.push(margin);
    if (margin < minMargin) minMargin = margin;
    if (margin <= 0) isStrict = false;
    if (margin < 0) isWeak = false;
  }

  return {
    isStrict,
    isWeak,
    rowMargins,
    minMargin: n > 0 ? minMargin : 0,
  };
}

/**
 * Розв'язує СЛАР Ax = b методом Гаусса з частковим вибором головного елемента по стовпцю.
 * Зберігає покрокові знімки матриці для анімації прямого ходу.
 */
export function solveGaussPivoting(
  A: number[][],
  b: number[],
  exactX: number[] | null = null
): GaussResult {
  const start = performance.now();
  const n = A.length;
  const mat = cloneMatrix(A);
  const rhs = [...b];
  const steps: GaussStep[] = [];

  steps.push({
    stepIndex: 0,
    pivotRow: -1,
    pivotCol: -1,
    swappedWith: null,
    description: 'Початкова розширена матриця [A | b]',
    matrix: cloneMatrix(mat),
    rhs: [...rhs],
  });

  // Прямий хід з вибором головного елемента по стовпцю
  for (let k = 0; k < n; k++) {
    let maxRow = k;
    let maxVal = Math.abs(mat[k][k]);
    for (let i = k + 1; i < n; i++) {
      const absVal = Math.abs(mat[i][k]);
      if (absVal > maxVal) {
        maxVal = absVal;
        maxRow = i;
      }
    }

    if (maxVal < 1e-12) {
      throw new Error(
        `Матриця вироджена або близька до виродженої на кроці k=${k + 1} (|pivot| = ${maxVal.toExponential(2)}).`
      );
    }

    let swappedWith: number | null = null;
    if (maxRow !== k) {
      [mat[k], mat[maxRow]] = [mat[maxRow], mat[k]];
      [rhs[k], rhs[maxRow]] = [rhs[maxRow], rhs[k]];
      swappedWith = maxRow;
    }

    // Занулення елементів під головною діагоналлю у стовпці k
    for (let i = k + 1; i < n; i++) {
      const factor = mat[i][k] / mat[k][k];
      mat[i][k] = 0;
      for (let j = k + 1; j < n; j++) {
        mat[i][j] -= factor * mat[k][j];
      }
      rhs[i] -= factor * rhs[k];
    }

    const swapMsg =
      swappedWith !== null
        ? ` (перестановка рядків ${k + 1} ↔ ${swappedWith + 1})`
        : '';
    steps.push({
      stepIndex: k + 1,
      pivotRow: k,
      pivotCol: k,
      swappedWith,
      description: `Крок ${k + 1}: головний елемент a[${k + 1},${k + 1}] = ${mat[k][k].toFixed(4)}${swapMsg}`,
      matrix: cloneMatrix(mat),
      rhs: [...rhs],
    });
  }

  // Зворотний хід
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    for (let j = i + 1; j < n; j++) {
      sum -= mat[i][j] * x[j];
    }
    x[i] = sum / mat[i][i];
  }

  const durationMs = performance.now() - start;
  const residualNorm = computeResidualNorm(A, x, b);
  const errorNorm = computeErrorNorm(x, exactX);

  return {
    method: 'gauss',
    x,
    residualNorm,
    errorNorm,
    durationMs,
    steps,
  };
}

/**
 * Метод Гаусса БЕЗ вибору головного елемента (демонстраційна версія для критичного аналізу AI).
 * Зазнає краху (ділення на нуль / NaN) при a_11 = 0.
 */
export function solveGaussNoPivoting(A: number[][], b: number[]): number[] {
  const n = A.length;
  const mat = cloneMatrix(A);
  const rhs = [...b];

  for (let k = 0; k < n; k++) {
    const pivot = mat[k][k];
    if (Math.abs(pivot) < 1e-15) {
      throw new Error(`Ділення на нуль у методі Гаусса без вибору головного елемента: a[${k + 1},${k + 1}] = 0`);
    }
    for (let i = k + 1; i < n; i++) {
      const factor = mat[i][k] / pivot;
      mat[i][k] = 0;
      for (let j = k + 1; j < n; j++) {
        mat[i][j] -= factor * mat[k][j];
      }
      rhs[i] -= factor * rhs[k];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i];
    for (let j = i + 1; j < n; j++) {
      sum -= mat[i][j] * x[j];
    }
    x[i] = sum / mat[i][i];
  }
  return x;
}

/**
 * Спільний ітераційний рушій для методів Якобі та Зейделя.
 */
function solveIterative(
  method: 'jacobi' | 'seidel',
  A: number[][],
  b: number[],
  eps: number = 1e-8,
  maxIter: number = 20000,
  exactX: number[] | null = null
): IterativeResult {
  const start = performance.now();
  const n = A.length;

  for (let i = 0; i < n; i++) {
    if (Math.abs(A[i][i]) < 1e-14) {
      throw new Error(
        `Нульовий діагональний елемент a[${i + 1},${i + 1}] — метод ${
          method === 'jacobi' ? 'Якобі' : 'Зейделя'
        } не може бути застосований без перестановки рядків.`
      );
    }
  }

  let x = new Array<number>(n).fill(0);
  const history: IterativeStep[] = [];
  let residualNorm = computeResidualNorm(A, x, b);
  history.push({ iteration: 0, residualNorm, x: [...x] });

  let converged = residualNorm <= eps;
  let iterations = 0;

  for (let iter = 1; iter <= maxIter && !converged; iter++) {
    iterations = iter;
    const nextX = method === 'jacobi' ? new Array<number>(n).fill(0) : x;

    for (let i = 0; i < n; i++) {
      let sum = b[i];
      for (let j = 0; j < n; j++) {
        if (i !== j) {
          // У методі Якобі беремо старі значення x[j], у Зейделі — вже оновлені nextX[j]
          sum -= A[i][j] * (method === 'jacobi' ? x[j] : nextX[j]);
        }
      }
      nextX[i] = sum / A[i][i];
    }

    if (method === 'jacobi') {
      x = nextX;
    }

    residualNorm = computeResidualNorm(A, x, b);
    history.push({ iteration: iter, residualNorm, x: [...x] });

    if (!Number.isFinite(residualNorm) || residualNorm > 1e15) {
      converged = false;
      break;
    }

    if (residualNorm <= eps) {
      converged = true;
      break;
    }
  }

  const durationMs = performance.now() - start;
  const errorNorm = computeErrorNorm(x, exactX);

  return {
    method,
    x,
    iterations,
    converged,
    residualNorm,
    errorNorm,
    durationMs,
    history,
  };
}

/**
 * Розв'язує СЛАР Ax = b методом Якобі (простої ітерації).
 */
export function solveJacobi(
  A: number[][],
  b: number[],
  eps: number = 1e-8,
  maxIter: number = 20000,
  exactX: number[] | null = null
): IterativeResult {
  return solveIterative('jacobi', A, b, eps, maxIter, exactX);
}

/**
 * Розв'язує СЛАР Ax = b методом Гаусса–Зейделя.
 */
export function solveSeidel(
  A: number[][],
  b: number[],
  eps: number = 1e-8,
  maxIter: number = 20000,
  exactX: number[] | null = null
): IterativeResult {
  return solveIterative('seidel', A, b, eps, maxIter, exactX);
}

/**
 * Парсить завантажений текстовий файл (CSV, TXT або JSON) у систему СЛАР.
 * Для CSV/TXT кожен рядок містить (n + 1) чисел: [a_i1, ..., a_in, b_i].
 */
export function parseMatrixFile(content: string): SlarSystem {
  const trimmed = content.trim();
  if (!trimmed) {
    throw new Error('Файл порожній.');
  }

  if (trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed) as { A?: number[][]; b?: number[]; exactX?: number[] };
    if (!Array.isArray(parsed.A) || !Array.isArray(parsed.b)) {
      throw new Error('JSON повинен містити поля "A" (матриця) та "b" (вектор).');
    }
    const n = parsed.A.length;
    if (n === 0 || parsed.b.length !== n || parsed.A.some((r) => !Array.isArray(r) || r.length !== n)) {
      throw new Error('Некоректна розмірність матриці A або вектора b у JSON.');
    }
    return {
      n,
      d: 0,
      A: parsed.A,
      b: parsed.b,
      exactX: Array.isArray(parsed.exactX) && parsed.exactX.length === n ? parsed.exactX : null,
      label: `Завантажена система (JSON, n=${n})`,
    };
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  const n = lines.length;
  if (n < 2) {
    throw new Error('Система повинна містити щонайменше 2 рівняння.');
  }

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < n; i++) {
    const parts = lines[i].split(/[\s,;]+/).filter(Boolean).map(Number);
    if (parts.length !== n + 1 || parts.some((v) => Number.isNaN(v))) {
      throw new Error(
        `Помилка у рядку ${i + 1}: очікувалося ${n + 1} чисел (n коефіцієнтів + 1 вільний член), отримано ${parts.length}.`
      );
    }
    A.push(parts.slice(0, n));
    b.push(parts[n]);
  }

  return {
    n,
    d: 0,
    A,
    b,
    exactX: null,
    label: `Завантажена система (n=${n})`,
  };
}
