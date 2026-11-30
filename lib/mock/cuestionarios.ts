import type { Cuestionario, Pregunta } from "../tipos";

const ESCALA = ["Muy en desacuerdo", "En desacuerdo", "Ni sí ni no", "De acuerdo", "Muy de acuerdo"];

// Preguntas de ejemplo, escritas para este cuestionario y no tomadas de otro instrumento.
const CLIMA: Pregunta[] = [
  { id: "c1", dimension: "Liderazgo", peso: 3, texto: "Mi jefe corrige los errores en privado y con respeto." },
  { id: "c2", dimension: "Liderazgo", peso: 2, texto: "Cuando mi jefe cambia una prioridad, nos explica el motivo." },
  { id: "c3", dimension: "Comunicación", peso: 2, texto: "Me entero de los cambios por la empresa y no por los pasillos." },
  { id: "c4", dimension: "Comunicación", peso: 2, texto: "Las reuniones de mi área terminan con acuerdos claros." },
  { id: "c5", dimension: "Reconocimiento", peso: 2, texto: "Un buen trabajo se nota y se dice en mi área." },
  { id: "c6", dimension: "Reconocimiento", peso: 1, texto: "Los turnos y los permisos se reparten de manera pareja." },
  { id: "c7", dimension: "Carga de trabajo", peso: 2, texto: "Mi trabajo del día cabe en mi jornada." },
  { id: "c8", dimension: "Carga de trabajo", peso: 1, texto: "Cuando falta alguien, la tarea se reparte entre varios." },
  { id: "c9", dimension: "Colaboración", peso: 2, texto: "Las otras áreas responden a tiempo lo que les pedimos." },
  { id: "c10", dimension: "Colaboración", peso: 1, texto: "En mi equipo compartimos lo que sabemos." },
  { id: "c11", dimension: "Pertenencia", peso: 2, texto: "Le recomendaría trabajar aquí a alguien de mi familia." },
  { id: "c12", dimension: "Pertenencia", peso: 1, texto: "Me veo trabajando aquí dentro de dos años." },
];

const SEGURIDAD: Pregunta[] = [
  { id: "s1", dimension: "Decir lo que pienso", peso: 3, texto: "Si no estoy de acuerdo, lo digo en la reunión y no después." },
  { id: "s2", dimension: "Decir lo que pienso", peso: 2, texto: "Puedo darle una mala noticia a mi jefe sin temor." },
  { id: "s3", dimension: "Avisar errores", peso: 3, texto: "Cuando algo sale mal, avisamos antes de buscar un culpable." },
  { id: "s4", dimension: "Avisar errores", peso: 1, texto: "De un error salen cambios y no castigos." },
  { id: "s5", dimension: "Pedir ayuda", peso: 2, texto: "Preguntar algo básico en mi área no da vergüenza." },
  { id: "s6", dimension: "Pedir ayuda", peso: 1, texto: "Si me atraso, sé a quién pedirle una mano." },
  { id: "s7", dimension: "Proponer cambios", peso: 2, texto: "Las ideas de quienes recién llegan también se prueban." },
  { id: "s8", dimension: "Proponer cambios", peso: 1, texto: "Una propuesta recibe respuesta, aunque sea un no." },
];

export const CUESTIONARIOS: Cuestionario[] = [
  { id: "q-clima", modulo: "clima", nombre: "Clima y Cultura, cuestionario de ejemplo", escala: ESCALA, versiones: [{ n: 1, estado: "Publicada", fecha: "2025-10-06", preguntas: CLIMA }] },
  { id: "q-seguridad", modulo: "seguridad", nombre: "Seguridad Psicológica, cuestionario de ejemplo", escala: ESCALA, versiones: [{ n: 1, estado: "Publicada", fecha: "2026-08-17", preguntas: SEGURIDAD }] },
];
