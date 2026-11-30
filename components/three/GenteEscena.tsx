"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount } from "./kit";
import { gente, luces } from "./piezas";

interface Props {
  total: number;
  activos: number;
}

/** Cuánta gente ya respondió. Los lugares son al azar: no señalan a nadie ni a ningún área. */
export default function GenteEscena(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef(props);
  vivo.current = props;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, reduce } = st;
    const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 80);
    luces(scene);
    const N = Math.max(1, vivo.current.total);
    const g = gente(N, 1.15);
    scene.add(g.cuerpos, g.cabezas);
    const { w, h } = st.size();
    const cols = Math.max(6, Math.min(N, Math.round(Math.sqrt(N * (w / h) * 1.25))));
    const filas = Math.ceil(N / cols);
    const puesto = Array.from({ length: N }, (_, i) => {
      const f = Math.floor(i / cols);
      const c = i % cols;
      const enFila = f === filas - 1 ? N - cols * (filas - 1) : cols;
      return { x: (c - (enFila - 1) / 2) * 0.62 + (f % 2) * 0.2, z: (f - (filas - 1) / 2) * 0.66 };
    });
    // orden al azar para encender
    const orden = Array.from({ length: N }, (_, i) => i).sort((a, b) => Math.sin(a * 91.7) - Math.sin(b * 91.7));
    const lugar = new Array<number>(N);
    orden.forEach((p, k) => (lugar[p] = k));
    const gris = new THREE.Color(0xcfd8d5);
    const verde = new THREE.Color(0x0f6e6b);
    const coral = new THREE.Color(0xd96b47);
    const mezcla = new THREE.Color();
    const nivel = new Array<number>(N).fill(0);
    const salto = new Array<number>(N).fill(0);
    let cam0 = 12;
    const ajustar = (ww: number, hh: number) => {
      cam.aspect = ww / hh;
      cam0 = distanciaPara(cam, cols * 0.62 + 1.3, filas * 0.5 + 1.9);
      cam.updateProjectionMatrix();
    };
    ajustar(w, h);
    st.onResize(ajustar);
    let mostrados = 0;
    let px = 0;
    let cx = 0;
    const mover = (ev: PointerEvent) => (px = (ev.clientX / window.innerWidth) * 2 - 1);
    window.addEventListener("pointermove", mover, { passive: true });
    st.loop((dt, t) => {
      const meta = Math.min(N, vivo.current.activos);
      mostrados = reduce ? meta : mostrados < meta ? Math.min(meta, mostrados + dt * 34) : Math.max(meta, mostrados - dt * 60);
      for (let i = 0; i < N; i++) {
        const on = lugar[i] < mostrados;
        if (on && nivel[i] < 0.02) salto[i] = 1;
        nivel[i] = damp(nivel[i], on ? 1 : 0, 7, dt);
        salto[i] = Math.max(0, salto[i] - dt * 1.8);
        mezcla.copy(gris).lerp(salto[i] > 0.02 ? coral : verde, nivel[i]);
        g.pintar(i, mezcla);
        const p = puesto[i];
        g.poner(i, p.x, 0, p.z, Math.sin(salto[i] * Math.PI) * 0.45 + (reduce ? 0 : Math.max(0, Math.sin(t * 1.1 + i * 2.3) - 0.93) * 0.8));
      }
      g.listo();
      g.listoColor();
      cx = damp(cx, px, 2.4, dt);
      cam.position.set(Math.sin(cx * 0.2) * cam0, cam0 * 0.46, Math.cos(cx * 0.2) * cam0 * 0.9);
      cam.lookAt(0, 0.25, 0);
      renderer.render(scene, cam);
    });
    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, [props.total]);

  return <div ref={ref} className="gente3d" aria-hidden="true" />;
}
