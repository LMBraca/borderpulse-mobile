import { useCallback, useSyncExternalStore } from "react";
import {
  getFavorites,
  toggleFavorite as storageToggle,
} from "@/lib/storage";

/*
 * One shared list of saved crossings for the whole app. Each screen used to keep its own copy, loaded
 * once, so a heart tapped on a card or a crossing page never reached the Saved tab (tabs stay mounted).
 * Every screen now subscribes to the same store and re-renders on any change.
 */
let ids: number[] = [];
let loaded = false;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

async function load() {
  ids = await getFavorites();
  loaded = true;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loading) loading = load();
  return () => {
    listeners.delete(listener);
  };
}

const getIds = () => ids;
const getLoaded = () => loaded;

export function useFavorites() {
  const favIds = useSyncExternalStore(subscribe, getIds, getIds);
  const isLoaded = useSyncExternalStore(subscribe, getLoaded, getLoaded);

  const refresh = useCallback(() => load(), []);

  const toggle = useCallback(async (crossingId: number) => {
    // Show the change at once, then confirm against storage
    ids = ids.includes(crossingId) ? ids.filter((x) => x !== crossingId) : [...ids, crossingId];
    emit();
    try {
      return await storageToggle(crossingId);
    } finally {
      await load();
    }
  }, []);

  const isFavorite = useCallback((crossingId: number) => favIds.includes(crossingId), [favIds]);

  return { favIds, loading: !isLoaded, refresh, toggle, isFavorite };
}
