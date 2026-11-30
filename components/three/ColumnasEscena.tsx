"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount, softShadow } from "./kit";
import { luces, reescribir, rotulo } from "./piezas";

interface Props {
  datos: { clave: string; valor: number; color: string }[];
}

/** Cuánto pesa cada dimensión en el índice. Las columnas suben o bajan al cambiar un peso. */
export default function ColumnasEscena(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef(props);
  vivo.current = props;
  const forma = props.datos.map((d) => d.clave).join("|");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer } = st;
    const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
    luces(scene);
    const n = vivo.current.datos.length;
    const paso = 1.75;
    const ancho = n * paso;
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.8, 0.26, 2.6), new THREE.MeshLambertMaterial({ color: 0x14525a }));
    mesa.position.y = -0.13;
    const sombra = softShadow(ancho + 5, 6, 0.3);
    sombra.position.y = -0.3;
    scene.add(sombra, mesa);
    const geo = new THREE.CylinderGeometry(0.52, 0.56, 1, 28).translate(0, 0.5, 0);
    const cols = vivo.current.datos.map((d, i) => {
      const x = (i - (n - 1) / 2) * paso;
      const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: d.color, shininess: 45 }));
      m.position.x = x;
      m.scale.y = 0.05;
      const r = rotulo(`${Math.round(d.valor * 100)} %`, 0.5, { border: d.color });
      scene.add(m, r);
      r.position.set(x, 1, 0);
      return { m, r, h: 0.05, txt: Math.round(d.valor * 100), color: d.color };
    });
    const puntero = { x: 0 };
    const mover = (ev: PointerEvent) => (puntero.x = (ev.clientX / window.innerWidth) * 2 - 1);
    window.addEventListener("pointermove", mover, { passive: true });
    let dist = 14;
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      dist = distanciaPara(cam, ancho + 1.6, 5.4);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);
    let cx = 0;
    st.loop((dt) => {
      vivo.current.datos.forEach((d, i) => {
        const c = cols[i];
        if (!c) return;
        c.h = damp(c.h, 0.25 + d.valor * 9.5, 4.5, dt);
        c.m.scale.y = c.h;
        c.r.position.y = c.h + 0.42;
        const v = Math.round(d.valor * 100);
        if (v !== c.txt) {
          c.txt = v;
          reescribir(c.r, `${v} %`, { border: c.color });
        }
      });
      cx = damp(cx, puntero.x, 2.4, dt);
      const a = cx * 0.24;
      cam.position.set(Math.sin(a) * dist, 3.1, Math.cos(a) * dist);
      cam.lookAt(0, 1.75, 0);
      renderer.render(scene, cam);
    });
    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, [forma]);

  return <div ref={ref} className="columnas3d" aria-hidden="true" />;
}
