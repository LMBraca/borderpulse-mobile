import { useQuery } from "@tanstack/react-query";
import {
  getCrossings,
  getCrossing,
  getMapMarkers,
  getPredictions,
  getHistory,
  getLaneComparison,
  type CrossingSummary,
  type CrossingDetail,
  type CrossingMapMarker,
  type PredictionResponse,
  type HistoryResponse,
  type LaneComparisonResponse,
} from "@/lib/shared";

export function useCrossings() {
  return useQuery<CrossingSummary[]>({
    queryKey: ["crossings"],
    queryFn: getCrossings,
    refetchInterval: 60000,
    staleTime: 30000,
  });
}

export function useCrossing(id: number) {
  return useQuery<CrossingDetail>({
    queryKey: ["crossing", id],
    queryFn: () => getCrossing(id),
    enabled: id > 0,
    refetchInterval: 60000,
    staleTime: 30000,
  });
}

export function useMapMarkers() {
  return useQuery<CrossingMapMarker[]>({
    queryKey: ["mapMarkers"],
    queryFn: getMapMarkers,
    refetchInterval: 60000,
    staleTime: 30000,
  });
}

export function useHistory(crossingId: number, laneType: string) {
  return useQuery<HistoryResponse>({
    queryKey: ["history", crossingId, laneType],
    queryFn: () => getHistory(crossingId, laneType),
    enabled: crossingId > 0,
    staleTime: 60 * 60_000, // medians over weeks barely move within an hour
  });
}

export function useLaneComparison(crossingId: number) {
  return useQuery<LaneComparisonResponse>({
    queryKey: ["laneComparison", crossingId],
    queryFn: () => getLaneComparison(crossingId),
    enabled: crossingId > 0,
    staleTime: 60 * 60_000,
  });
}

export function usePredictions(
  crossingId: number,
  laneType: string,
  tz?: string
) {
  return useQuery<PredictionResponse>({
    queryKey: ["predictions", crossingId, laneType, tz],
    queryFn: () => getPredictions(crossingId, laneType, tz),
    enabled: crossingId > 0,
    staleTime: 300000,
  });
}
