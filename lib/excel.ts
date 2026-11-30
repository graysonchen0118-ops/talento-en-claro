// Lee un archivo .xlsx o .csv dentro del navegador: el archivo no sale de la computadora.
import { strFromU8, unzipSync } from "fflate";

const columna = (ref: string) => {
  let n = 0;
  for (const ch of ref.replace(/[0-9]/g, "")) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
};

function leerXlsx(buf: ArrayBuffer): string[][] {
  const z = unzipSync(new Uint8Array(buf));
  const xml = (ruta: string) => (z[ruta] ? new DOMParser().parseFromString(strFromU8(z[ruta]), "application/xml") : null);
  const textos = [...(xml("xl/sharedStrings.xml")?.getElementsByTagNameNS("*", "si") ?? [])].map((si) => [...si.getElementsByTagNameNS("*", "t")].map((t) => t.textContent ?? "").join(""));
  const hoja = Object.keys(z).filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0];
  const doc = hoja ? xml(hoja) : null;
  if (!doc) throw new Error("El archivo no tiene hojas que se puedan leer.");
  return [...doc.getElementsByTagNameNS("*", "row")].map((row) => {
    const fila: string[] = [];
    [...row.getElementsByTagNameNS("*", "c")].forEach((c, k) => {
      const ref = c.getAttribute("r");
      const i = ref ? columna(ref) : k;
      const tipo = c.getAttribute("t");
      const v = c.getElementsByTagNameNS("*", "v")[0]?.textContent ?? "";
      const t = [...c.getElementsByTagNameNS("*", "t")].map((x) => x.textContent ?? "").join("");
      fila[i] = tipo === "s" ? (textos[Number(v)] ?? "") : tipo === "inlineStr" ? t : v;
    });
    return Array.from(fila, (x) => (x ?? "").trim());
  });
}

function leerCsv(texto: string): string[][] {
  const limpio = texto.replace(/^﻿/, "");
  const primera = limpio.split(/\r?\n/)[0] ?? "";
  const sep = primera.split(";").length > primera.split(",").length ? ";" : ",";
  return limpio
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const out: string[] = [];
      let cur = "";
      let com = false;
      for (let i = 0; i < l.length; i++) {
        const ch = l[i];
        if (ch === '"') {
          if (com && l[i + 1] === '"') {
            cur += '"';
            i++;
          } else com = !com;
        } else if (ch === sep && !com) {
          out.push(cur.trim());
          cur = "";
        } else cur += ch;
      }
      out.push(cur.trim());
      return out;
    });
}

export async function leerTabla(nombre: string, buf: ArrayBuffer): Promise<string[][]> {
  if (/\.xlsx$/i.test(nombre)) {
    try {
      return leerXlsx(buf);
    } catch {
      throw new Error("No se pudo leer el archivo. Guárdelo de nuevo como .xlsx y vuelva a intentarlo.");
    }
  }
  if (/\.csv$/i.test(nombre)) {
    // Excel en español suele guardar el CSV en Windows-1252
    let texto = new TextDecoder("utf-8").decode(buf);
    if (texto.includes("�")) texto = new TextDecoder("windows-1252").decode(buf);
    return leerCsv(texto);
  }
  throw new Error("Use un archivo .xlsx o .csv.");
}
