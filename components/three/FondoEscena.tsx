"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { cssVar, damp, mount } from "./kit";
import { texHoja, texSobre } from "./piezas";

/** Fondo de todo el sitio: hojas de evaluación y sobres en varias profundidades que se mueven con el scroll y el puntero. */
export default function FondoEscena() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, small, reduce } = st;
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);
    scene.fog = new THREE.Fog(new THREE.Color(cssVar("--bg", "#f5f3ee")), 14, 46);

    const hoja = texHoja(6);
    const media = texHoja(3);
    const sobre = texSobre();
    const gHoja = new THREE.PlaneGeometry(1.5, 2);
    const gSobre = new THREE.PlaneGeometry(1.9, 1.25);
    const piezas: { m: THREE.Mesh; y0: number; fase: number; giro: number; hondo: number }[] = [];
    const N = small ? 12 : 24;
    let s = 17;
    const r = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
    for (let i = 0; i < N; i++) {
      const esSobre = i % 3 === 1;
      const m = new THREE.Mesh(
        esSobre ? gSobre : gHoja,
        new THREE.MeshBasicMaterial({ map: esSobre ? sobre : i % 2 ? hoja : media, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }),
      );
      const hondo = 4 + r() * 30;
      const lado = r() < 0.5 ? -1 : 1;
      m.position.set(lado * (6 + r() * 15), 14 - r() * 46, -hondo);
      m.rotation.set((r() - 0.5) * 0.7, (r() - 0.5) * 1.1, (r() - 0.5) * 0.7);
      const e = 0.8 + r() * 1.1;
      m.scale.setScalar(e);
      scene.add(m);
      piezas.push({ m, y0: m.position.y, fase: r() * 6, giro: (r() - 0.5) * 0.12, hondo });
    }

    const puntero = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      puntero.x = (ev.clientX / window.innerWidth) * 2 - 1;
      puntero.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    const cur = { x: 0, y: 0, s: window.scrollY };

    st.loop((dt, t) => {
      cur.x = damp(cur.x, puntero.x, 2.2, dt);
      cur.y = damp(cur.y, puntero.y, 2.2, dt);
      cur.s = damp(cur.s, window.scrollY, 4, dt);
      cam.position.set(cur.x * 1.1, -cur.s * 0.0075 - cur.y * 0.7, 10);
      cam.rotation.set(0, -cur.x * 0.03, 0);
      if (!reduce) {
        for (const p of piezas) {
          p.m.position.y = p.y0 + Math.sin(t * 0.35 + p.fase) * 0.35;
          p.m.rotation.y += dt * p.giro;
        }
      }
      renderer.render(scene, cam);
    });

    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="fondo3d" aria-hidden="true" />;
}
