import type { SubjectCode } from "../schemas.js";

/**
 * Taxonomía de errores para los distractores (pedido de Osman, 2026-11-28). Cada distractor del banco trae
 * `distractor_diagnosis` (texto corto con el error típico); aquí se traduce a una etiqueta estable para
 * mostrarla al estudiante y agrupar sus fallos. Clasificación por reglas, sin datos nuevos en la base.
 */
export const ERROR_TAGS = {
  dato_no_sustentado: "Dato no sustentado",
  salto_logico: "Salto lógico",
  grafica_tabla: "Error de lectura de gráfica o tabla",
  procedimiento: "Fallo de procedimiento",
  lectura_parcial: "Lectura parcial o fuera de la pregunta",
  interpretacion: "Error de interpretación",
  gramatica: "Error de gramática o vocabulario",
  confusion: "Confusión de conceptos",
} as const;

export type ErrorTag = keyof typeof ERROR_TAGS;

const RULES: { tag: ErrorTag; subjects?: readonly SubjectCode[]; re: RegExp }[] = [
  {
    tag: "grafica_tabla",
    re: /\b(tabla|gr[aá]fic|eje|barra|escala|leyenda|columna|fila|curva|pendiente de la|lee mal|mapa|infograf|valor de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre))/i,
  },
  {
    tag: "procedimiento",
    subjects: ["MA", "CN"],
    re: /\b(suma|resta|multiplica|divide|calcul|opera|olvida|signo|porcentaje|f[oó]rmula|proporcional|redonde|despej|eleva|ra[ií]z|promedi|mediana|unidad|convierte|cuenta|duplica|mitad|doble|triple|cuadrado|per[ií]metro|[aá]rea|volumen|probabilidad|fracci|decimal|denominador|numerador|total)/i,
  },
  {
    tag: "gramatica",
    subjects: ["IN"],
    re: /(«|\b)(usa|uses|use)\b|\b(preposici|tiempo verbal|presente|pasado|futuro|plural|singular|art[ií]culo|auxiliar|verbo|pronombre|comparativ|superlativ|orden de|gerundio|infinitivo|participio|significa|vocabulario|palabra|falso amigo|traduc|sin[oó]nimo)/i,
  },
  {
    tag: "dato_no_sustentado",
    re: /\b(inventa|supone|asume|atribuye|agrega|a[nñ]ade|sin evidencia|sin datos|no est[aá] en el texto|no dice|falta de datos|imagina|presume|especula|da por hecho|afirma algo)/i,
  },
  {
    tag: "salto_logico",
    re: /\b(generaliza|universaliza|concluye|extrapola|invierte|causa|correlaci|deduce|exagera|absolut|siempre|nunca|todos|confunde causa|confunde correlaci|lleva al extremo|extremo)/i,
  },
  {
    tag: "lectura_parcial",
    re: /\b(ignora|no ve|no considera|omite|no tiene en cuenta|solo|se queda con|toma (la|el|una|un)|responde (sobre|otra)|no lee|pasa por alto|olvida la condici|no reconoce|elige (la|el|lo)|parte|literal)/i,
  },
  {
    tag: "interpretacion",
    re: /\b(contradice|opuest|contrari|interpreta mal|malinterpreta|relaciona mal|malentiende|entiende mal|sentido|tono|intenci[oó]n|iron[ií]a|met[aá]fora|literalmente|punto de vista|postura|tesis)/i,
  },
  {
    tag: "lectura_parcial",
    re: /\b(sin relaci[oó]n|al azar|irrelevante|repite|copia|no responde|se fija en)/i,
  },
  {
    tag: "confusion",
    re: /\b(confunde|mezcla|toma .* como|usa .* como|cree que|piensa que|atribuye a)/i,
  },
];

/** Etiqueta de error del distractor; null si es la clave o no hay diagnóstico. */
export function classifyDistractor(subject: SubjectCode, diagnosis: string | null | undefined): ErrorTag | null {
  const text = diagnosis?.trim();
  if (!text) return null;
  for (const r of RULES) if ((!r.subjects || r.subjects.includes(subject)) && r.re.test(text)) return r.tag;
  return "confusion";
}
