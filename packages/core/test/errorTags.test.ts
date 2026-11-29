import { describe, expect, it } from "vitest";
import { classifyDistractor, ERROR_TAGS } from "../src/item-bank/errorTags.js";

describe("classifyDistractor", () => {
  it("clasifica diagnósticos reales del banco", () => {
    expect(classifyDistractor("MA", "Lee mal la tabla.")).toBe("grafica_tabla");
    expect(classifyDistractor("MA", "Divide entre el total de lectores.")).toBe("procedimiento");
    expect(classifyDistractor("LC", "Inventa un dato.")).toBe("dato_no_sustentado");
    expect(classifyDistractor("LC", "No universaliza la regla.")).toBe("salto_logico");
    expect(classifyDistractor("SC", "Invierte el efecto.")).toBe("salto_logico");
    expect(classifyDistractor("LC", "Ignora la lentitud del proceso.")).toBe("lectura_parcial");
    expect(classifyDistractor("IN", "Usa la preposición de puntos o direcciones exactas.")).toBe("gramatica");
    expect(classifyDistractor("SC", "Contradice el texto.")).toBe("interpretacion");
    expect(classifyDistractor("SC", "Confunde ramas del poder.")).toBe("confusion");
  });

  it("las reglas de procedimiento y gramática solo aplican a sus pruebas", () => {
    expect(classifyDistractor("LC", "Suma las ideas sin jerarquía.")).not.toBe("procedimiento");
    expect(classifyDistractor("MA", "Usa el área en vez del perímetro.")).toBe("procedimiento");
  });

  it("la clave no tiene etiqueta y todo diagnóstico tiene una etiqueta conocida", () => {
    expect(classifyDistractor("MA", null)).toBeNull();
    expect(classifyDistractor("MA", "  ")).toBeNull();
    const tag = classifyDistractor("CN", "Desconoce la neutralización.");
    expect(tag && ERROR_TAGS[tag]).toBeTruthy();
  });
});
