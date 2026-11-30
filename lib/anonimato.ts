// Reglas de anonimato. Todo lo que se publica pasa por aquí, y el mismo archivo trae el intento
// de deducción: toma solo los números publicados y trata de despejar los que se ocultaron.

export const MINIMO = 5;

export type Nivel = "ninguna" | "basica" | "completa";

/** n personas y la suma de sus puntajes individuales (de 1 a 5) */
export interface Grupo {
  clave: string;
  n: number;
  suma: number;
}

export const media = (g: { n: number; suma: number }) => (g.n ? g.suma / g.n : 0);
export const r2 = (x: number) => Math.round(x * 100) / 100;
export const junta = (clave: string, gs: Grupo[]): Grupo => ({ clave, n: gs.reduce((s, g) => s + g.n, 0), suma: gs.reduce((s, g) => s + g.suma, 0) });

/** Grupos que no se muestran. En el nivel completo se suma otro grupo cuando uno solo se podría despejar restando. */
export function ocultas(grupos: Grupo[], nivel: Nivel): Set<string> {
  const fuera = new Set<string>();
  if (nivel === "ninguna") return fuera;
  const orden = grupos.filter((g) => g.n > 0).sort((a, b) => a.n - b.n || a.clave.localeCompare(b.clave));
  orden.filter((g) => g.n < MINIMO).forEach((g) => fuera.add(g.clave));
  if (nivel === "basica" || fuera.size === 0) return fuera;
  for (const g of orden) {
    const personas = orden.filter((x) => fuera.has(x.clave)).reduce((s, x) => s + x.n, 0);
    if (fuera.size >= 2 && personas >= MINIMO) break;
    fuera.add(g.clave);
  }
  return fuera;
}

export interface Resta {
  total: { n: number; media: number };
  quitadas: { clave: string; n: number; media: number }[];
  quedan: string[];
  restoN: number;
  restoMedia: number;
  /** true cuando lo que queda pertenece a un grupo más chico que el mínimo */
  descubre: boolean;
}

/** La cuenta que cualquiera puede hacer con los números en pantalla, redondeados a dos decimales. */
export function restar(grupos: Grupo[], nivel: Nivel): Resta {
  const conDatos = grupos.filter((g) => g.n > 0);
  const t = junta("Total", conDatos);
  const total = { n: t.n, media: r2(media(t)) };
  const fuera = ocultas(conDatos, nivel);
  const quitadas = conDatos.filter((g) => !fuera.has(g.clave)).map((g) => ({ clave: g.clave, n: g.n, media: r2(media(g)) }));
  const quedan = conDatos.filter((g) => fuera.has(g.clave)).map((g) => g.clave);
  const restoN = total.n - quitadas.reduce((s, g) => s + g.n, 0);
  const restoMedia = restoN > 0 ? (total.n * total.media - quitadas.reduce((s, g) => s + g.n * g.media, 0)) / restoN : 0;
  return { total, quitadas, quedan, restoN, restoMedia, descubre: restoN > 0 && restoN < MINIMO };
}

export interface Cruce {
  filas: string[];
  cols: string[];
  celdas: Grupo[][];
  filaTot: Grupo[];
  colTot: Grupo[];
  total: Grupo;
}

export interface Publicado {
  celda: boolean[][];
  fila: boolean[];
  col: boolean[];
  total: boolean;
}

export interface Hallazgo {
  filas: string[];
  cols: string[];
  n: number;
  media: number;
  /** ya estaba escrito en la tabla, no hizo falta calcular nada */
  aLaVista: boolean;
}

export function armarCruce(filas: string[], cols: string[], datos: { fila: string; col: string; puntaje: number }[]): Cruce {
  const celdas = filas.map((f) =>
    cols.map((c) => {
      const x = datos.filter((d) => d.fila === f && d.col === c);
      return { clave: `${f}|${c}`, n: x.length, suma: x.reduce((s, d) => s + d.puntaje, 0) };
    }),
  );
  const filaTot = filas.map((f, i) => junta(f, celdas[i]));
  const colTot = cols.map((c, j) => junta(c, celdas.map((r) => r[j])));
  return { filas, cols, celdas, filaTot, colTot, total: junta("Total", filaTot) };
}

const EPS = 1e-7;

/** Reduce las ecuaciones publicadas a su forma escalonada. Cada una lleva al final dos valores conocidos: personas y suma. */
function escalonar(ecs: number[][], nv: number): { fila: number[]; pivote: number }[] {
  const m = ecs.map((e) => [...e]);
  const out: { fila: number[]; pivote: number }[] = [];
  let r = 0;
  for (let c = 0; c < nv && r < m.length; c++) {
    let p = r;
    for (let i = r + 1; i < m.length; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < EPS) continue;
    [m[r], m[p]] = [m[p], m[r]];
    const div = m[r][c];
    for (let k = c; k < m[r].length; k++) m[r][k] /= div;
    for (let i = 0; i < m.length; i++) {
      if (i === r || Math.abs(m[i][c]) < EPS) continue;
      const f = m[i][c];
      for (let k = c; k < m[i].length; k++) m[i][k] -= f * m[r][k];
    }
    out.push({ fila: m[r], pivote: c });
    r++;
  }
  return out;
}

function despejar(base: { fila: number[]; pivote: number }[], objetivo: number[], nv: number): { n: number; suma: number } | null {
  const t = [...objetivo];
  let n = 0;
  let suma = 0;
  for (const { fila, pivote } of base) {
    const f = t[pivote];
    if (Math.abs(f) < EPS) continue;
    for (let k = 0; k < nv; k++) t[k] -= f * fila[k];
    n += f * fila[nv];
    suma += f * fila[nv + 1];
  }
  return t.every((x) => Math.abs(x) < EPS) ? { n: Math.round(n), suma } : null;
}

/**
 * Intenta despejar cada celda, cada total y cada combinación de celdas ocultas de una misma fila o
 * columna que sume menos personas que el mínimo. Usa únicamente lo publicado.
 */
export function deducir(c: Cruce, p: Publicado): Hallazgo[] {
  const C = c.cols.length;
  const nv = c.filas.length * C;
  const v = (i: number, j: number) => i * C + j;
  const ecs: number[][] = [];
  const ec = (idx: number[], g: Grupo) => {
    const e = new Array<number>(nv + 2).fill(0);
    idx.forEach((k) => (e[k] = 1));
    e[nv] = g.n;
    e[nv + 1] = r2(media(g)) * g.n;
    ecs.push(e);
  };
  c.filas.forEach((_, i) => c.cols.forEach((__, j) => p.celda[i][j] && ec([v(i, j)], c.celdas[i][j])));
  c.filas.forEach((_, i) => p.fila[i] && ec(c.cols.map((__, j) => v(i, j)), c.filaTot[i]));
  c.cols.forEach((_, j) => p.col[j] && ec(c.filas.map((__, i) => v(i, j)), c.colTot[j]));
  if (p.total) ec(Array.from({ length: nv }, (_, k) => k), c.total);
  const base = escalonar(ecs, nv);

  const hallazgos: Hallazgo[] = [];
  const vistos = new Set<string>();
  const probar = (pares: [number, number][], aLaVista: boolean) => {
    const llave = pares.map(([i, j]) => v(i, j)).sort((a, b) => a - b).join(",");
    if (vistos.has(llave)) return;
    vistos.add(llave);
    const obj = new Array<number>(nv).fill(0);
    pares.forEach(([i, j]) => (obj[v(i, j)] = 1));
    const s = despejar(base, obj, nv);
    if (!s || s.n <= 0 || s.n >= MINIMO) return;
    const filas = [...new Set(pares.map(([i]) => c.filas[i]))];
    const cols = [...new Set(pares.map(([, j]) => c.cols[j]))];
    hallazgos.push({ filas, cols: cols.length === C ? [] : cols, n: s.n, media: s.suma / s.n, aLaVista });
  };

  const lineas: [number, number][][] = [
    ...c.filas.map((_, i) => c.cols.map((__, j): [number, number] => [i, j])),
    ...c.cols.map((_, j) => c.filas.map((__, i): [number, number] => [i, j])),
  ];
  // primero celda por celda, luego los totales chicos y después las combinaciones
  c.filas.forEach((_, i) => c.cols.forEach((__, j) => c.celdas[i][j].n > 0 && c.celdas[i][j].n < MINIMO && probar([[i, j]], p.celda[i][j])));
  c.filas.forEach((_, i) => c.filaTot[i].n > 0 && c.filaTot[i].n < MINIMO && probar(lineas[i], p.fila[i]));
  for (const linea of lineas) {
    const oc = linea.filter(([i, j]) => !p.celda[i][j] && c.celdas[i][j].n > 0);
    for (let mask = 1; mask < 1 << oc.length; mask++) {
      const sub = oc.filter((_, k) => mask & (1 << k));
      if (sub.length < 2) continue;
      const n = sub.reduce((s, [i, j]) => s + c.celdas[i][j].n, 0);
      if (n < MINIMO) probar(sub, false);
    }
  }
  // una combinación que solo junta celdas ya descubiertas no agrega nada
  return hallazgos.filter(
    (h) => h.filas.length * Math.max(1, h.cols.length) === 1 || !hallazgos.some((x) => x !== h && x.n < h.n && x.filas.every((f) => h.filas.includes(f)) && h.cols.length > 0 && x.cols.length > 0 && x.cols.every((k) => h.cols.includes(k))),
  );
}

/** Decide qué casillas de la tabla cruzada se publican. */
export function publicar(c: Cruce, nivel: Nivel): Publicado {
  const filasFuera = ocultas(c.filaTot, nivel);
  const colsFuera = ocultas(c.colTot, nivel);
  const fila = c.filaTot.map((g) => !filasFuera.has(g.clave));
  const col = c.colTot.map((g) => !colsFuera.has(g.clave));
  const celda = c.celdas.map((r, i) => r.map((g, j) => (nivel === "ninguna" ? true : fila[i] && col[j] && (g.n === 0 || g.n >= MINIMO))));
  const p: Publicado = { celda, fila, col, total: nivel === "ninguna" || c.total.n >= MINIMO };
  if (nivel !== "completa") return p;

  const F = c.filas.length;
  const C = c.cols.length;
  const ocultarMenor = (linea: [number, number][]) => {
    const vis = linea.filter(([i, j]) => celda[i][j] && c.celdas[i][j].n > 0).sort((a, b) => c.celdas[a[0]][a[1]].n - c.celdas[b[0]][b[1]].n);
    if (!vis.length) return false;
    celda[vis[0][0]][vis[0][1]] = false;
    return true;
  };
  const enFila = (i: number) => Array.from({ length: C }, (_, j): [number, number] => [i, j]);
  const enCol = (j: number) => Array.from({ length: F }, (_, i): [number, number] => [i, j]);

  for (let vuelta = 0; vuelta < 80; vuelta++) {
    let cambio = false;
    const lineas = [...fila.map((ok, i) => (ok ? enFila(i) : null)), ...col.map((ok, j) => (ok ? enCol(j) : null))];
    for (const l of lineas) {
      if (!l) continue;
      const oc = l.filter(([i, j]) => !celda[i][j] && c.celdas[i][j].n > 0);
      const personas = oc.reduce((s, [i, j]) => s + c.celdas[i][j].n, 0);
      if (oc.length > 0 && (oc.length === 1 || personas < MINIMO)) cambio = ocultarMenor(l) || cambio;
    }
    if (cambio) continue;
    const fugas = deducir(c, p);
    if (!fugas.length) return p;
    const i = c.filas.indexOf(fugas[0].filas[0]);
    const j = fugas[0].cols.length ? c.cols.indexOf(fugas[0].cols[0]) : 0;
    if (!ocultarMenor(enFila(i)) && !ocultarMenor(enCol(j))) break;
  }
  // si algo todavía se puede despejar, la tabla cruzada no se publica y quedan solo los totales por área
  if (deducir(c, p).length) celda.forEach((r) => r.fill(false));
  return p;
}
