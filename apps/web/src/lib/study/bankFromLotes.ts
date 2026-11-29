// Convierte lotes del banco (JSON) en preguntas de estudio. Sin APIs de servidor: lo usan la demo web
// y el cliente sin conexión de escritorio y Android (apps/offline).
import { questionFromRow, type EvidenceInfo } from "./mapping";
import type { StudyQuestion } from "./types";

interface LoteItem {
  id: string;
  subject: string;
  evidence_code: string;
  context_type: string;
  context: unknown;
  stem: string;
  options: { label: string; text: string; is_correct: boolean; explanation_feedback: string;
    distractor_diagnosis?: string;
  }[];
  estimated_irt: { a: number; b: number; c: number };
  estimated_time_seconds: number;
}

function evidenceIndex(taxonomy: TaxonomyLike): Map<string, EvidenceInfo> {
  const out = new Map<string, EvidenceInfo>();
  for (const subject of taxonomy.subjects) {
    for (const comp of subject.competencies) {
      for (const aff of comp.affirmations ?? []) {
        for (const ev of aff.evidences ?? []) out.set(ev.code, { code: ev.code, competencyCode: comp.code });
      }
    }
  }
  return out;
}

export interface TaxonomyLike {
  subjects: { competencies: { code: string; affirmations?: { evidences?: { code: string }[] }[] }[] }[];
}

/** Preguntas listas para estudiar a partir de los lotes del banco. */
export function bankFromLotes(lotes: readonly unknown[][], taxonomy: TaxonomyLike): StudyQuestion[] {
  const evidences = evidenceIndex(taxonomy);
  return (lotes.flat() as LoteItem[]).flatMap((it) => {
    const q = questionFromRow(
      {
        id: it.id,
        subject_id: it.subject,
        status: "qa_passed",
        context_type: it.context_type,
        context_content: it.context,
        stem: it.stem,
        options: it.options,
        irt_a: it.estimated_irt.a,
        irt_b: it.estimated_irt.b,
        irt_c: it.estimated_irt.c,
        estimated_time_seconds: it.estimated_time_seconds,
        version: 1,
      },
      evidences.get(it.evidence_code),
    );
    return q ? [q] : [];
  });
}
