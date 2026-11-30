import { azar, mezclar } from "../azar";
import type { Persona } from "../tipos";
import { sinAcentos } from "../util";

export const ANTIGUEDADES = ["Menos de 1 año", "1 a 3 años", "Más de 3 años"];

const NOMBRES = ["Andrea", "Byron", "Carla", "Diego", "Elena", "Fabián", "Gabriela", "Hernán", "Inés", "Jefferson", "Karina", "Luis", "Mónica", "Néstor", "Olga", "Patricio", "Rocío", "Santiago", "Tatiana", "Vinicio", "Wendy", "Xavier", "Yolanda", "Édgar", "Belén", "Cristian", "Daniela", "Esteban", "Fernanda", "Galo", "Johanna", "Kléver", "Lorena", "Marco", "Nataly", "Óscar", "Paola", "René", "Silvia", "Wilson"];
const APELLIDOS = ["Guamán", "Quishpe", "Andrade", "Cevallos", "Toapanta", "Zambrano", "Morocho", "Paredes", "Chicaiza", "Villacís", "Loor", "Tipán", "Carrión", "Yépez", "Macías", "Sarango", "Proaño", "Intriago", "Caiza", "Bravo", "Ordóñez", "Pilataxi", "Vera", "Naranjo", "Chango", "Espinoza", "Jaramillo", "Simbaña", "Alcívar", "Salazar", "Criollo", "Benítez", "Moreira", "Lema", "Játiva", "Cabrera", "Ayala", "Burbano", "Rosero", "Pazmiño"];

export interface PlanArea {
  area: string;
  cargos: string[];
  /** personas por antigüedad */
  gente: [number, number, number];
}

export const PLAN_TEXTIL: PlanArea[] = [
  { area: "Producción", cargos: ["Operaria de confección", "Operario de telar", "Supervisor de línea", "Cortador"], gente: [7, 10, 13] },
  { area: "Ventas", cargos: ["Ejecutivo de cuentas", "Asistente de ventas", "Jefe de Ventas"], gente: [5, 8, 4] },
  { area: "Bodega", cargos: ["Auxiliar de bodega", "Despachador", "Coordinador de bodega"], gente: [3, 5, 5] },
  { area: "Administración", cargos: ["Asistente administrativa", "Recepcionista", "Coordinador de compras"], gente: [2, 2, 5] },
  { area: "Mantenimiento", cargos: ["Técnico mecánico", "Electricista industrial"], gente: [1, 1, 5] },
  { area: "Sistemas", cargos: ["Soporte técnico", "Analista de sistemas"], gente: [2, 4, 0] },
  { area: "Contabilidad", cargos: ["Asistente contable", "Contadora"], gente: [1, 0, 2] },
];

export const PLAN_ROSAS: PlanArea[] = [
  { area: "Cultivo", cargos: ["Trabajadora de cultivo", "Supervisor de bloque"], gente: [8, 9, 11] },
  { area: "Poscosecha", cargos: ["Clasificadora", "Bonchador", "Jefa de poscosecha"], gente: [5, 6, 5] },
  { area: "Riego y sanidad", cargos: ["Técnico de riego", "Fumigador"], gente: [1, 2, 5] },
  { area: "Exportaciones", cargos: ["Coordinadora de exportaciones", "Asistente de despacho"], gente: [2, 3, 1] },
  { area: "Oficina", cargos: ["Asistente administrativa", "Auxiliar contable"], gente: [0, 2, 2] },
];

export const PLAN_MUEBLES: PlanArea[] = [
  { area: "Taller", cargos: ["Carpintero", "Lijador", "Tapicero"], gente: [3, 5, 8] },
  { area: "Diseño", cargos: ["Diseñadora de interiores", "Dibujante"], gente: [1, 3, 1] },
  { area: "Local", cargos: ["Asesora de local", "Cajera"], gente: [2, 3, 1] },
  { area: "Entregas", cargos: ["Chofer", "Instalador"], gente: [1, 3, 2] },
];

export function generarPersonal(empresaId: string, dominio: string, plan: PlanArea[], semilla: number): Persona[] {
  const r = azar(semilla);
  const vistos = new Set<string>();
  const out: Persona[] = [];
  for (const a of plan) {
    a.gente.forEach((n, j) => {
      for (let k = 0; k < n; k++) {
        let nombre = "";
        do {
          nombre = `${NOMBRES[Math.floor(r() * NOMBRES.length)]} ${APELLIDOS[Math.floor(r() * APELLIDOS.length)]}`;
        } while (vistos.has(nombre));
        vistos.add(nombre);
        const jefe = a.cargos.length > 2 && j === 2 && k === 0;
        const cargo = jefe ? a.cargos[a.cargos.length - 1] : a.cargos[Math.floor(r() * Math.min(2, a.cargos.length))];
        out.push({
          id: "",
          empresaId,
          nombre,
          correo: `${sinAcentos(nombre).replace(/ñ/g, "n").replace(/\s+/g, ".")}@${dominio}`,
          cargo,
          area: a.area,
          antiguedad: ANTIGUEDADES[j],
        });
      }
    });
  }
  return mezclar(out, r).map((p, i) => ({ ...p, id: `${empresaId}-p${i + 1}` }));
}

export const PERSONAL: Persona[] = [
  ...generarPersonal("arupo", "arupotextil.example", PLAN_TEXTIL, 4107),
  ...generarPersonal("flor", "flordeparamo.example", PLAN_ROSAS, 2291),
  ...generarPersonal("nogal", "nogalycanelo.example", PLAN_MUEBLES, 8813),
];
