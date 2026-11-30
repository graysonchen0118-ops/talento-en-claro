"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount, softShadow } from "./kit";
import { candado, gente, luces, rotulo, suave, texSobre } from "./piezas";

interface Zona {
  nombre: string;
  n: number;
  x: number;
  z: number;
  w: number;
  d: number;
  color: string;
  protegida?: boolean;
}

// La empresa vista desde arriba, con un piso por área y la urna en el centro.
const ZONAS: Zona[] = [
  { nombre: "Producción", n: 27, x: -5.1, z: -1.5, w: 4.5, d: 4.7, color: "#0f6e6b" },
  { nombre: "Ventas", n: 15, x: 5.2, z: -2.35, w: 4.2, d: 3, color: "#4f7fa6" },
  { nombre: "Bodega", n: 12, x: 5.2, z: 1.25, w: 4.2, d: 3, color: "#d6a44a" },
  { nombre: "Administración", n: 8, x: 0.05, z: -3.05, w: 4.4, d: 1.7, color: "#7d5a86" },
  { nombre: "Mantenimiento", n: 7, x: -5.1, z: 2.75, w: 4.5, d: 2.2, color: "#8a9f57" },
  { nombre: "Sistemas", n: 6, x: -1.15, z: 2.9, w: 2.1, d: 1.9, color: "#3aa59b", protegida: true },
  { nombre: "Contabilidad", n: 3, x: 1.45, z: 2.9, w: 2.1, d: 1.9, color: "#d96b47", protegida: true },
];

export default function PlantaEscena() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, small, reduce } = st;
    const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
    luces(scene);

    const mundo = new THREE.Group();
    scene.add(mundo);

    const losa = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 9.4), new THREE.MeshLambertMaterial({ color: 0xfbfaf6 }));
    losa.position.y = -0.36;
    const canto = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.26, 9.6), new THREE.MeshLambertMaterial({ color: 0x14525a }));
    canto.position.y = -0.74;
    const sombra = softShadow(22, 14, 0.34);
    sombra.position.y = -1.5;
    mundo.add(sombra, canto, losa);

    const total = ZONAS.reduce((s, z) => s + z.n, 0);
    const pueblo = gente(total);
    const lugares: { x: number; z: number; zona: number; fase: number }[] = [];
    let i = 0;
    const escritorios = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.07, 0.26), new THREE.MeshLambertMaterial({ color: 0xe6ddcb }), total);
    escritorios.frustumCulled = false;
    const mm = new THREE.Matrix4();
    const domos: THREE.Group[] = [];
    ZONAS.forEach((z, k) => {
      const piso = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.14, z.d), new THREE.MeshLambertMaterial({ color: new THREE.Color(z.color).lerp(new THREE.Color(0xffffff), 0.66) }));
      piso.position.set(z.x, -0.04, z.z);
      const borde = new THREE.Mesh(new THREE.BoxGeometry(z.w, 0.2, 0.09), new THREE.MeshLambertMaterial({ color: z.color }));
      borde.position.set(z.x, 0, z.z + z.d / 2);
      mundo.add(piso, borde);
      const cols = Math.max(1, Math.round(Math.sqrt((z.n * z.w) / z.d)));
      const filas = Math.ceil(z.n / cols);
      for (let p = 0; p < z.n; p++) {
        const c = p % cols;
        const f = Math.floor(p / cols);
        const enFila = f === filas - 1 ? z.n - cols * (filas - 1) : cols;
        const x = z.x + (c - (enFila - 1) / 2) * Math.min(0.78, (z.w - 0.6) / cols);
        const zz = z.z + (f - (filas - 1) / 2) * Math.min(0.82, (z.d - 0.5) / filas);
        pueblo.poner(i, x, 0.03, zz);
        pueblo.pintar(i, z.color);
        mm.makeTranslation(x, 0.3, zz + 0.24);
        escritorios.setMatrixAt(i, mm);
        lugares.push({ x, z: zz, zona: k, fase: (i * 1.7) % 6 });
        i++;
      }
      const r = rotulo(z.nombre, 0.5, { border: z.color });
      r.position.set(z.x, z.protegida ? 2.05 : 1.35, z.z - z.d / 2 + (z.protegida ? 0.9 : 0.1));
      mundo.add(r);
      if (z.protegida) {
        const g = new THREE.Group();
        const domo = new THREE.Mesh(
          new THREE.SphereGeometry(1.18, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2),
          new THREE.MeshPhongMaterial({ color: 0xbfe3df, transparent: true, opacity: 0.36, shininess: 120, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide }),
        );
        const aro = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.04, 8, 40).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x14525a }));
        const cd = candado(0xd96b47, 0.9);
        cd.position.y = 1.32;
        domo.renderOrder = 3;
        g.add(domo, aro, cd);
        g.position.set(z.x, 0.05, z.z);
        mundo.add(g);
        domos.push(g);
      }
    });
    pueblo.listo();
    pueblo.listoColor();
    mundo.add(escritorios, pueblo.cuerpos, pueblo.cabezas);

    // urna de vidrio con los sobres ya mezclados
    const urna = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.24, 28), new THREE.MeshLambertMaterial({ color: 0x14525a }));
    base.position.y = 0.1;
    const vidrio = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 1.5), new THREE.MeshPhongMaterial({ color: 0xd8f0ec, transparent: true, opacity: 0.4, shininess: 140, specular: 0xffffff, depthWrite: false }));
    vidrio.position.y = 0.92;
    vidrio.renderOrder = 4;
    const tapa = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 1.66), new THREE.MeshLambertMaterial({ color: 0x0f6e6b }));
    tapa.position.y = 1.64;
    const ranura = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.14), new THREE.MeshBasicMaterial({ color: 0x0a2c30 }));
    ranura.position.y = 1.72;
    const texS = texSobre();
    const dentro = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.03, 0.33), new THREE.MeshLambertMaterial({ map: texS }), 30);
    const q = new THREE.Quaternion();
    const eu = new THREE.Euler();
    for (let k = 0; k < 30; k++) {
      eu.set(((k * 37) % 10) / 40, (k * 1.93) % 6.28, ((k * 13) % 10) / 40);
      q.setFromEuler(eu);
      mm.compose(new THREE.Vector3((((k * 29) % 17) / 17 - 0.5) * 0.8, 0.32 + (k / 30) * 0.85, (((k * 41) % 19) / 19 - 0.5) * 0.8), q, new THREE.Vector3(1, 1, 1));
      dentro.setMatrixAt(k, mm);
    }
    urna.add(base, dentro, vidrio, tapa, ranura);
    const ru = rotulo("Respuestas sin nombre", 0.56, { bg: "#14525a", color: "#ffffff" });
    ru.position.y = 2.75;
    urna.add(ru);
    urna.position.set(0.05, 0, -0.05);
    mundo.add(urna);

    // sobres que salen con el color del área y lo pierden en el camino
    const vuelos = Array.from({ length: small ? 6 : 11 }, (_, k) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.035, 0.33), new THREE.MeshLambertMaterial({ map: texS }));
      mundo.add(m);
      return { m, de: (k * 11) % total, t0: -k * 0.62, dura: 3.4 + (k % 4) * 0.4, n: k };
    });
    const blanco = new THREE.Color(0xffffff);
    const tinte = new THREE.Color();

    const puntero = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      puntero.x = (ev.clientX / window.innerWidth) * 2 - 1;
      puntero.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });

    let dist = 20;
    let angosto = false;
    const ajustar = (w: number, h: number) => {
      angosto = w < 1000;
      cam.aspect = w / h;
      cam.clearViewOffset();
      dist = angosto ? distanciaPara(cam, 21, 12.5) : distanciaPara(cam, 33, 16);
      if (!angosto) cam.setViewOffset(w, h, -w * 0.222, 0, w, h);
      else cam.setViewOffset(w, h, 0, -h * 0.18, w, h);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    const cur = { x: 0, y: 0, s: 0 };
    let ultimo = 0;
    st.loop((dt, t) => {
      cur.x = damp(cur.x, puntero.x, 2.4, dt);
      cur.y = damp(cur.y, puntero.y, 2.4, dt);
      cur.s = damp(cur.s, window.scrollY, 4, dt);
      const viaje = Math.min(cur.s / 700, 1);
      const ang = 0.4 + cur.x * 0.16 + viaje * 0.5;
      const alto = 0.72 + cur.y * 0.07 + viaje * 0.24;
      cam.position.set(Math.sin(ang) * Math.cos(alto) * dist, Math.sin(alto) * dist, Math.cos(ang) * Math.cos(alto) * dist);
      cam.lookAt(0, 0.1, 0);
      if (!reduce) mundo.position.y = Math.sin(t * 0.7) * 0.08;

      const reloj = reduce ? 1.2 : t;
      for (const v of vuelos) {
        const k = (reloj - v.t0) / v.dura;
        const ciclo = Math.floor(k);
        const p = k - ciclo;
        const o = lugares[(v.de + ciclo * 17) % total];
        const e = suave(p / 0.92);
        const x = o.x + (urna.position.x - o.x) * e;
        const z = o.z + (urna.position.z - o.z) * e;
        const y = 0.7 + Math.sin(e * Math.PI) * 2.6 + e * 0.95;
        v.m.position.set(x, p > 0.92 ? y - (p - 0.92) * 9 : y, z);
        v.m.rotation.set(e * Math.PI * 2, e * 4 + v.n, 0);
        v.m.visible = k > 0 && p < 0.97;
        tinte.set(ZONAS[o.zona].color).lerp(blanco, suave((p - 0.22) / 0.4));
        (v.m.material as THREE.MeshLambertMaterial).color.copy(tinte);
      }
      domos.forEach((g, k) => {
        g.children[2].rotation.y = Math.sin(t * 0.9 + k) * 0.5;
      });
      // pequeños saltos de la gente, a un ritmo tranquilo
      if (!reduce && t - ultimo > 0.06) {
        ultimo = t;
        lugares.forEach((l, k) => pueblo.poner(k, l.x, 0.03, l.z, Math.max(0, Math.sin(t * 1.3 + l.fase * 2.1) - 0.86) * 0.9));
        pueblo.listo();
      }
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="planta3d" aria-hidden="true" />;
}
