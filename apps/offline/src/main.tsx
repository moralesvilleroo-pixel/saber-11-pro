import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DemoEvidenceInsights } from "@/components/EvidenceInsights";
import { ResetDemoButton } from "@/components/ResetDemoButton";
import { ReviewTray } from "@/components/ReviewTray";
import { SessionRunner } from "@/components/SessionRunner";
import { StudyMenu } from "@/components/StudyMenu";
import { ThemePicker } from "@/components/ThemePicker";
import { isQuickSlug, mockScaleFromParam, modeFromSlug, reviewSetFromSlug } from "@/lib/study/modes";
import { fullBank } from "./bank";
import "./styles.css";

/** Ruta actual a partir del hash: "#/estudiar?modo=diaria" -> { path: "/estudiar", params }. */
function readRoute(): { path: string; params: URLSearchParams } {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [path = "/", query = ""] = raw.split("?");
  return { path, params: new URLSearchParams(query) };
}

function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

function Home() {
  const bank = fullBank();
  const bySubject = new Map<string, number>();
  for (const q of bank) bySubject.set(q.subject, (bySubject.get(q.subject) ?? 0) + 1);
  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-bold">Estudia para el Saber 11</h1>
        <p className="mt-2 leading-relaxed">
          {bank.length} preguntas originales de las cinco pruebas, con explicación de cada opción. Funciona sin internet y
          tu progreso se guarda solo en este dispositivo.
        </p>
      </section>
      <StudyMenu basePath="/estudiar" />
      <ReviewTray basePath="/estudiar" scope="demo" />
      <DemoEvidenceInsights rescueHref="/estudiar?modo=rescate" />
      <section className="card text-sm">
        <p className="text-muted">
          Lectura Crítica {bySubject.get("LC") ?? 0} · Matemáticas {bySubject.get("MA") ?? 0} · Sociales{" "}
          {bySubject.get("SC") ?? 0} · Ciencias {bySubject.get("CN") ?? 0} · Inglés {bySubject.get("IN") ?? 0}
        </p>
        <div className="mt-4">
          <ResetDemoButton />
        </div>
      </section>
    </div>
  );
}

function Study({ params }: { params: URLSearchParams }) {
  const mode = modeFromSlug(params.get("modo") ?? undefined);
  if (!mode) {
    window.location.hash = "#/";
    return null;
  }
  const scale = mockScaleFromParam(params.get("escala") ?? undefined);
  const reviewSet = reviewSetFromSlug(params.get("modo") ?? undefined);
  return (
    <SessionRunner
      key={`${params.get("modo") ?? ""}-${scale ?? ""}`}
      mode={mode}
      quick={isQuickSlug(params.get("modo") ?? undefined)}
      {...(reviewSet ? { reviewSet } : {})}
      source={{ kind: "demo", bank: fullBank() }}
      profile={{ displayName: null, dailyStudyMinutes: 15, targetExamDate: null, targetGlobalScore: null }}
      {...(scale ? { mockScale: scale } : {})}
      homeHref="/"
    />
  );
}

function App() {
  const { path, params } = useRoute();
  return (
    <>
      <header className="site-chrome border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
        <nav className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <a href="#/" className="text-lg font-bold text-primary">
            Saber11 Pro
          </a>
          <ThemePicker />
        </nav>
      </header>
      <main id="contenido" className="mx-auto max-w-3xl px-4 py-6">
        {path === "/estudiar" ? <Study params={params} /> : <Home />}
      </main>
      <footer className="site-chrome mx-auto max-w-3xl px-4 pb-8 pt-4 text-sm text-muted">
        Proyecto educativo sin ánimo de lucro. Las preguntas son originales y no provienen de cuadernillos del Icfes. No
        está afiliado al Icfes.
      </footer>
    </>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
