import type { Empresa, EstadoLicencia, Pregunta } from "./tipos";

export const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const dos = (n: number) => String(n).padStart(2, "0");
export const iso = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
export const hoy = () => iso(new Date());
export function masDias(base: string, dias: number) {
  const [a, m, d] = base.split("-").map(Number);
  return iso(new Date(a, m - 1, d + dias));
}
export function masMeses(base: string, meses: number) {
  const [a, m, d] = base.split("-").map(Number);
  const fin = new Date(a, m - 1 + meses + 1, 0).getDate();
  return iso(new Date(a, m - 1 + meses, Math.min(d, fin)));
}
export function diasEntre(a: string, b: string) {
  const f = (x: string) => {
    const [y, m, d] = x.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((f(b) - f(a)) / 86400000);
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export function fecha(x: string) {
  const [a, m, d] = x.split("-").map(Number);
  return `${d} ${MESES[m - 1]} ${a}`;
}

export const dec = (x: number, k = 2) => x.toFixed(k).replace(".", ",");
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
/** "Jefe de Ventas", "jefe ventas" y "JEFE  DE VENTAS" terminan en la misma llave */
export const llaveCargo = (s: string) =>
  sinAcentos(s)
    .replace(/[^a-z0-9ñ ]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !["de", "del", "la", "el", "los", "las", "en", "y"].includes(w))
    .join(" ");

/** días antes del vencimiento en que una licencia pasa a "Por vencer" */
export const AVISO = { Mensual: 7, Anual: 30 } as const;

export function estadoLicencia(e: Pick<Empresa, "vence" | "suspendida" | "plan">, dia: string): EstadoLicencia {
  if (e.suspendida) return "Suspendida";
  const d = diasEntre(dia, e.vence);
  if (d < 0) return "Vencida";
  return d <= AVISO[e.plan] ? "Por vencer" : "Activa";
}

/** Puntaje de una respuesta: promedio ponderado por el peso de cada pregunta. */
export function puntaje(valores: number[], preguntas: Pregunta[], dimension?: string) {
  let s = 0;
  let w = 0;
  preguntas.forEach((p, i) => {
    if (dimension && p.dimension !== dimension) return;
    s += valores[i] * p.peso;
    w += p.peso;
  });
  return w ? s / w : 0;
}

export const dimensiones = (ps: Pregunta[]) => [...new Set(ps.map((p) => p.dimension))];

const partes = (x: string) => {
  const [id, recorte] = x.split("?");
  return [id, recorte ? `${recorte}&` : ""];
};
export function foto(x: string, w: number, h: number) {
  const [id, recorte] = partes(x);
  return `https://images.unsplash.com/${id}?${recorte}w=${w}&h=${h}&fit=crop&q=78`;
}
export const cara = (id: string, s: number) => `https://images.unsplash.com/${id}?w=${s * 2}&h=${s * 2}&fit=facearea&facepad=2.6&q=78`;
