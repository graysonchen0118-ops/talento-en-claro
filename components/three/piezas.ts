import * as THREE from "three";
import { labelTexture } from "./kit";

/** rótulo siempre de frente a la cámara */
export function rotulo(texto: string, alto: number, o: { bg?: string; color?: string; border?: string; size?: number; ancho?: number } = {}) {
  const H = 96;
  const size = o.size ?? 44;
  const W = o.ancho ?? Math.max(180, Math.round(texto.length * size * 0.62 + 70));
  const map = labelTexture(texto, { bg: o.bg ?? "#ffffff", color: o.color ?? "#14323a", w: W, h: H, size, border: o.border });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }));
  s.scale.set((alto * W) / H, alto, 1);
  s.renderOrder = 5;
  return s;
}

/** cambia el texto de un rótulo ya creado */
export function reescribir(s: THREE.Sprite, texto: string, o: { bg?: string; color?: string; border?: string; size?: number } = {}) {
  const H = 96;
  const size = o.size ?? 44;
  const W = Math.max(180, Math.round(texto.length * size * 0.62 + 70));
  const mat = s.material as THREE.SpriteMaterial;
  mat.map?.dispose();
  mat.map = labelTexture(texto, { bg: o.bg ?? "#ffffff", color: o.color ?? "#14323a", w: W, h: H, size, border: o.border });
  mat.needsUpdate = true;
  s.scale.set((s.scale.y * W) / H, s.scale.y, 1);
}

const PIEL = [0xc98f6b, 0xb57a56, 0xd9a582, 0x9c6644];

/** un grupo de personas en dos llamadas de dibujo */
export function gente(n: number, escala = 1) {
  const cuerpos = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.13 * escala, 0.24 * escala, 3, 9), new THREE.MeshLambertMaterial(), n);
  const cabezas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115 * escala, 12, 9), new THREE.MeshLambertMaterial(), n);
  cuerpos.frustumCulled = false;
  cabezas.frustumCulled = false;
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const poner = (i: number, x: number, y: number, z: number, salto = 0) => {
    m.makeTranslation(x, y + 0.25 * escala + salto, z);
    cuerpos.setMatrixAt(i, m);
    m.makeTranslation(x, y + 0.62 * escala + salto, z);
    cabezas.setMatrixAt(i, m);
  };
  const pintar = (i: number, color: THREE.ColorRepresentation) => {
    cuerpos.setColorAt(i, c.set(color));
    cabezas.setColorAt(i, c.set(PIEL[(i * 7) % PIEL.length]));
  };
  const listo = () => {
    cuerpos.instanceMatrix.needsUpdate = true;
    cabezas.instanceMatrix.needsUpdate = true;
  };
  const listoColor = () => {
    if (cuerpos.instanceColor) cuerpos.instanceColor.needsUpdate = true;
    if (cabezas.instanceColor) cabezas.instanceColor.needsUpdate = true;
  };
  return { cuerpos, cabezas, poner, pintar, listo, listoColor };
}

export function candado(color: number, escala = 1) {
  const g = new THREE.Group();
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.18), new THREE.MeshPhongMaterial({ color, shininess: 60 }));
  const arco = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 18, Math.PI), new THREE.MeshPhongMaterial({ color: 0x8fa3a6, shininess: 90 }));
  arco.position.y = 0.17;
  const ojo = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 12).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  g.add(cuerpo, arco, ojo);
  g.scale.setScalar(escala);
  return g;
}

export function texSobre() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 168;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fffdf8";
  g.fillRect(0, 0, 256, 168);
  g.strokeStyle = "#cfc9ba";
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 164);
  g.beginPath();
  g.moveTo(4, 6);
  g.lineTo(128, 96);
  g.lineTo(252, 6);
  g.stroke();
  g.fillStyle = "#d96b47";
  g.beginPath();
  g.arc(128, 92, 17, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** hoja de evaluación con su escala de cinco puntos; marcadas = cuántas filas ya tienen respuesta */
export function texHoja(marcadas = 6, filas = 6) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 340;
  pintarHoja(c, marcadas, filas);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function pintarHoja(c: HTMLCanvasElement, marcadas: number, filas = 6) {
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 256, 340);
  g.strokeStyle = "#d5dedc";
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 253, 337);
  g.fillStyle = "#0f6e6b";
  g.fillRect(22, 24, 120, 14);
  g.fillStyle = "#c9d6d3";
  g.fillRect(22, 46, 180, 7);
  for (let i = 0; i < filas; i++) {
    const y = 84 + (i * 236) / filas;
    g.fillStyle = "#dbe4e2";
    g.fillRect(22, y - 8, 150 - ((i * 23) % 46), 7);
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.arc(34 + k * 34, y + 14, 8, 0, Math.PI * 2);
      const marca = i < marcadas && k === (i * 3 + 2) % 5;
      g.fillStyle = marca ? "#d96b47" : "#eef3f2";
      g.fill();
      g.strokeStyle = marca ? "#d96b47" : "#a9bdb9";
      g.lineWidth = 2;
      g.stroke();
    }
  }
}

export function luces(scene: THREE.Scene, fuerte = 2.1) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c9c4, 1.75));
  const sol = new THREE.DirectionalLight(0xfff1dd, fuerte);
  sol.position.set(5, 9, 6);
  scene.add(sol);
  return sol;
}

export const suave = (x: number) => {
  const k = Math.max(0, Math.min(1, x));
  return k * k * (3 - 2 * k);
};
