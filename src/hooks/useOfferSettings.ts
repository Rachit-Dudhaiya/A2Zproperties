import { useQuery } from "@tanstack/react-query";
import { doc as fsDoc, getDoc as fsGetDoc } from "firebase/firestore";
import { db } from "@/integrations/firebase/client";
import {
  DEFAULT_OFFER_SETTINGS,
  OFFER_SETTINGS_COLLECTION,
  OFFER_SETTINGS_DOC_ID,
  normalizeOfferSettings,
  type OfferSettings,
} from "@/lib/offers";

export const OFFER_SETTINGS_QUERY_KEY = ["offer_settings"] as const;

export async function fetchOfferSettings(): Promise<OfferSettings> {
  if (!db) return DEFAULT_OFFER_SETTINGS;
  try {
    const snap = await fsGetDoc(fsDoc(db, OFFER_SETTINGS_COLLECTION, OFFER_SETTINGS_DOC_ID));
    if (!snap.exists()) return DEFAULT_OFFER_SETTINGS;
    return normalizeOfferSettings(snap.data() as Partial<OfferSettings>);
  } catch (err) {
    console.warn("Using default offer settings:", err);
    return DEFAULT_OFFER_SETTINGS;
  }
}

export function useOfferSettings() {
  return useQuery({
    queryKey: OFFER_SETTINGS_QUERY_KEY,
    queryFn: fetchOfferSettings,
    initialData: DEFAULT_OFFER_SETTINGS,
    initialDataUpdatedAt: 0,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });
}
