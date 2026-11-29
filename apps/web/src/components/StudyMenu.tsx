import Link from "next/link";

const ITEMS = [
  {
    slug: "relampago",
    title: "Diagnóstico relámpago",
    text: "5 preguntas, una por prueba: tu mapa de brechas y un primer estimado del Puntaje Global.",
  },
  {
    slug: "diaria",
    title: "Sesión diaria",
    text: "Repasos que estás por olvidar, práctica intercalada de tus puntos débiles y refuerzo de errores.",
  },
  {
    slug: "diagnostico",
    title: "Diagnóstico",
    text: "Preguntas de todas las pruebas con banco disponible para estimar tu punto de partida.",
  },
  {
    slug: "rescate",
    title: "Rescate antes del simulacro",
    text: "Unas 15 preguntas: lo que estás por olvidar y tus evidencias más débiles, las que más suben el puntaje.",
  },
  {
    slug: "simulacro",
    title: "Simulacro",
    text: "Con cronómetro y por niveles: de un cuarto del examen al examen completo en dos sesiones con pausa.",
  },
] as const;

export function StudyMenu({ basePath }: { basePath: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2" role="list">
      {ITEMS.map((i) => (
        <li key={i.slug}>
          <Link
            href={`${basePath}?modo=${i.slug}`}
            className="card block h-full transition-colors hover:border-primary"
          >
            <span className="block font-semibold text-primary">{i.title}</span>
            <span className="mt-1 block text-sm text-muted">{i.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
