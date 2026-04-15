import { useState, useEffect, useCallback } from "react";
import {
  getFavorites,
  isFavorite as checkIsFavorite,
  toggleFavorite as storageToggle,
} from "@/lib/storage";

export function useFavorites() {
  const [favIds, setFavIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const ids = await getFavorites();
    setFavIds(ids);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (crossingId: number) => {
      const nowFav = await storageToggle(crossingId);
      await refresh();
      return nowFav;
    },
    [refresh]
  );

  const isFavorite = useCallback(
    (crossingId: number) => favIds.includes(crossingId),
    [favIds]
  );

  return { favIds, loading, refresh, toggle, isFavorite };
}
