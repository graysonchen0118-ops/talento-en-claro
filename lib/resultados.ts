import { armarCruce, media, type Grupo } from "./anonimato";
import { ANTIGUEDADES } from "./mock/personal";
import type { Cuestionario, Encuesta, Pregunta } from "./tipos";
import { dimensiones, puntaje } from "./util";

export interface Panorama {
  preguntas: Pregunta[];
  dims: string[];
  areas: string[];
  /** índice general por área */
  porArea: Grupo[];
  /** por dimensión: puntaje de toda la empresa y de cada área */
  porDim: Record<string, { general: number; areas: Record<string, number> }>;
  indice: number;
  n: number;
}

export const preguntasDe = (x: Encuesta, qs: Cuestionario[]) => qs.find((q) => q.id === x.cuestionarioId)?.versiones.find((v) => v.n === x.version)?.preguntas ?? [];

export function panorama(x: Encuesta, qs: Cuestionario[]): Panorama {
  const preguntas = preguntasDe(x, qs);
  const dims = dimensiones(preguntas);
  const areas = [...new Set(x.respuestas.map((r) => r.area))];
  const grupo = (area: string | null, dim?: string): Grupo => {
    const rs = area ? x.respuestas.filter((r) => r.area === area) : x.respuestas;
    return { clave: area ?? "Total", n: rs.length, suma: rs.reduce((s, r) => s + puntaje(r.valores, preguntas, dim), 0) };
  };
  const porArea = areas.map((a) => grupo(a)).sort((a, b) => b.n - a.n);
  const porDim: Panorama["porDim"] = {};
  dims.forEach((d) => {
    porDim[d] = { general: media(grupo(null, d)), areas: Object.fromEntries(areas.map((a) => [a, media(grupo(a, d))])) };
  });
  return { preguntas, dims, areas: porArea.map((g) => g.clave), porArea, porDim, indice: media(grupo(null)), n: x.respuestas.length };
}

export function cruceDe(x: Encuesta, p: Panorama) {
  return armarCruce(
    p.areas,
    ANTIGUEDADES,
    x.respuestas.map((r) => ({ fila: r.area, col: r.antiguedad, puntaje: puntaje(r.valores, p.preguntas) })),
  );
}
