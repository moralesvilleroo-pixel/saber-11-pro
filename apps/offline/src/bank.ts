import { bankFromLotes } from "@/lib/study/bankFromLotes";
import type { StudyQuestion } from "@/lib/study/types";
import taxonomy from "../../../docs/MBE_TAXONOMIA.json";

// Todo el banco va dentro de la app: así se estudia sin internet desde el primer día.
const lotes = import.meta.glob<unknown[]>("../../../banco/lotes/*.json", { eager: true, import: "default" });

let cache: StudyQuestion[] | null = null;

export function fullBank(): StudyQuestion[] {
  cache ??= bankFromLotes(
    Object.keys(lotes)
      .sort()
      .map((k) => lotes[k] ?? []),
    taxonomy,
  );
  return cache;
}
