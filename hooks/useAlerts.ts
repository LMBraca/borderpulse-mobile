import { useQuery } from "@tanstack/react-query";
import { getMyAlerts, type WaitAlert } from "@/lib/shared";
import { getSavedPushToken } from "@/lib/push";

export function usePushToken() {
  return useQuery<string | null>({
    queryKey: ["pushToken"],
    queryFn: getSavedPushToken,
    staleTime: Infinity,
  });
}

/** This phone's active alerts; empty until alerts have been turned on once. */
export function useMyAlerts() {
  const { data: token } = usePushToken();
  const query = useQuery<WaitAlert[]>({
    queryKey: ["alerts", token],
    queryFn: () => getMyAlerts(token!),
    enabled: !!token,
    staleTime: 60_000,
  });
  return { ...query, token: token ?? null };
}
