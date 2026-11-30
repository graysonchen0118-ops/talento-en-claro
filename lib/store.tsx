"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from "react";
import type { Cuestionario, Empresa, Encuesta, ModuloId, Persona, Plan, Pregunta, Respuesta, Toast } from "./tipos";
import { CUESTIONARIOS } from "./mock/cuestionarios";
import { empresasIniciales } from "./mock/empresas";
import { encuestasIniciales } from "./mock/encuestas";
import { PERSONAL } from "./mock/personal";
import { CONTACTOS } from "./fotos";
import { estadoLicencia, hoy, masMeses } from "./util";

interface Estado {
  listo: boolean;
  dia: string;
  sesion: string;
  empresas: Empresa[];
  personal: Persona[];
  cuestionarios: Cuestionario[];
  encuestas: Encuesta[];
  toasts: Toast[];
  seq: number;
}

export type Accion =
  | { t: "cargar"; e: Partial<Estado> }
  | { t: "sesion"; id: string }
  | { t: "empresa-guardar"; e: Empresa }
  | { t: "empresa-borrar"; id: string }
  | { t: "empresa-pago"; id: string; plan: Plan; referencia: string }
  | { t: "empresa-suspender"; id: string }
  | { t: "empresa-modulo"; id: string; modulo: ModuloId }
  | { t: "persona-guardar"; p: Persona }
  | { t: "persona-borrar"; id: string }
  | { t: "personal-importar"; empresaId: string; nuevas: Persona[]; cargos: Record<string, string> }
  | { t: "version-nueva"; id: string }
  | { t: "version-descartar"; id: string }
  | { t: "version-publicar"; id: string }
  | { t: "pregunta-guardar"; id: string; p: Pregunta }
  | { t: "pregunta-borrar"; id: string; preguntaId: string }
  | { t: "encuesta-crear"; e: Encuesta }
  | { t: "encuesta-abrir"; id: string }
  | { t: "encuesta-cerrar"; id: string }
  | { t: "encuesta-recordar"; id: string }
  | { t: "encuesta-borrar"; id: string }
  | { t: "encuesta-responder"; id: string; personaId: string; respuesta: Respuesta; lugar: number }
  | { t: "toast"; texto: string; tono: Toast["tono"] }
  | { t: "toast-fuera"; id: number };

const inicial: Estado = { listo: false, dia: "2026-12-01", sesion: "arupo", empresas: [], personal: [], cuestionarios: CUESTIONARIOS, encuestas: [], toasts: [], seq: 1 };

/** la última versión publicada es la que sale en una encuesta nueva */
export const publicada = (q: Cuestionario) => [...q.versiones].reverse().find((v) => v.estado === "Publicada")!;
export const borrador = (q: Cuestionario) => q.versiones.find((v) => v.estado === "Borrador") ?? null;

const contar = (empresas: Empresa[], personal: Persona[], id: string) => {
  const n = personal.filter((p) => p.empresaId === id).length;
  return empresas.map((e) => (e.id === id ? { ...e, personal: n } : e));
};

function reducir(e: Estado, a: Accion): Estado {
  const empresa = (id: string, f: (x: Empresa) => Empresa) => ({ ...e, empresas: e.empresas.map((x) => (x.id === id ? f(x) : x)) });
  const encuesta = (id: string, f: (x: Encuesta) => Encuesta) => ({ ...e, encuestas: e.encuestas.map((x) => (x.id === id ? f(x) : x)) });
  const cuest = (id: string, f: (x: Cuestionario) => Cuestionario) => ({ ...e, cuestionarios: e.cuestionarios.map((x) => (x.id === id ? f(x) : x)) });
  switch (a.t) {
    case "cargar":
      return { ...e, ...a.e };
    case "sesion":
      return { ...e, sesion: a.id };
    case "empresa-guardar": {
      const existe = e.empresas.some((x) => x.id === a.e.id);
      return { ...e, empresas: existe ? e.empresas.map((x) => (x.id === a.e.id ? a.e : x)) : [a.e, ...e.empresas] };
    }
    case "empresa-borrar":
      return { ...e, empresas: e.empresas.filter((x) => x.id !== a.id), encuestas: e.encuestas.filter((x) => x.empresaId !== a.id), personal: e.personal.filter((x) => x.empresaId !== a.id) };
    case "empresa-pago":
      return empresa(a.id, (x) => {
        // si sigue vigente se suma al final; si ya venció, cuenta desde hoy
        const base = x.vence >= e.dia ? x.vence : e.dia;
        const hasta = masMeses(base, a.plan === "Anual" ? 12 : 1);
        return { ...x, plan: a.plan, vence: hasta, suspendida: false, pagos: [{ id: `${x.id}-s${x.pagos.length}`, fecha: e.dia, plan: a.plan, hasta, referencia: a.referencia }, ...x.pagos] };
      });
    case "empresa-suspender":
      return empresa(a.id, (x) => ({ ...x, suspendida: !x.suspendida }));
    case "empresa-modulo":
      return empresa(a.id, (x) => ({ ...x, modulos: x.modulos.includes(a.modulo) ? x.modulos.filter((m) => m !== a.modulo) : [...x.modulos, a.modulo] }));
    case "persona-guardar": {
      const existe = e.personal.some((p) => p.id === a.p.id);
      const personal = existe ? e.personal.map((p) => (p.id === a.p.id ? a.p : p)) : [a.p, ...e.personal];
      return { ...e, personal, empresas: contar(e.empresas, personal, a.p.empresaId) };
    }
    case "persona-borrar": {
      const quien = e.personal.find((p) => p.id === a.id);
      const personal = e.personal.filter((p) => p.id !== a.id);
      return { ...e, personal, empresas: quien ? contar(e.empresas, personal, quien.empresaId) : e.empresas };
    }
    case "personal-importar": {
      const ajuste = (p: Persona) => (p.empresaId === a.empresaId && a.cargos[p.cargo] ? { ...p, cargo: a.cargos[p.cargo] } : p);
      const personal = [...a.nuevas.map(ajuste), ...e.personal.map(ajuste)];
      return { ...e, personal, empresas: contar(e.empresas, personal, a.empresaId) };
    }
    case "version-nueva":
      return cuest(a.id, (q) => {
        if (borrador(q)) return q;
        const ult = publicada(q);
        return { ...q, versiones: [...q.versiones, { n: Math.max(...q.versiones.map((v) => v.n)) + 1, estado: "Borrador", fecha: e.dia, preguntas: ult.preguntas.map((p) => ({ ...p })) }] };
      });
    case "version-descartar":
      return cuest(a.id, (q) => ({ ...q, versiones: q.versiones.filter((v) => v.estado !== "Borrador") }));
    case "version-publicar":
      return cuest(a.id, (q) => ({ ...q, versiones: q.versiones.map((v) => (v.estado === "Borrador" ? { ...v, estado: "Publicada", fecha: e.dia } : v)) }));
    case "pregunta-guardar":
      return cuest(a.id, (q) => ({
        ...q,
        versiones: q.versiones.map((v) => {
          if (v.estado !== "Borrador") return v;
          const existe = v.preguntas.some((p) => p.id === a.p.id);
          return { ...v, preguntas: existe ? v.preguntas.map((p) => (p.id === a.p.id ? a.p : p)) : [...v.preguntas, a.p] };
        }),
      }));
    case "pregunta-borrar":
      return cuest(a.id, (q) => ({ ...q, versiones: q.versiones.map((v) => (v.estado === "Borrador" ? { ...v, preguntas: v.preguntas.filter((p) => p.id !== a.preguntaId) } : v)) }));
    case "encuesta-crear":
      return { ...e, encuestas: [a.e, ...e.encuestas] };
    case "encuesta-abrir":
      return encuesta(a.id, (x) => {
        const q = e.cuestionarios.find((k) => k.id === x.cuestionarioId)!;
        return { ...x, estado: "Abierta", inicio: e.dia, version: publicada(q).n, invitados: e.personal.filter((p) => p.empresaId === x.empresaId).length };
      });
    case "encuesta-cerrar":
      return encuesta(a.id, (x) => ({ ...x, estado: "Cerrada", cierre: e.dia }));
    case "encuesta-recordar":
      return encuesta(a.id, (x) => ({ ...x, recordatorios: x.recordatorios + 1 }));
    case "encuesta-borrar":
      return { ...e, encuestas: e.encuestas.filter((x) => x.id !== a.id) };
    case "encuesta-responder":
      return encuesta(a.id, (x) => {
        if (x.estado !== "Abierta" || x.usados.includes(a.personaId)) return x;
        const respuestas = [...x.respuestas];
        respuestas.splice(Math.min(a.lugar, respuestas.length), 0, a.respuesta);
        return { ...x, usados: [...x.usados, a.personaId].sort(), respuestas };
      });
    case "toast":
      return { ...e, seq: e.seq + 1, toasts: [...e.toasts.slice(-2), { id: e.seq, texto: a.texto, tono: a.tono }] };
    case "toast-fuera":
      return { ...e, toasts: e.toasts.filter((x) => x.id !== a.id) };
  }
}

interface Ctx {
  e: Estado;
  empresa: Empresa | null;
  d: React.Dispatch<Accion>;
  aviso: (texto: string, tono?: Toast["tono"]) => void;
}

const Contexto = createContext<Ctx | null>(null);
const LLAVE = "talento-en-claro-v1";

export function Proveedor({ children }: { children: React.ReactNode }) {
  const [e, d] = useReducer(reducir, inicial);

  // Las fechas dependen del día de la visita, así que los datos se arman ya en el navegador.
  useEffect(() => {
    const id = setTimeout(() => {
      const dia = hoy();
      try {
        const g = JSON.parse(sessionStorage.getItem(LLAVE) ?? "null");
        if (g && g.dia === dia) {
          d({ t: "cargar", e: { ...g, listo: true } });
          return;
        }
      } catch {
        /* sin sesión guardada se empieza de cero */
      }
      const empresas = empresasIniciales().map((x) => ({ ...x, contacto: { ...x.contacto, foto: CONTACTOS[x.id] ?? null } }));
      d({ t: "cargar", e: { listo: true, dia, empresas, personal: PERSONAL, encuestas: encuestasIniciales() } });
    }, 550);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!e.listo) return;
    const { dia, sesion, empresas, personal, cuestionarios, encuestas } = e;
    try {
      sessionStorage.setItem(LLAVE, JSON.stringify({ dia, sesion, empresas, personal, cuestionarios, encuestas }));
    } catch {
      /* si no hay espacio, la sesión sigue en memoria */
    }
  }, [e]);

  const puestos = useRef(new Set<number>());
  useEffect(() => {
    e.toasts.forEach((x) => {
      if (puestos.current.has(x.id)) return;
      puestos.current.add(x.id);
      setTimeout(() => d({ t: "toast-fuera", id: x.id }), 4600);
    });
  }, [e.toasts]);

  const aviso = useCallback((texto: string, tono: Toast["tono"] = "ok") => d({ t: "toast", texto, tono }), []);
  const empresa = useMemo(() => e.empresas.find((x) => x.id === e.sesion) ?? null, [e.empresas, e.sesion]);
  const valor = useMemo(() => ({ e, empresa, d, aviso }), [e, empresa, aviso]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTalento() {
  const c = useContext(Contexto);
  if (!c) throw new Error("Falta el proveedor de datos");
  return c;
}

export const useEstadoLicencia = (x: Empresa | null) => {
  const { e } = useTalento();
  return x ? estadoLicencia(x, e.dia) : "Activa";
};
