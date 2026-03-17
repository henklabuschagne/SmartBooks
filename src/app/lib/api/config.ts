import type { ApiResult } from './types';

export const apiConfig = {
  simulateLatency: true,
  minLatency: 100,
  maxLatency: 400,
  errorRate: 0,
  useRealApi: false,
  baseUrl: '',
};

export async function simulateLatency(): Promise<void> {
  if (!apiConfig.simulateLatency) return;
  const delay = apiConfig.minLatency + Math.random() * (apiConfig.maxLatency - apiConfig.minLatency);
  await new Promise(r => setTimeout(r, delay));
}

export function shouldSimulateError(): boolean {
  return Math.random() < apiConfig.errorRate;
}

export function successResponse<T>(data: T): ApiResult<T> {
  return { success: true, data };
}

export function errorResponse(code: string, message: string): ApiResult<never> {
  return { success: false, error: { code, message } };
}

export async function mockApiCall<T>(
  fn: () => T,
  errorMessage = 'An unexpected error occurred'
): Promise<ApiResult<T>> {
  await simulateLatency();
  if (shouldSimulateError()) {
    return errorResponse('SIMULATED_ERROR', errorMessage);
  }
  try {
    const result = fn();
    return successResponse(result);
  } catch (e) {
    return errorResponse('INTERNAL_ERROR', e instanceof Error ? e.message : errorMessage);
  }
}
