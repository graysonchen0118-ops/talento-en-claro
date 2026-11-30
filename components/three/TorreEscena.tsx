"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount, softShadow } from "./kit";
import { candado, luces, rotulo } from "./piezas";

export interface Bloque {
  clave: string;
  n: number;
  valor: string;
  color: string;
  oculta: boolean;
}

interface Props {
  bloques: Bloque[];
  /** quita los bloques publicados, uno por uno */
  restando: boolean;
  descubre: boolean;
  /** lo que se lee en el bloque que queda */
  resto: string;
}

/** El total de la empresa como una torre. Al restar, las áreas publicadas salen y se ve qué queda abajo. */
export default function TorreEscena(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef(props);
  vivo.current = props;
  const forma = props.bloques.map((b) => `${b.clave}:${b.n}:${b.valor}:${b.oculta}`).join("|") + props.resto + props.descubre;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, reduce } = st;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    luces(scene, 2.3);
    const mundo = new THREE.Group();
    scene.add(mundo);

    // las ocultas van abajo: al retirar el resto quedan apoyadas en la base
    const orden = [...vivo.current.bloques].sort((a, b) => Number(b.oculta) - Number(a.oculta) || a.n - b.n);
    const alto = (n: number) => 0.5 + n * 0.048;
    const H = orden.reduce((s, b) => s + alto(b.n) + 0.05, 0);
    const L = 2.3;

    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 0.3, 40), new THREE.MeshLambertMaterial({ color: 0x14525a }));
    base.position.y = -0.15;
    const piso = softShadow(8.5, 8.5, 0.32);
    piso.position.y = -0.34;
    mundo.add(piso, base);

    let y = 0;
    const piezas = orden.map((b, i) => {
      const h = alto(b.n);
      const g = new THREE.Group();
      const color = new THREE.Color(b.color);
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(L, h, L), new THREE.MeshPhongMaterial({ color, shininess: 35 }));
      g.add(cuerpo);
      g.position.y = y + h / 2;
      const y0 = y + h / 2;
      y += h + 0.05;
      mundo.add(g);
      const etq = rotulo(b.oculta ? `${b.clave}` : `${b.clave}  ${b.valor}`, 0.46, { border: b.color, size: 42 });
      etq.position.set(L / 2 + 0.25 + etq.scale.x / 2, 0, L / 2);
      g.add(etq);
      return { b, g, h, y0, i, cuerpo, etq, x: 0, caja: null as THREE.Mesh | null };
    });

    // una sola tapa cubre todo lo protegido: con dos áreas adentro no hay cómo separarlas
    const oc = piezas.filter((p) => p.b.oculta);
    const altoOc = oc.reduce((s, p) => s + p.h + 0.05, 0);
    let tapa: THREE.Group | null = null;
    let aviso: THREE.Sprite | null = null;
    if (oc.length) {
      tapa = new THREE.Group();
      const caja = new THREE.Mesh(new THREE.BoxGeometry(L + 0.26, altoOc + 0.12, L + 0.26), new THREE.MeshPhongMaterial({ color: 0x1b4a52, transparent: true, opacity: 0.93, shininess: 80, specular: 0x88aaa6 }));
      const cd = candado(0xd96b47, Math.min(1.5, altoOc * 1.3));
      cd.position.set(0, 0, L / 2 + 0.24);
      tapa.add(caja, cd);
      tapa.position.y = altoOc / 2;
      mundo.add(tapa);
      aviso = rotulo(vivo.current.resto, 0.62, vivo.current.descubre ? { bg: "#c2414b", color: "#ffffff" } : { bg: "#0f6e6b", color: "#ffffff" });
      aviso.position.set(0, altoOc + 1.25, 0.4);
      (aviso.material as THREE.SpriteMaterial).opacity = 0;
      mundo.add(aviso);
    }

    const puntero = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      const r = el.getBoundingClientRect();
      puntero.x = Math.max(-1, Math.min(1, ((ev.clientX - r.left) / r.width) * 2 - 1));
      puntero.y = Math.max(-1, Math.min(1, ((ev.clientY - r.top) / r.height) * 2 - 1));
    };
    window.addEventListener("pointermove", mover, { passive: true });

    let dist = 20;
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      dist = distanciaPara(cam, 9.4, H + 2.7) * 1.06;
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    const cur = { x: 0, y: 0 };
    const visibles = piezas.filter((p) => !p.b.oculta).reverse();
    let fase = 0;
    let abre = 0;
    let foco = 0;
    st.loop((dt, t) => {
      const p = vivo.current;
      cur.x = damp(cur.x, puntero.x, 2.5, dt);
      cur.y = damp(cur.y, puntero.y, 2.5, dt);
      const meta = p.restando ? visibles.length + 0.6 : 0;
      const paso = reduce ? 99 : p.restando ? 2.2 : 7;
      fase = fase < meta ? Math.min(meta, fase + dt * paso) : Math.max(meta, fase - dt * paso);
      visibles.forEach((v, k) => {
        const e = Math.max(0, Math.min(1, fase - k));
        const s = e * e * (3 - 2 * e);
        const lado = k % 2 ? 1 : -1;
        v.g.position.set(lado * s * 7.5, v.y0 + s * 1.3, -s * 3.2);
        v.g.rotation.y = lado * s * 1.2;
        const op = 1 - s;
        (v.cuerpo.material as THREE.MeshPhongMaterial).transparent = s > 0.01;
        (v.cuerpo.material as THREE.MeshPhongMaterial).opacity = op;
        (v.etq.material as THREE.SpriteMaterial).opacity = Math.max(0, 1 - s * 2);
        v.g.visible = s < 0.995;
      });
      const fin = p.restando && fase >= visibles.length;
      foco = damp(foco, p.restando ? Math.min(1, fase / Math.max(1, visibles.length)) : 0, 3, dt);
      if (tapa && aviso) {
        abre = damp(abre, fin && p.descubre ? 1 : 0, 3.4, dt);
        tapa.position.y = altoOc / 2 + abre * 2.5;
        tapa.rotation.x = -abre * 0.5;
        tapa.position.z = -abre * 1.5;
        (tapa.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhongMaterial>).material.opacity = 0.93 - abre * 0.68;
        // protegida: la tapa tiembla un instante y no cede
        const tiembla = fin && !p.descubre && !reduce ? Math.sin(t * 26) * 0.05 * Math.max(0, Math.sin(t * 1.4)) : 0;
        tapa.position.x = tiembla;
        (aviso.material as THREE.SpriteMaterial).opacity = damp((aviso.material as THREE.SpriteMaterial).opacity, fin ? 1 : 0, 4, dt);
        aviso.position.y = altoOc + (p.descubre ? 0.75 : 0.95) + Math.sin(t * 2) * 0.04;
      }
      const ang = 0.5 + cur.x * 0.28 + (reduce ? 0 : Math.sin(t * 0.25) * 0.06);
      const cerca = dist * (1 - foco * 0.24);
      const el0 = 0.24 - cur.y * 0.07 + foco * 0.1;
      const cy = (H / 2 - 0.15) * (1 - foco) + Math.max(1.3, altoOc * 0.8) * foco;
      cam.position.set(Math.sin(ang) * Math.cos(el0) * cerca, cy + Math.sin(el0) * cerca, Math.cos(ang) * Math.cos(el0) * cerca);
      cam.lookAt(0.9 * (1 - foco), cy, 0);
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, [forma]);

  return <div ref={ref} className="torre3d" aria-hidden="true" />;
}
