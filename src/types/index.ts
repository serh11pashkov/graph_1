/**
 * Типи даних для лабораторної роботи №3:
 * Чисельні методи розв'язання задачі Коші для ОДУ (Варіант 20).
 */

export type StepCount = 5 | 10 | 20;
export type OdeMethodId = 'euler' | 'heun' | 'rk4';

export interface OdePoint {
  step: number;
  x: number;
  y: number;
  exactY: number | null;
  error: number | null;
  /** Проміжні коефіцієнти нахилу (для РК4: k1, k2, k3, k4; для Хойна: k1, k2; для Ейлера: k1) */
  k1?: number;
  k2?: number;
  k3?: number;
  k4?: number;
}

export interface OdeStepResult {
  nextY: number;
  k1: number;
  k2?: number;
  k3?: number;
  k4?: number;
}

export interface IOdeStrategy {
  readonly id: OdeMethodId;
  readonly name: string;
  readonly expectedOrder: number;
  step(f: (x: number, y: number) => number, x: number, y: number, h: number): OdeStepResult;
}

export interface OdeSolution {
  methodId: OdeMethodId;
  methodName: string;
  n: number;
  h: number;
  points: OdePoint[];
  maxError: number | null;
  endError: number | null;
  durationMs: number;
}

export interface LotkaVolterraPoint {
  t: number;
  prey: number;
  predator: number;
}
