import { azar, mezclar } from "../azar";
import type { Encuesta, Persona, Pregunta, Respuesta } from "../tipos";
import { hoy, masDias } from "../util";
import { CUESTIONARIOS } from "./cuestionarios";
import { PERSONAL } from "./personal";

/** quiénes no respondieron, por área y antigüedad, para que los grupos queden del tamaño indicado */
type Faltan = Record<string, [number, number, number]>;

const BASE: Record<string, number> = {
  Producción: 3.5, Ventas: 3.9, Bodega: 3.4, Administración: 4.0, Mantenimiento: 3.6, Sistemas: 4.1, Contabilidad: 2.3,
  Cultivo: 3.6, Poscosecha: 3.4, "Riego y sanidad": 3.8, Exportaciones: 4.1, Oficina: 3.2,
  Taller: 3.7, Diseño: 4.1, Local: 3.5, Entregas: 3.3,
};
const AJUSTE: Record<string, Record<string, number>> = {
  Contabilidad: { Liderazgo: -0.9, Comunicación: -0.4, "Carga de trabajo": -0.2, "Decir lo que pienso": -0.8, "Avisar errores": -0.7, Colaboración: 0.6 },
  Producción: { "Carga de trabajo": -0.6, Reconocimiento: -0.3, Colaboración: 0.4, "Avisar errores": -0.4 },
  Bodega: { "Carga de trabajo": -0.5, Comunicación: -0.5, Colaboración: -0.2, "Pedir ayuda": 0.4 },
  Ventas: { Reconocimiento: 0.4, Liderazgo: 0.2, "Proponer cambios": 0.4 },
  Administración: { Comunicación: 0.3 },
  Sistemas: { "Carga de trabajo": -0.7, Liderazgo: 0.3 },
  Poscosecha: { "Carga de trabajo": -0.8, "Avisar errores": -0.5 },
};

function responder(quienes: Persona[], preguntas: Pregunta[], comentarios: Record<string, string[]>, r: () => number, prefijo: string, corrimiento = 0): Respuesta[] {
  const usados: Record<string, number> = {};
  const res = quienes.map((p) => {
    const propio = (r() - 0.5) * 0.9;
    const valores = preguntas.map((q) => {
      const m = (BASE[p.area] ?? 3.6) + (AJUSTE[p.area]?.[q.dimension] ?? 0) + propio + (r() - 0.5) * 1.3 + corrimiento;
      return Math.max(1, Math.min(5, Math.round(m)));
    });
    const lista = comentarios[p.area] ?? [];
    const k = usados[p.area] ?? 0;
    const comentario = k < lista.length ? lista[k] : null;
    usados[p.area] = k + 1;
    return { area: p.area, antiguedad: p.antiguedad, valores, comentario };
  });
  // el orden de llegada se pierde a propósito
  return mezclar(res, r).map((x, i) => ({ ...x, id: `${prefijo}-${i + 1}` }));
}

function elegir(personas: Persona[], faltan: Faltan, r: () => number) {
  const quedan: Faltan = JSON.parse(JSON.stringify(faltan));
  const idx: Record<string, number> = { "Menos de 1 año": 0, "1 a 3 años": 1, "Más de 3 años": 2 };
  return mezclar(personas, r).filter((p) => {
    const f = quedan[p.area];
    if (f && f[idx[p.antiguedad]] > 0) {
      f[idx[p.antiguedad]] -= 1;
      return false;
    }
    return true;
  });
}

const COMENTARIOS_CLIMA: Record<string, string[]> = {
  Contabilidad: ["Mi jefe corrige los errores delante de todos. Por eso ya nadie avisa cuando algo sale mal."],
  Producción: ["El ventilador de la línea dos lleva meses dañado.", "Me gusta que ahora los turnos se publiquen con una semana de anticipación.", "Los viernes salimos tarde casi siempre y avisan a última hora."],
  Ventas: ["El reconocimiento del mes motiva, ojalá incluya también a quienes apoyan desde la oficina.", "Prometemos fechas de entrega que Bodega no conoce."],
  Bodega: ["Los pedidos urgentes llegan sin avisar y hay que parar todo.", "Entre compañeros nos ayudamos mucho."],
  Administración: ["Las reuniones cortas de los lunes ordenaron bastante la semana."],
  Sistemas: ["Siempre hay tres cosas urgentes al mismo tiempo."],
  Mantenimiento: ["Faltan repuestos básicos y eso retrasa todo."],
};
const COMENTARIOS_SEGURIDAD: Record<string, string[]> = {
  Producción: ["Si una prenda sale mal preferimos arreglarla en silencio.", "El supervisor nuevo sí escucha cuando se le avisa algo."],
  Ventas: ["Las ideas se oyen, pero casi nunca sabemos en qué quedaron."],
  Bodega: ["Aquí preguntar no es problema, siempre hay alguien que explica."],
  Contabilidad: ["Prefiero no opinar en las reuniones."],
  Administración: ["Sería bueno que las propuestas tengan una fecha de respuesta."],
};
const COMENTARIOS_ROSAS: Record<string, string[]> = {
  Cultivo: ["En temporada alta cuesta pedir permiso.", "La capacitación de seguridad ayudó mucho."],
  Poscosecha: ["En San Valentín nadie quiere avisar que algo salió mal.", "Los descansos cortos se respetan más que antes."],
  Exportaciones: ["Hay confianza para proponer cambios."],
  "Riego y sanidad": ["Nos gustaría que nos avisen antes cuando cambia el plan de riego."],
};

export function encuestasIniciales(): Encuesta[] {
  const dia = hoy();
  const de = (id: string) => PERSONAL.filter((p) => p.empresaId === id);
  const qc = CUESTIONARIOS[0].versiones[0].preguntas;
  const qs = CUESTIONARIOS[1].versiones[0].preguntas;
  const arupo = de("arupo");
  const flor = de("flor");
  const nogal = de("nogal");

  const r1 = azar(615);
  const a1 = elegir(arupo, { Producción: [1, 1, 1], Ventas: [0, 1, 1], Bodega: [1, 0, 0], Administración: [1, 0, 0] }, r1);
  const r0 = azar(902);
  const a0 = elegir(arupo, { Producción: [5, 2, 1], Ventas: [2, 1, 0], Bodega: [1, 1, 0], Administración: [1, 0, 0], Sistemas: [1, 0, 0] }, r0);
  const r2 = azar(331);
  const a2 = elegir(arupo, { Producción: [2, 3, 3], Ventas: [1, 2, 1], Bodega: [1, 1, 1], Administración: [0, 1, 1], Mantenimiento: [0, 0, 1], Contabilidad: [0, 0, 1] }, r2);
  const r3 = azar(77);
  const f1 = elegir(flor, { Cultivo: [1, 1, 2], Poscosecha: [1, 0, 1], Exportaciones: [0, 1, 0] }, r3);
  const r4 = azar(58);
  const n1 = elegir(nogal, { Taller: [1, 0, 1], Local: [0, 1, 0] }, r4);

  return [
    {
      id: "enc-101", empresaId: "arupo", modulo: "clima", cuestionarioId: "q-clima", version: 1, nombre: "Clima y Cultura 2026",
      inicio: masDias(dia, -34), cierre: masDias(dia, -13), estado: "Cerrada", invitados: arupo.length, usados: a1.map((p) => p.id),
      respuestas: responder(a1, qc, COMENTARIOS_CLIMA, r1, "a"), recordatorios: 2,
    },
    {
      id: "enc-102", empresaId: "arupo", modulo: "seguridad", cuestionarioId: "q-seguridad", version: 1, nombre: "Seguridad Psicológica 2026",
      inicio: masDias(dia, -6), cierre: masDias(dia, 8), estado: "Abierta", invitados: arupo.length, usados: a2.map((p) => p.id),
      respuestas: responder(a2, qs, COMENTARIOS_SEGURIDAD, r2, "b"), recordatorios: 1,
    },
    {
      id: "enc-088", empresaId: "arupo", modulo: "clima", cuestionarioId: "q-clima", version: 1, nombre: "Clima y Cultura 2025",
      inicio: masDias(dia, -399), cierre: masDias(dia, -378), estado: "Cerrada", invitados: arupo.length, usados: a0.map((p) => p.id),
      respuestas: responder(a0, qc, {}, r0, "c", -0.18), recordatorios: 3,
    },
    {
      id: "enc-214", empresaId: "flor", modulo: "seguridad", cuestionarioId: "q-seguridad", version: 1, nombre: "Seguridad Psicológica, poscosecha y campo",
      inicio: masDias(dia, -52), cierre: masDias(dia, -38), estado: "Cerrada", invitados: flor.length, usados: f1.map((p) => p.id),
      respuestas: responder(f1, qs, COMENTARIOS_ROSAS, r3, "d"), recordatorios: 1,
    },
    {
      id: "enc-305", empresaId: "nogal", modulo: "clima", cuestionarioId: "q-clima", version: 1, nombre: "Clima del taller y los locales",
      inicio: masDias(dia, -150), cierre: masDias(dia, -136), estado: "Cerrada", invitados: nogal.length, usados: n1.map((p) => p.id),
      respuestas: responder(n1, qc, {}, r4, "e"), recordatorios: 1,
    },
    {
      id: "enc-306", empresaId: "nogal", modulo: "clima", cuestionarioId: "q-clima", version: 1, nombre: "Clima de fin de año",
      inicio: dia, cierre: masDias(dia, 14), estado: "Borrador", invitados: nogal.length, usados: [], respuestas: [], recordatorios: 0,
    },
  ];
}
