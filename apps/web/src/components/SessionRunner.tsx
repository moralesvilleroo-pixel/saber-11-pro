"use client";
import {
  consistencyStreak,
  consistentDays,
  dayKey,
  MOCK_LEVELS,
  MOCK_SECONDS_PER_ITEM,
  mockLevelForScale,
  nextMockLevel,
  trailingErrorStreak,
  type AreaEstimate,
  type Confidence,
  type ConsistencyStreak,
  type FsrsCard,
  type MockLevel,
  type Rating,
} from "@icfes/core";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccountRepository } from "@/lib/study/accountRepository";
import { DemoRepository } from "@/lib/study/demoRepository";
import { EVIDENCES_PER_SUBJECT } from "@/lib/study/evidenceNames";
import { loadCycleDays, loadMockLevels, saveCycleDay, saveMockLevel } from "@/lib/study/habits";
import { loadMarks, toggleMark } from "@/lib/study/marks";
import type { ReviewSet } from "@/lib/study/modes";
import {
  estimateFromAttempts,
  fsrsFor,
  gradeAnswer,
  newId,
  planSession,
  recentErrorIds,
  rescueIds,
  reviewCard,
  snapshotFrom,
  type PlannedSession,
} from "@/lib/study/engine";
import type {
  AttemptRecord,
  OptionLabel,
  Progress,
  SessionRecord,
  StudyMode,
  StudyProfile,
  StudyQuestion,
  StudyRepository,
} from "@/lib/study/types";
import { browserSupabase } from "@/lib/supabase/client";
import { QuestionCard, SUBJECT_NAMES } from "./QuestionCard";
import { ScoreSummary } from "./ScoreSummary";
import { SessionReview, type SessionAnswer } from "./SessionReview";

export type RepositorySource = { kind: "demo"; bank: StudyQuestion[] } | { kind: "account"; userId: string };

const MODE_INFO: Record<StudyMode, { title: string; intro: string }> = {
  diagnostic: {
    title: "Diagnóstico",
    intro:
      "Responde sin consultar. Después de cada pregunta verás por qué cada opción es correcta o incorrecta. Al final tendrás un puntaje estimado por prueba.",
  },
  fsrs_daily: {
    title: "Sesión diaria",
    intro:
      "Mezcla repasos que estás por olvidar, práctica de tus evidencias más débiles y refuerzo de errores recientes. Tras cada respuesta, ajusta qué tan fácil te pareció.",
  },
  mock_exam: {
    title: "Simulacro",
    intro:
      "Como en el examen: con cronómetro y sin ver respuestas hasta el final. Puedes dejar preguntas sin responder.",
  },
};

const QUICK_INFO = {
  title: "Diagnóstico relámpago",
  intro:
    "Cinco preguntas, una por prueba. Al final verás un primer mapa de tus brechas y un estimado inicial de tu Puntaje Global.",
};

const REVIEW_INFO: Record<ReviewSet, { title: string; intro: string; empty: string }> = {
  marked: {
    title: "Preguntas marcadas",
    intro: "Las preguntas que marcaste con ☆ para revisar. Cuentan como repaso: FSRS-6 ajusta cuándo vuelves a verlas.",
    empty: "Todavía no tienes preguntas marcadas. Mientras estudias, toca ☆ Marcar (o la tecla M) en las que te dejen dudas.",
  },
  errors: {
    title: "Errores recientes",
    intro: "Las preguntas que fallaste en los últimos 14 días, la más reciente primero. Reinténtalas antes de que se te olviden.",
    empty: "No tienes errores en los últimos 14 días. ¡Buen trabajo!",
  },
  rescue: {
    title: "Sesión de rescate",
    intro:
      "Hazla antes de un simulacro: unas 15 preguntas con los repasos que estás por olvidar y tus evidencias más débiles, las que más suben el Puntaje Global.",
    empty: "Aún no hay nada que rescatar. Haz primero el diagnóstico o una sesión diaria.",
  },
};

const CONFIDENCE: { value: Confidence; label: string; key: string }[] = [
  { value: "sure", label: "Seguro", key: "z" },
  { value: "unsure", label: "Dudo", key: "x" },
  { value: "guess", label: "Adiviné", key: "c" },
];

/** Fallos seguidos que disparan la sugerencia de pausa o cambio de prueba. */
const STREAK_ALERT = 4;

const OPTION_KEYS: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };

/** No captura teclas mientras se escribe en un campo ni con modificadores (atajos del navegador). */
function ignoreKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return true;
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
}

const RATINGS: { value: Rating; label: string; hint: string }[] = [
  { value: 1, label: "Otra vez", hint: "Fallé o no la sabía" },
  { value: 2, label: "Difícil", hint: "Acerté con mucho esfuerzo" },
  { value: 3, label: "Bien", hint: "Acerté con un esfuerzo normal" },
  { value: 4, label: "Fácil", hint: "La resolví de inmediato" },
];

type Phase =
  | { name: "loading" }
  | { name: "error"; message: string }
  | { name: "intro" }
  | { name: "running" }
  | { name: "break"; until: number }
  | { name: "finished"; estimate: AreaEstimate };


const LEVEL_TEXT: Record<MockLevel, { slug: string; title: string; text: string }> = {
  1: { slug: "cuarto", title: "Nivel 1: un cuarto", text: "Una sola sesión, para tomar ritmo." },
  2: { slug: "media", title: "Nivel 2: la mitad", text: "Dos sesiones con una pausa de 5 minutos." },
  3: { slug: "completo", title: "Nivel 3: examen completo", text: "Dos sesiones con una pausa de 15 minutos, como el día del examen." },
};

/** Ruta de estudio que corresponde a cada inicio: cuenta, demo web o app sin conexión. */
function studyPathFor(homeHref: string): string {
  return homeHref === "/demo" ? "/demo/estudiar" : "/estudiar";
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function SessionRunner({
  mode,
  source,
  profile,
  mockScale,
  quick = false,
  reviewSet,
  homeHref,
}: {
  mode: StudyMode;
  source: RepositorySource;
  profile: StudyProfile;
  mockScale?: number;
  /** Diagnóstico relámpago: 5 preguntas, una por prueba. */
  quick?: boolean;
  /** Bandeja de repaso: marcadas o errores recientes. */
  reviewSet?: ReviewSet;
  homeHref: string;
}) {
  const repo: StudyRepository = useMemo(
    () =>
      source.kind === "demo" ? new DemoRepository(source.bank) : new AccountRepository(browserSupabase(), source.userId),
    // La fuente no cambia durante la sesion.
    [],
  );

  const [phase, setPhase] = useState<Phase>({ name: "loading" });
  const [plan, setPlan] = useState<PlannedSession | null>(null);
  const [bank, setBank] = useState<StudyQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<OptionLabel | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const markScope = source.kind === "demo" ? "demo" : source.userId;
  const [marks, setMarks] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [answers, setAnswers] = useState<SessionAnswer[]>([]);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [clock, setClock] = useState(0);
  const [streakDismissedAt, setStreakDismissedAt] = useState(-1);
  /** Parte (sesión) actual del simulacro. */
  const [part, setPart] = useState(0);
  const [mockLevels, setMockLevels] = useState<MockLevel[]>([]);
  const [habit, setHabit] = useState<ConsistencyStreak | null>(null);

  const progressRef = useRef<Progress | null>(null);
  const sessionRef = useRef<SessionRecord | null>(null);
  const shownAt = useRef(0);
  const deadline = useRef<number | null>(null);
  const finishing = useRef(false);
  const sessionAttempts = useRef<AttemptRecord[]>([]);
  const revealedAt = useRef<number | null>(null);
  const closing = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loadedBank = await repo.loadBank();
        const progress = await repo.loadProgress();
        if (cancelled) return;
        progressRef.current = progress;
        setBank(loadedBank);
        const now = Date.now();
        const currentMarks = loadMarks(markScope);
        setMarks(currentMarks);
        setMockLevels(loadMockLevels(markScope));
        const subset =
          reviewSet === "marked"
            ? currentMarks
            : reviewSet === "errors"
              ? recentErrorIds(progress.attempts, now)
              : reviewSet === "rescue"
                ? rescueIds(loadedBank, progress, profile, now, EVIDENCES_PER_SUBJECT)
                : null;
        setPlan(
          planSession(mode, loadedBank, progress, profile, now, {
            ...(mockScale ? { mockScale } : {}),
            ...(quick ? { quick } : {}),
            ...(subset ? { subset } : {}),
          }),
        );
        setPhase({ name: "intro" });
      } catch (e) {
        if (!cancelled) setPhase({ name: "error", message: e instanceof Error ? e.message : String(e) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [repo, mode, profile, mockScale, quick, reviewSet, markScope]);

  // Modo enfocado: mientras se responde se ocultan la barra superior, los enlaces y el pie de página.
  useEffect(() => {
    if (phase.name !== "running") return;
    const root = document.documentElement;
    root.dataset.focus = "on";
    return () => {
      delete root.dataset.focus;
    };
  }, [phase.name]);

  // Reloj de ritmo: cuánto lleva la pregunta actual.
  useEffect(() => {
    if (phase.name !== "running") return;
    const t = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [phase.name]);

  const fsrs = useMemo(() => fsrsFor(profile, Date.now()), [profile]);
  const current = plan?.items[index] ?? null;

  const commit = useCallback(
    async (
      q: StudyQuestion,
      choice: OptionLabel | null,
      rating: Rating | null,
      elapsedMs: number,
      conf: Confidence | null = null,
    ) => {
      const session = sessionRef.current;
      const progress = progressRef.current;
      if (!session || !progress) return;
      const now = Date.now();
      const graded = gradeAnswer(q, choice, elapsedMs, conf);
      // La confianza declarada pone tope a la calificación aunque el estudiante elija una más alta.
      const finalRating = Math.min(rating ?? graded.suggested, graded.maxRating) as Rating;
      const prev: FsrsCard | undefined = progress.cards[q.questionId];
      const res = reviewCard(fsrs, prev, finalRating, now);
      progress.cards[q.questionId] = res.card;
      const attempt: AttemptRecord = {
        id: newId(),
        sessionId: session.id,
        questionId: q.questionId,
        questionVersion: q.version,
        subject: q.subject,
        evidenceId: q.evidenceId,
        selected: choice,
        correct: graded.correct,
        rating: finalRating,
        responseTimeMs: elapsedMs,
        mode,
        answeredAt: now,
      };
      progress.attempts.push(attempt);
      sessionAttempts.current.push(attempt);
      const expectedTimeMs = (mode === "mock_exam" ? MOCK_SECONDS_PER_ITEM : q.estimatedTimeSeconds) * 1000;
      const marked = loadMarks(markScope).includes(q.questionId);
      setAnswers((a) => [
        ...a,
        {
          question: q,
          selected: choice,
          correct: graded.correct,
          confidence: conf,
          marked,
          responseTimeMs: elapsedMs,
          expectedTimeMs,
        },
      ]);
      await repo.recordAnswer(session, attempt, res.card, {
        retrievability: prev ? res.retrievabilityBefore : null,
        elapsedDays: res.elapsedDays,
        scheduledDays: res.scheduledDays,
      });
    },
    [fsrs, mode, repo, markScope],
  );

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    const session = sessionRef.current;
    const progress = progressRef.current;
    if (!session || !progress) return;
    session.endedAt = Date.now();
    const estimate =
      mode === "fsrs_daily"
        ? estimateFromAttempts(progress.attempts, bank)
        : estimateFromAttempts(sessionAttempts.current, bank);
    const source = mode === "diagnostic" ? "diagnostic" : mode === "mock_exam" ? "mock_exam" : "rolling";
    const detail = Object.fromEntries(
      Object.entries(estimate.bySubject).flatMap(([s, e]) =>
        e ? [[s, { theta: Number(e.theta.toFixed(3)), se: Number.isFinite(e.standardError) ? Number(e.standardError.toFixed(3)) : null, n: e.responses }]] : [],
      ),
    );
    setPhase({ name: "finished", estimate });
    const today = dayKey(session.endedAt);
    if (mode === "mock_exam" && plan) {
      const answered = sessionAttempts.current.filter((a) => a.selected !== null).length;
      if (answered * 2 >= plan.items.length) saveMockLevel(markScope, mockLevelForScale(mockScale ?? 1).level);
    }
    if (mode === "fsrs_daily") {
      if (!Object.values(progress.cards).some((c) => c.dueAt <= session.endedAt!)) saveCycleDay(markScope, today);
      setHabit(consistencyStreak([...consistentDays(progress.attempts), ...loadCycleDays(markScope)], today));
    }
    await repo.finishSession(session, snapshotFrom(estimate, source, session.endedAt), detail);
    const state = await repo.sync();
    if (repo.kind === "account") {
      setSyncNote(
        state.lastError
          ? `No se pudo guardar en tu cuenta (${state.lastError}). Quedó guardado en este dispositivo y se enviará cuando haya conexión.`
          : "Progreso guardado en tu cuenta.",
      );
    }
  }, [bank, mode, repo, plan, mockScale, markScope]);

  // Cronometro del simulacro
  useEffect(() => {
    if (phase.name !== "running" || deadline.current === null) return;
    const tick = () => {
      const left = ((deadline.current ?? 0) - Date.now()) / 1000;
      setRemaining(left);
      if (left <= 0) void closeMock();
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  });

  /** Fin de la sesión actual del simulacro: índice (excluido) de su última pregunta. */
  function partEnd(): number {
    return plan?.mockParts?.[part]?.end ?? plan?.items.length ?? 0;
  }

  /**
   * Cierra la sesión actual del simulacro (por tiempo o a pedido): la pregunta actual con lo marcado y las
   * restantes de esa sesión como omitidas. Si queda otra sesión, sigue la pausa controlada.
   */
  async function closeMock() {
    if (!plan || closing.current) return;
    closing.current = true;
    const end = partEnd();
    for (let i = index; i < end; i++) {
      const q = plan.items[i];
      if (q) await commit(q, i === index ? selected : null, null, i === index ? Date.now() - shownAt.current : 0);
    }
    if (end < plan.items.length) startBreak();
    else await finish();
  }

  function startBreak() {
    if (!plan) return;
    deadline.current = null;
    setRemaining(null);
    const seconds = plan.breakSeconds ?? 0;
    if (seconds <= 0) startPart(part + 1);
    else setPhase({ name: "break", until: Date.now() + seconds * 1000 });
  }

  function startPart(p: number) {
    const info = plan?.mockParts?.[p];
    if (!info) return;
    setPart(p);
    setIndex(info.start);
    setSelected(null);
    setConfidence(null);
    setRevealed(false);
    closing.current = false;
    shownAt.current = Date.now();
    deadline.current = Date.now() + info.timeLimitSeconds * 1000;
    setPhase({ name: "running" });
    window.scrollTo({ top: 0 });
  }

  // Pausa controlada entre las dos sesiones del simulacro: al terminar el tiempo empieza la segunda.
  useEffect(() => {
    if (phase.name !== "break") return;
    const tick = () => {
      setClock(Date.now());
      if (Date.now() >= phase.until) startPart(part + 1);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  });

  // Enviar lo pendiente al recuperar la conexion
  useEffect(() => {
    const onOnline = () => void repo.sync();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [repo]);

  // Atajos de teclado: A-D o 1-4 eligen opción; tras ver la respuesta, 1-4 califican en la sesión diaria;
  // Enter o flecha derecha avanzan (con la calificación sugerida en la sesión diaria).
  useEffect(() => {
    if (phase.name !== "running" || !current) return;
    const onKey = (e: KeyboardEvent) => {
      if (ignoreKey(e)) return;
      const key = e.key.toLowerCase();
      const advance = key === "enter" || key === "arrowright";
      if (key === "m") {
        e.preventDefault();
        onToggleMark();
        return;
      }
      if (!revealed) {
        const conf = selected ? CONFIDENCE.find((c) => c.key === key) : undefined;
        if (conf && mode !== "mock_exam") {
          e.preventDefault();
          reveal(conf.value);
          return;
        }
        const i = OPTION_KEYS[key];
        const option = i === undefined ? undefined : current.options[i];
        if (option) {
          e.preventDefault();
          onSelect(option.label);
        } else if (advance && mode === "mock_exam") {
          e.preventDefault();
          void next(null);
        }
        return;
      }
      if (mode === "fsrs_daily") {
        const rating = RATINGS.find((r) => String(r.value) === key);
        if (rating) {
          e.preventDefault();
          void next(rating.value);
        } else if (advance) {
          e.preventDefault();
          void next(gradeAnswer(current, selected, revealedAt.current ?? 0, confidence).suggested);
        }
      } else if (advance) {
        e.preventDefault();
        void next(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function start() {
    if (!plan) return;
    sessionRef.current = {
      id: newId(),
      mode,
      startedAt: Date.now(),
      endedAt: null,
      plannedItems: plan.items.length,
    };
    const first = plan.mockParts?.[0];
    setPart(0);
    deadline.current = first
      ? Date.now() + first.timeLimitSeconds * 1000
      : plan.timeLimitSeconds
        ? Date.now() + plan.timeLimitSeconds * 1000
        : null;
    shownAt.current = Date.now();
    setPhase({ name: "running" });
  }

  async function next(rating: Rating | null) {
    if (!plan || !current) return;
    const elapsed = Date.now() - shownAt.current;
    if (mode === "mock_exam") await commit(current, selected, null, elapsed);
    else await commit(current, selected, rating, revealedAt.current ?? elapsed, confidence);
    revealedAt.current = null;
    if (index + 1 >= plan.items.length) {
      await finish();
      return;
    }
    if (mode === "mock_exam" && index + 1 >= partEnd()) {
      startBreak();
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setConfidence(null);
    setRevealed(false);
    shownAt.current = Date.now();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /** Elegir opción. Fuera del simulacro, la solución se muestra después de declarar la confianza. */
  function onSelect(label: OptionLabel) {
    if (revealed) return;
    setSelected(label);
    if (mode !== "mock_exam") revealedAt.current = Date.now() - shownAt.current;
  }

  function reveal(conf: Confidence) {
    if (revealed || !selected) return;
    setConfidence(conf);
    setRevealed(true);
  }

  function onToggleMark() {
    if (!current) return;
    toggleMark(markScope, current.questionId);
    setMarks(loadMarks(markScope));
  }

  if (phase.name === "loading") {
    return <p className="text-muted">Cargando preguntas…</p>;
  }
  if (phase.name === "error") {
    return (
      <div className="card">
        <p className="font-semibold">No se pudieron cargar las preguntas.</p>
        <p className="mt-1 text-sm text-muted">{phase.message}</p>
        <Link href={homeHref} className="btn-secondary mt-4">
          Volver
        </Link>
      </div>
    );
  }

  const info = quick ? QUICK_INFO : reviewSet ? REVIEW_INFO[reviewSet] : MODE_INFO[mode];

  if (phase.name === "intro" && plan) {
    return (
      <div className="card">
        <h1 className="text-2xl font-bold">{info.title}</h1>
        <p className="mt-2 leading-relaxed">{info.intro}</p>
        <ul className="mt-4 space-y-1 text-sm text-muted" role="list">
          <li>{plan.items.length} preguntas</li>
          {plan.timeLimitSeconds !== null && <li>Tiempo: {formatClock(plan.timeLimitSeconds)}</li>}
          {plan.mockParts && plan.mockParts.length > 1 && (
            <li>
              {plan.mockParts.length} sesiones (
              {plan.mockParts.map((p) => `${p.end - p.start} preguntas en ${formatClock(p.timeLimitSeconds)}`).join(" y ")}
              ) con una pausa controlada de {Math.round((plan.breakSeconds ?? 0) / 60)} minutos
            </li>
          )}
          <li>
            Pruebas:{" "}
            {[...new Set(plan.items.map((q) => q.subject))].map((s) => SUBJECT_NAMES[s]).join(", ") || "ninguna"}
          </li>
        </ul>
        {plan.note && <p className="mt-4 rounded-lg bg-warn-bg p-3 text-sm text-warn">{plan.note}</p>}
        {mode === "mock_exam" && (
          <section className="mt-5" aria-labelledby="resistencia">
            <h2 id="resistencia" className="font-semibold">
              Resistencia progresiva
            </h2>
            <p className="mt-1 text-sm text-muted">Sube de nivel cuando completes el anterior respondiendo al menos la mitad.</p>
            <ul className="mt-2 space-y-2" role="list">
              {MOCK_LEVELS.map((l) => {
                const t = LEVEL_TEXT[l.level];
                const current = mockLevelForScale(mockScale ?? 1).level === l.level;
                const done = mockLevels.includes(l.level);
                const suggested = nextMockLevel(mockLevels) === l.level && !done;
                return (
                  <li key={l.level}>
                    <Link
                      href={`${studyPathFor(homeHref)}?modo=simulacro&escala=${t.slug}`}
                      aria-current={current ? "true" : undefined}
                      className={`block rounded-lg border p-3 text-sm transition-colors hover:border-primary ${
                        current ? "border-primary bg-surface-2" : "border-border"
                      }`}
                    >
                      <span className="font-semibold">
                        {done ? "✓ " : ""}
                        {t.title}
                      </span>
                      {suggested && <span className="ml-2 text-xs font-semibold text-ok">Sugerido</span>}
                      <span className="block text-muted">{t.text}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {reviewSet && plan.items.length === 0 && (
          <p className="mt-4 rounded-lg bg-surface-2 p-3 text-sm">{REVIEW_INFO[reviewSet].empty}</p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={start} disabled={plan.items.length === 0}>
            Empezar
          </button>
          <Link href={homeHref} className="btn-secondary">
            Volver
          </Link>
        </div>
      </div>
    );
  }

  if (phase.name === "break" && plan) {
    const left = Math.max(0, (phase.until - clock) / 1000);
    const done = plan.mockParts?.[part];
    const answeredInPart = done
      ? answers.slice(-(done.end - done.start)).filter((a) => a.selected !== null).length
      : 0;
    return (
      <div className="card text-center">
        <h1 className="text-2xl font-bold">Pausa controlada</h1>
        <p className="mt-2">
          Terminaste la sesión {part + 1}: respondiste {answeredInPart} de {done ? done.end - done.start : 0}.
        </p>
        <p className="mt-4 font-mono text-4xl" aria-live="polite">
          {formatClock(left)}
        </p>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Toma agua, estírate y mira lejos de la pantalla. Como en el examen, no puedes revisar tus respuestas hasta el
          final. Cuando acabe la pausa empieza la sesión {part + 2}.
        </p>
        <button type="button" className="btn-primary mt-5" onClick={() => startPart(part + 1)}>
          Empezar la sesión {part + 2} ahora
        </button>
      </div>
    );
  }

  if (phase.name === "finished") {
    const correct = answers.filter((a) => a.correct).length;
    return (
      <div className="space-y-4">
        <div className="card">
          <h1 className="text-2xl font-bold">Terminaste: {info.title.toLowerCase()}</h1>
          <p className="mt-2">
            Acertaste <strong>{correct}</strong> de {answers.length}.
          </p>
          {habit && habit.current > 0 && (
            <p className="mt-2 font-semibold text-ok">
              Racha de constancia: {habit.current} {habit.current === 1 ? "día" : "días"}
              {habit.doneToday ? " (hoy cumplido)" : ""}
            </p>
          )}
          {syncNote && <p className="mt-2 text-sm text-muted">{syncNote}</p>}
        </div>
        <ScoreSummary
          estimate={phase.estimate}
          title={
            quick
              ? "Tu mapa de brechas inicial"
              : mode === "fsrs_daily"
                ? "Tu estimación con todo lo que has respondido"
                : "Estimación de esta sesión"
          }
        />
        {quick && (
          <section className="card space-y-3">
            <p className="leading-relaxed">
              Con una pregunta por prueba este estimado es solo un punto de partida. El diagnóstico completo (45
              preguntas) y la sesión diaria afinan tu puntaje y te dicen qué estudiar primero.
            </p>
            <div className="flex flex-wrap gap-3">
              {repo.kind === "demo" && (
                <Link href="/registro" className="btn-primary">
                  Crear cuenta gratis
                </Link>
              )}
              <Link
                href={`${studyPathFor(homeHref)}?modo=diagnostico`}
                className={repo.kind === "demo" ? "btn-secondary" : "btn-primary"}
              >
                Hacer el diagnóstico completo
              </Link>
            </div>
          </section>
        )}
        <SessionReview answers={answers} isMock={mode === "mock_exam"} />
        <div className="flex flex-wrap gap-3">
          <Link href={homeHref} className="btn-primary">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  if (!plan || !current) return null;
  const graded = revealed ? gradeAnswer(current, selected, revealedAt.current ?? 0, confidence) : null;
  const isMarked = marks.includes(current.questionId);
  const expectedSeconds = mode === "mock_exam" ? MOCK_SECONDS_PER_ITEM : current.estimatedTimeSeconds;
  const spentSeconds = Math.max(0, ((revealed && revealedAt.current !== null ? shownAt.current + revealedAt.current : clock) - shownAt.current) / 1000);
  const streak = mode === "mock_exam" ? 0 : trailingErrorStreak(answers.map((a) => a.correct));
  const showStreak = streak >= STREAK_ALERT && answers.length - streakDismissedAt >= STREAK_ALERT;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-semibold">
          {info.title}
          {plan.mockParts && plan.mockParts.length > 1 ? ` · sesión ${part + 1} de ${plan.mockParts.length}` : ""}
        </span>
        <button
          type="button"
          onClick={onToggleMark}
          aria-pressed={isMarked}
          className={`ml-auto inline-flex min-h-9 items-center rounded-lg border px-3 text-sm ${
            isMarked ? "border-warn bg-warn-bg font-semibold text-warn" : "border-border hover:bg-surface-2"
          }`}
          title="Marcar para revisar después (tecla M)"
        >
          {isMarked ? "★ Marcada" : "☆ Marcar"}
        </button>
        {remaining !== null && (
          <span className={`font-mono text-base ${remaining < 300 ? "text-bad" : ""}`} aria-live="polite">
            ⏱ {formatClock(remaining)}
          </span>
        )}
      </div>
      <div className="h-1.5 rounded-full bg-surface-2" aria-hidden="true">
        <div
          className="h-1.5 rounded-full bg-primary transition-all"
          style={{ width: `${(index / plan.items.length) * 100}%` }}
        />
      </div>

      <p className="flex items-center justify-between text-xs text-muted" aria-hidden="true">
        <span className={spentSeconds > expectedSeconds * 1.5 ? "font-semibold text-warn" : ""}>
          Ritmo: {formatClock(spentSeconds)} de {formatClock(expectedSeconds)} sugeridos
        </span>
        {spentSeconds > expectedSeconds * 1.5 && <span className="text-warn">Si dudas, elige y sigue</span>}
      </p>

      {showStreak && (
        <div className="rounded-lg bg-warn-bg p-3 text-sm text-warn" role="status">
          <p className="font-semibold">Llevas {streak} fallos seguidos.</p>
          <p className="mt-1">El cansancio también cuenta. Toma una pausa de 2 minutos o cambia de prueba.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className="btn-secondary" onClick={() => setStreakDismissedAt(answers.length)}>
              Sigo
            </button>
            <Link href={homeHref} className="btn-secondary">
              Cambiar de prueba
            </Link>
          </div>
        </div>
      )}

      <QuestionCard
        question={current}
        index={index}
        total={plan.items.length}
        selected={selected}
        revealed={revealed}
        onSelect={onSelect}
      />

      {mode !== "mock_exam" && selected && !revealed && (
        <div className="card" aria-live="polite">
          <p className="font-semibold">¿Qué tan seguro estás de tu respuesta?</p>
          <p className="mt-1 text-sm text-muted">Sé honesto: si adivinaste, la verás de nuevo pronto.</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {CONFIDENCE.map((c) => (
              <button
                key={c.value}
                type="button"
                className={c.value === "sure" ? "btn-primary" : "btn-secondary"}
                onClick={() => reveal(c.value)}
              >
                {c.label}
                <kbd className="ml-2 hidden text-xs opacity-70 sm:inline">{c.key.toUpperCase()}</kbd>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="hidden text-xs text-muted sm:block">
        Teclado: A–D o 1–4 eligen la opción
        {mode !== "mock_exam" ? " · Z/X/C: Seguro, Dudo, Adiviné" : ""}
        {mode === "fsrs_daily" ? " · después, 1–4 califican" : ""} · Enter avanza · M marca
      </p>

      {mode === "mock_exam" && (
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={() => void next(null)}>
            {selected ? "Siguiente" : "Omitir"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => void closeMock()}>
            {partEnd() < plan.items.length ? `Terminar la sesión ${part + 1}` : "Terminar simulacro"}
          </button>
        </div>
      )}

      {revealed && graded && (
        <div className="card" aria-live="polite">
          <p className={`text-lg font-semibold ${graded.correct ? "text-ok" : "text-bad"}`}>
            {graded.correct ? "¡Correcto!" : "Incorrecto"}
          </p>
          {mode === "fsrs_daily" ? (
            <>
              <p className="mt-1 text-sm text-muted">
                ¿Qué tan difícil te pareció? Esto decide cuándo vuelves a verla. Te sugerimos la marcada.
              </p>
              {graded.correct && graded.maxRating < 4 && (
                <p className="mt-1 text-sm text-warn">
                  {confidence === "guess"
                    ? "Como adivinaste, cuenta como «Otra vez»: la repasarás pronto."
                    : "Como dudaste, cuenta como máximo «Difícil»."}
                </p>
              )}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RATINGS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => void next(r.value)}
                    disabled={r.value > graded.maxRating}
                    className={r.value === graded.suggested ? "btn-primary" : "btn-secondary"}
                    title={r.hint}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" className="btn-primary mt-3" onClick={() => void next(null)}>
              Siguiente
            </button>
          )}
        </div>
      )}
    </div>
  );
}
