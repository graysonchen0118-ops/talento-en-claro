import type { Modulo } from "../tipos";

export const MODULOS: Modulo[] = [
  { id: "clima", nombre: "Clima y Cultura", corto: "Clima", texto: "Cómo se vive el trabajo cada día: liderazgo, comunicación, carga y reconocimiento.", disponible: true },
  { id: "seguridad", nombre: "Seguridad Psicológica", corto: "Seguridad", texto: "Si la gente se anima a hablar, a pedir ayuda y a avisar cuando algo salió mal.", disponible: true },
  { id: "desempeno", nombre: "Evaluación del Desempeño", corto: "Desempeño", texto: "Resultados y comportamientos de cada cargo, con evaluadores definidos.", disponible: false },
  { id: "competencias", nombre: "Competencias para Ascensos", corto: "Competencias", texto: "Qué tan lista está una persona para el cargo que sigue.", disponible: false },
  { id: "puestos", nombre: "Valoración de Puestos", corto: "Puestos", texto: "El peso de cada cargo según factores y puntos.", disponible: false },
  { id: "prestigio", nombre: "Índice de Prestigio", corto: "Prestigio", texto: "Cómo ven a la empresa quienes la miran desde fuera.", disponible: false },
];

export const modulo = (id: string) => MODULOS.find((m) => m.id === id)!;
