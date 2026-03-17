import { appStore } from '../appStore';
import { mockApiCall } from './config';
import type { ApiResult } from './types';
import type { Asset, DepreciationSchedule, AssetVerification } from '../../types/finance.types';

export async function getAssets(entityId: string): Promise<ApiResult<Asset[]>> {
  return mockApiCall(() => appStore.assets.filter(a => a.entityId === entityId));
}
export async function createAsset(data: Omit<Asset, 'id'>): Promise<ApiResult<Asset>> {
  return mockApiCall(() => appStore.createAsset(data));
}
export async function updateAsset(id: string, data: Partial<Asset>): Promise<ApiResult<Asset>> {
  return mockApiCall(() => { const r = appStore.updateAsset(id, data); if (!r) throw new Error('Not found'); return r; });
}
export async function getDepreciationSchedules(): Promise<ApiResult<DepreciationSchedule[]>> {
  return mockApiCall(() => appStore.depreciationSchedules);
}
export async function runDepreciation(period: string): Promise<ApiResult<DepreciationSchedule[]>> {
  return mockApiCall(() => appStore.runDepreciation(period));
}
export async function getVerifications(entityId: string): Promise<ApiResult<AssetVerification[]>> {
  return mockApiCall(() => appStore.verifications.filter(v => v.entityId === entityId));
}
export async function verifyAsset(id: string, verifiedBy: string): Promise<ApiResult<AssetVerification>> {
  return mockApiCall(() => { const r = appStore.verifyAsset(id, verifiedBy); if (!r) throw new Error('Not found'); return r; });
}
export async function deleteAsset(id: string): Promise<ApiResult<boolean>> {
  return mockApiCall(() => { if (!appStore.deleteAsset(id)) throw new Error('Not found'); return true; });
}