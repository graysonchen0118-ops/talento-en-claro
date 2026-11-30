import { azar } from "../azar";
import type { Empresa, ModuloId, Pago, Plan } from "../tipos";
import { hoy, masDias, masMeses } from "../util";
import { PERSONAL } from "./personal";

export const SECTORES = ["Textil", "Florícola", "Banano", "Acuacultura", "Cacao", "Café", "Logística", "Salud", "Construcción", "Hotelería", "Lácteos", "Tecnología", "Supermercados", "Transporte", "Educación", "Panadería", "Farmacia", "Muebles"];

type Fila = [id: string, nombre: string, sector: string, ciudad: string, contacto: string, cargo: string, plan: Plan, vence: number, modulos: ModuloId[], personal: number, desde: number, suspendida?: boolean];

const C: ModuloId[] = ["clima"];
const S: ModuloId[] = ["seguridad"];
const CS: ModuloId[] = ["clima", "seguridad"];

// vence y desde van en días contados desde hoy
const FILAS: Fila[] = [
  ["arupo", "Arupo Textil", "Textil", "Atuntaqui", "Verónica Játiva", "Jefa de Talento Humano", "Anual", 214, CS, 0, -516],
  ["flor", "Flor de Páramo Rosas", "Florícola", "Cayambe", "Mauricio Lema", "Gerente de Talento Humano", "Anual", 96, S, 0, -269],
  ["nogal", "Muebles Nogal y Canelo", "Muebles", "Cuenca", "Pilar Ordóñez", "Administradora", "Mensual", -9, C, 0, -221],
  ["esteros", "Bananera Tres Esteros", "Banano", "Machala", "Jimmy Macías", "Jefe de Personal", "Anual", 131, CS, 412, -234],
  ["manglar", "Camaronera Manglar Quieto", "Acuacultura", "Durán", "Denisse Loor", "Coordinadora de Talento Humano", "Anual", 18, CS, 286, -347],
  ["sombra", "Cacao Sombra Alta", "Cacao", "Vinces", "Rosa Intriago", "Gerente administrativa", "Mensual", 12, C, 74, -140],
  ["niebla", "Café Niebla del Sur", "Café", "Loja", "Darío Sarango", "Administrador", "Mensual", 24, S, 38, -67],
  ["cruz", "Bodegas Cruz Andina", "Logística", "Quito", "Gina Simbaña", "Jefa de Talento Humano", "Anual", 302, CS, 158, -63],
  ["valle", "Clínica Valle Sereno", "Salud", "Cuenca", "Teresa Cabrera", "Directora de Talento Humano", "Anual", 175, CS, 231, -190],
  ["piedra", "Constructora Piedra Labrada", "Construcción", "Guayaquil", "Iván Alcívar", "Jefe de Personal", "Mensual", 6, C, 320, -97],
  ["balcon", "Hotel Balcón del Centro", "Hotelería", "Quito", "Ligia Paredes", "Gerente de Talento Humano", "Anual", 58, CS, 64, -307],
  ["pasto", "Lácteos Pasto Frío", "Lácteos", "Machachi", "Ramiro Caiza", "Administrador", "Mensual", -21, C, 92, -201],
  ["nube", "Nubeclara Software", "Tecnología", "Quito", "Sofía Villacís", "Líder de Talento Humano", "Anual", 247, CS, 47, -118],
  ["canasta", "Súper Canasta Vecina", "Supermercados", "Manta", "Walter Moreira", "Jefe de Talento Humano", "Anual", 89, C, 196, -276],
  ["paso", "Transportes Paso Lateral", "Transporte", "Riobamba", "Norma Chicaiza", "Jefa de Personal", "Mensual", 15, C, 118, -75],
  ["semilla", "Unidad Educativa Semilla Nueva", "Educación", "Ibarra", "Héctor Rosero", "Rector", "Anual", 268, S, 83, -97],
  ["masa", "Panificadora Masa Lenta", "Panadería", "Ambato", "Ximena Naranjo", "Administradora", "Mensual", 27, C, 56, -33],
  ["botica", "Farmacias Botica Serena", "Farmacia", "Portoviejo", "Carlos Bravo", "Jefe de Talento Humano", "Anual", 143, CS, 174, -222],
  ["cumbre", "Rosas Cumbre Rosada", "Florícola", "Latacunga", "Aída Toapanta", "Jefa de Personal", "Anual", -4, CS, 203, -369],
  ["hebra", "Tejidos Hebra Larga", "Textil", "Otavalo", "Segundo Lema", "Gerente", "Mensual", 20, S, 41, -10],
  ["mazorca", "Cacao Mazorca Viva", "Cacao", "Quevedo", "Leonor Vera", "Administradora", "Mensual", 9, C, 67, -51],
  ["plomada", "Constructora Nivel y Plomada", "Construcción", "Loja", "Freddy Jaramillo", "Jefe de Talento Humano", "Anual", 188, C, 145, -177],
  ["anden", "Logística Andén Siete", "Logística", "Guayaquil", "Maritza Zambrano", "Gerente de Talento Humano", "Anual", 327, CS, 262, -38],
  ["luz", "Centro Médico Luz Norte", "Salud", "Quito", "Augusto Proaño", "Director administrativo", "Mensual", 3, S, 88, -88],
  ["brisa", "Hotel Brisa Escondida", "Hotelería", "Salinas", "Nelly Suárez", "Administradora", "Mensual", -33, C, 52, -183, true],
  ["curva", "Transportes Curva Larga", "Transporte", "Santo Domingo", "Edison Yépez", "Jefe de Personal", "Anual", 110, C, 134, -255],
  ["trazo", "Trazo Fino Software", "Tecnología", "Cuenca", "Emilia Carrión", "Líder de Talento Humano", "Mensual", 22, CS, 29, -8],
  ["marea", "Camarones Marea Baja", "Acuacultura", "Machala", "Kenia Benítez", "Coordinadora de Talento Humano", "Anual", 201, S, 177, -164],
  ["patio", "Colegio Patio Grande", "Educación", "Guayaquil", "Bolívar Andrade", "Director", "Anual", 72, CS, 96, -293],
  ["nata", "Lácteos Nata Blanca", "Lácteos", "Cayambe", "Susana Pilataxi", "Administradora", "Mensual", 28, C, 44, -32],
  ["grano", "Café Grano Quieto", "Café", "Zaruma", "Orlando Ayala", "Gerente", "Mensual", -2, S, 33, -92],
  ["banco", "Muebles Banco Alto", "Muebles", "Quito", "Mirian Tipán", "Administradora", "Anual", 236, C, 61, -129],
];

export function empresasIniciales(): Empresa[] {
  const dia = hoy();
  const r = azar(1204);
  return FILAS.map(([id, nombre, sector, ciudad, contacto, cargo, plan, vence, modulos, personal, desde, suspendida], k) => {
    const hasta = masDias(dia, vence);
    const pagos: Pago[] = [];
    let fin = hasta;
    const tope = plan === "Anual" ? 2 : 4;
    for (let i = 0; i < tope; i++) {
      const inicio = masMeses(fin, plan === "Anual" ? -12 : -1);
      if (i > 0 && inicio < masDias(dia, desde - 10)) break;
      pagos.push({ id: `${id}-pg${i}`, fecha: masDias(inicio, -Math.floor(r() * 4)), plan, hasta: fin, referencia: `TRF ${4100 + k * 17 + i * 3}` });
      fin = inicio;
    }
    const propios = PERSONAL.filter((p) => p.empresaId === id).length;
    return { id, nombre, sector, ciudad, contacto: { nombre: contacto, cargo, foto: null }, plan, vence: hasta, suspendida: !!suspendida, modulos, personal: propios || personal, desde: masDias(dia, desde), pagos };
  });
}
