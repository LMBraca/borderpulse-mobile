import type {
  CrossingSummary,
  CrossingDetail,
  CrossingMapMarker,
  PredictionResponse,
} from "./types";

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
      throw new Error(`API error: ${res.status} ${res.statusText}`);
    }
    return res.json();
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
