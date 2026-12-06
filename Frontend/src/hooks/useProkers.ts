import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";

export interface ProkerApiItem {
  id: number | string;
  name: string;
  division: string;
  startDate: string;
  endDate: string;
  time?: string | null;
  description?: string | null;
  link?: string | null;
}

export interface Proker {
  id: string;
  name: string;
  division: string;
  startDate: Date;
  endDate: Date;
  startDateStr: string;
  endDateStr: string;
  time: string;
  description: string;
  link: string;
}

export const PROKERS_QUERY_KEY = ["prokers"] as const;

/**
 * Parses YYYY-MM-DD (or ISO string) into a local midnight Date without UTC shift.
 */
export function parseLocalDate(raw: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(raw ?? "").trim());
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const fallback = new Date(raw);
  return new Date(
    fallback.getFullYear(),
    fallback.getMonth(),
    fallback.getDate()
  );
}

export async function fetchProkersList(): Promise<Proker[]> {
  const response = await apiClient.get<ProkerApiItem[]>("/prokers");
  const items = Array.isArray(response.data) ? response.data : [];
  return items.map((p) => ({
    id: String(p.id),
    name: p.name,
    division: p.division,
    startDate: parseLocalDate(p.startDate),
    endDate: parseLocalDate(p.endDate),
    startDateStr: p.startDate,
    endDateStr: p.endDate,
    time: p.time || "",
    description: p.description || "",
    link: p.link || "",
  }));
}

export function useProkers() {
  return useQuery<Proker[]>({
    queryKey: PROKERS_QUERY_KEY,
    queryFn: fetchProkersList,
    staleTime: 2 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

export function useInvalidateProkers() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: PROKERS_QUERY_KEY });
}
