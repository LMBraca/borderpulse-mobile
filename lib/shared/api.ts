import type {
  CrossingSummary,
  CrossingDetail,
  CrossingMapMarker,
  PredictionResponse,
} from "./types";
import type { HistoryResponse } from "./weekly";
import type { LaneComparisonResponse } from "./laneCompare";
import { ApiError, type AlertConfig, type AlertCreate, type WaitAlert } from "./alerts";

let API_BASE = "https://borderpulse-production.up.railway.app/api/v1";

const REQUEST_TIMEOUT_MS = 15_000;

export function setApiBase(url: string) {
  API_BASE = url;
}

export function getApiBase(): string {
  return API_BASE;
}

async function fetchApi<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new ApiError(res.status, `API error: ${res.status} ${res.statusText}`);
    }
    return res.json();
  } finally {
    clearTimeout(timeout);
  }
}

async function postApi<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new ApiError(res.status, `API error: ${res.status} ${res.statusText}`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

export async function getCrossings(): Promise<CrossingSummary[]> {
  return fetchApi<CrossingSummary[]>("/crossings");
}

export async function getCrossing(id: number): Promise<CrossingDetail> {
  return fetchApi<CrossingDetail>(`/crossings/${id}`);
}

export async function getMapMarkers(): Promise<CrossingMapMarker[]> {
  return fetchApi<CrossingMapMarker[]>("/crossings/map");
}

export async function getHistory(
  crossingId: number,
  laneType: string = "standard_vehicle"
): Promise<HistoryResponse> {
  const params = new URLSearchParams({ lane_type: laneType });
  return fetchApi<HistoryResponse>(`/crossings/${crossingId}/history?${params.toString()}`);
}

export async function getLaneComparison(crossingId: number): Promise<LaneComparisonResponse> {
  return fetchApi<LaneComparisonResponse>(`/crossings/${crossingId}/lane-comparison`);
}

export async function getPredictions(
  crossingId: number,
  laneType: string = "standard_vehicle",
  tz?: string
): Promise<PredictionResponse> {
  const params = new URLSearchParams({ lane_type: laneType });
  if (tz) params.set("tz", tz);
  return fetchApi<PredictionResponse>(
    `/predictions/${crossingId}?${params.toString()}`
  );
}

export async function getAlertConfig(): Promise<AlertConfig> {
  return fetchApi<AlertConfig>("/alerts/config");
}

export async function createAlert(body: AlertCreate): Promise<WaitAlert> {
  return postApi<WaitAlert>("/alerts", body);
}

/** owner = this device's Expo push token (app) or Web Push endpoint (browser) */
export async function getMyAlerts(owner: string): Promise<WaitAlert[]> {
  return postApi<WaitAlert[]>("/alerts/mine", { owner });
}

export async function deleteAlert(id: number, owner: string): Promise<void> {
  await postApi<void>(`/alerts/${id}/delete`, { owner });
}
