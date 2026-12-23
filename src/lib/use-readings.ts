import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useApp } from "@/lib/app-context";
import { getServices } from "@/lib/services";
import type { NewReading, Reading } from "@/lib/types";

const key = (userId: string | undefined) => ["readings", userId ?? "none"] as const;

/** Reading history lives behind the browser session, so it is fetched client-side. */
export function useReadings() {
  const { session } = useApp();
  return useQuery({
    queryKey: key(session?.userId),
    queryFn: () => getServices().readings.list(session?.userId ?? ""),
    enabled: !!session,
  });
}

export function useSaveReading() {
  const { session } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reading: Omit<NewReading, "userId">): Promise<Reading> => {
      if (!session) throw new Error("Not signed in");
      return getServices().readings.create({ ...reading, userId: session.userId });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(session?.userId) }),
  });
}

export function useDeleteReading() {
  const { session } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      if (!session) throw new Error("Not signed in");
      await getServices().readings.remove(session.userId, id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(session?.userId) }),
  });
}

export function useClearReadings() {
  const { session } = useApp();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!session) throw new Error("Not signed in");
      await getServices().readings.clear(session.userId);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: key(session?.userId) }),
  });
}
