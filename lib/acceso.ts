// Cada lectura pasa por aquí con la empresa de la sesión. Si el dato es de otra empresa, no sale.
import type { Empresa, Encuesta, Persona } from "./tipos";
import { estadoLicencia } from "./util";

export interface Acceso<T> {
  ok: boolean;
  dato: T | null;
  motivo: string;
}

const negado = <T,>(motivo: string): Acceso<T> => ({ ok: false, dato: null, motivo });

export function pedirEncuesta(sesion: string, id: string, encuestas: Encuesta[]): Acceso<Encuesta> {
  const x = encuestas.find((e) => e.id === id);
  if (!x || x.empresaId !== sesion) return negado("No existe una encuesta con ese código en su empresa.");
  return { ok: true, dato: x, motivo: "" };
}

export function pedirEncuestas(sesion: string, encuestas: Encuesta[]): Encuesta[] {
  return encuestas.filter((e) => e.empresaId === sesion);
}

export function pedirPersonal(sesion: string, empresaId: string, personal: Persona[]): Acceso<Persona[]> {
  if (empresaId !== sesion) return negado("El personal de otra empresa no está disponible.");
  return { ok: true, dato: personal.filter((p) => p.empresaId === sesion), motivo: "" };
}

export function puedeAbrir(e: Empresa, modulo: string | null, dia: string): { ok: boolean; motivo: string } {
  const estado = estadoLicencia(e, dia);
  if (estado === "Vencida") return { ok: false, motivo: "La licencia está vencida. Renuévela para abrir encuestas nuevas." };
  if (estado === "Suspendida") return { ok: false, motivo: "La licencia está suspendida. Actívela para abrir encuestas nuevas." };
  if (modulo && !e.modulos.includes(modulo as never)) return { ok: false, motivo: "Ese módulo no está en la licencia de la empresa." };
  return { ok: true, motivo: "" };
}
