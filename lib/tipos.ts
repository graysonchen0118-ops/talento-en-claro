export type ModuloId = "clima" | "seguridad" | "desempeno" | "competencias" | "puestos" | "prestigio";

export interface Modulo {
  id: ModuloId;
  nombre: string;
  corto: string;
  texto: string;
  disponible: boolean;
}

export type Plan = "Mensual" | "Anual";
export type EstadoLicencia = "Activa" | "Por vencer" | "Vencida" | "Suspendida";

export interface Pago {
  id: string;
  fecha: string;
  plan: Plan;
  hasta: string;
  referencia: string;
}

export interface Contacto {
  nombre: string;
  cargo: string;
  foto: string | null;
}

export interface Empresa {
  id: string;
  nombre: string;
  sector: string;
  ciudad: string;
  contacto: Contacto;
  plan: Plan;
  vence: string;
  suspendida: boolean;
  modulos: ModuloId[];
  personal: number;
  desde: string;
  pagos: Pago[];
}

export interface Persona {
  id: string;
  empresaId: string;
  nombre: string;
  correo: string;
  cargo: string;
  area: string;
  antiguedad: string;
}

export interface Pregunta {
  id: string;
  texto: string;
  dimension: string;
  peso: number;
}

export interface VersionCuestionario {
  n: number;
  estado: "Borrador" | "Publicada";
  fecha: string;
  preguntas: Pregunta[];
}

export interface Cuestionario {
  id: string;
  modulo: ModuloId;
  nombre: string;
  escala: string[];
  versiones: VersionCuestionario[];
}

/** Una respuesta no guarda quién la dio: solo el área y la antigüedad, que la empresa necesita para comparar. */
export interface Respuesta {
  id: string;
  area: string;
  antiguedad: string;
  valores: number[];
  comentario: string | null;
}

export type EstadoEncuesta = "Borrador" | "Abierta" | "Cerrada";

export interface Encuesta {
  id: string;
  empresaId: string;
  modulo: ModuloId;
  cuestionarioId: string;
  version: number;
  nombre: string;
  inicio: string;
  cierre: string;
  estado: EstadoEncuesta;
  invitados: number;
  /** enlaces ya usados; vive aparte de las respuestas y no se cruza con ellas */
  usados: string[];
  respuestas: Respuesta[];
  recordatorios: number;
}

export interface Toast {
  id: number;
  texto: string;
  tono: "ok" | "info" | "alerta";
}
