// Nombres de las evidencias MBE y cuantas tiene cada prueba, para mostrar la evolucion por evidencia.
import type { SubjectCode } from "@icfes/core";
import taxonomy from "../../../../../docs/MBE_TAXONOMIA.json";

interface Tax {
  subjects: {
    code: string;
    competencies: { affirmations?: { evidences?: { code: string; statement: string }[] }[] }[];
  }[];
}

const names: Record<string, string> = {};
const perSubject: Partial<Record<SubjectCode, number>> = {};
for (const s of (taxonomy as Tax).subjects) {
  let n = 0;
  for (const c of s.competencies) {
    for (const a of c.affirmations ?? []) {
      for (const e of a.evidences ?? []) {
        names[e.code] = e.statement;
        n++;
      }
    }
  }
  perSubject[s.code as SubjectCode] = n;
}

export const EVIDENCE_NAMES: Readonly<Record<string, string>> = names;
export const EVIDENCES_PER_SUBJECT: Readonly<Partial<Record<SubjectCode, number>>> = perSubject;
