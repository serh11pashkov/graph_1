/**
 * Типи даних для лабораторної роботи №2:
 * Прямі та ітераційні методи розв'язання СЛАР (Варіант 20).
 */

export type SystemSize = 5 | 10 | 20;
export type SolverMethod = 'gauss' | 'jacobi' | 'seidel';

export interface SlarSystem {
  n: number;
  d: number;
  A: number[][];
  b: number[];
  exactX: number[] | null;
  label: string;
}

export interface DiagonalDominanceResult {
  isStrict: boolean;
  isWeak: boolean;
  rowMargins: number[];
  minMargin: number;
}

export interface GaussStep {
  stepIndex: number;
  pivotRow: number;
  pivotCol: number;
  swappedWith: number | null;
  description: string;
  matrix: number[][];
  rhs: number[];
}

export interface GaussResult {
  method: 'gauss';
  x: number[];
  residualNorm: number;
  errorNorm: number | null;
  durationMs: number;
  steps: GaussStep[];
}

export interface IterativeStep {
  iteration: number;
  residualNorm: number;
  x: number[];
}

export interface IterativeResult {
  method: 'jacobi' | 'seidel';
  x: number[];
  iterations: number;
  converged: boolean;
  residualNorm: number;
  errorNorm: number | null;
  durationMs: number;
  history: IterativeStep[];
}

export interface ComparisonRow {
  n: SystemSize;
  d: number;
  dominance: DiagonalDominanceResult;
  gauss: GaussResult;
  jacobi: IterativeResult;
  seidel: IterativeResult;
}
