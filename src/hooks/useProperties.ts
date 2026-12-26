import { useQuery } from "@tanstack/react-query";
import { collection, doc as fsDoc, getDoc as fsGetDoc, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/integrations/firebase/client";
import type { PropertyRecord } from "@/lib/properties";

export const PROPERTIES_QUERY_KEY = ["properties"] as const;

export async function fetchAllProperties(): Promise<PropertyRecord[]> {
  if (!db) return [];
  try {
    const q = query(collection(db, "properties"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, "id">) }));
  } catch {
    // Fallback without orderBy if an index or field is absent
    const snap = await getDocs(collection(db, "properties"));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyRecord, "id">) }));
  }
}

export function useProperties() {
  return useQuery({
    queryKey: PROPERTIES_QUERY_KEY,
    queryFn: fetchAllProperties,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export async function fetchPropertyById(id: string): Promise<PropertyRecord | null> {
  if (!db || !id) return null;
  let snap = await fsGetDoc(fsDoc(db, "properties", id));
  if (!snap.exists() && id.includes("-")) {
    const suffixId = id.split("-").pop();
    if (suffixId) {
      snap = await fsGetDoc(fsDoc(db, "properties", suffixId));
    }
  }
  return snap.exists() ? { id: snap.id, ...(snap.data() as Omit<PropertyRecord, "id">) } : null;
}

export function useProperty(id: string | undefined) {
  const { data: allProperties = [], isLoading: allLoading } = useProperties();
  const cachedFromList = id
    ? allProperties.find((p) => p.id === id || (id.includes("-") && p.id === id.split("-").pop()))
    : undefined;

  const singleQuery = useQuery({
    queryKey: ["property", id],
    queryFn: () => fetchPropertyById(id!),
    enabled: Boolean(id) && !cachedFromList && !allLoading,
    staleTime: 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });

  return {
    property: cachedFromList ?? singleQuery.data ?? null,
    allProperties,
    isLoading: (allLoading && !cachedFromList) || singleQuery.isLoading,
    error: singleQuery.error,
  };
}
