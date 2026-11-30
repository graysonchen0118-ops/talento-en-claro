"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount, softShadow } from "./kit";
import { candado, luces, reescribir, rotulo } from "./piezas";

const MURO = new THREE.Color(0xdfeeea);

interface Props {
  pisos: { id: string; corto: string; activo: boolean; disponible: boolean }[];
  vigente: boolean;
  nombre: string;
  /** sube con cada pago o cambio de módulo, y el edificio responde */
  pulso: number;
}

/** Cada evaluación es un piso: encendido si está en la licencia, en obra si todavía no existe. */
export default function EdificioEscena(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef(props);
  vivo.current = props;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, reduce } = st;
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
    const sol = luces(scene, 1.9);
    const mundo = new THREE.Group();
    scene.add(mundo);

    const W = 3.6;
    const D = 2.6;
    const h = 0.92;
    const acera = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 5), new THREE.MeshLambertMaterial({ color: 0xe4ded0 }));
    acera.position.y = -0.11;
    const sombra = softShadow(10, 8, 0.3);
    sombra.position.y = -0.3;
    mundo.add(sombra, acera);
    // dos árboles de arupo a un lado, para no tapar los rótulos
    [
      [-2.6, 1.6],
      [-2.75, -0.4],
    ].forEach(([x, z], k) => {
      const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.7, 7), new THREE.MeshLambertMaterial({ color: 0x7a5a44 }));
      tronco.position.set(x, 0.35, z);
      const copa = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), new THREE.MeshLambertMaterial({ color: k ? 0xe59aa8 : 0xd987a0, flatShading: true }));
      copa.position.set(x, 1.0, z);
      mundo.add(tronco, copa);
    });

    const pb = new THREE.Mesh(new THREE.BoxGeometry(W, 0.8, D), new THREE.MeshLambertMaterial({ color: 0x14525a }));
    pb.position.y = 0.4;
    const puerta = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.62), new THREE.MeshLambertMaterial({ color: 0xf3c98b, emissive: 0xd99a4a, emissiveIntensity: 0.7 }));
    puerta.position.set(0, 0.33, D / 2 + 0.01);
    const cd = candado(0xc2414b, 1.25);
    cd.position.set(0, 0.36, D / 2 + 0.22);
    mundo.add(pb, puerta, cd);

    const pisos = vivo.current.pisos.map((p, i) => {
      const g = new THREE.Group();
      g.position.y = 0.8 + h / 2 + i * (h + 0.05);
      const ventanas: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>[] = [];
      let cuerpo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> | null = null;
      if (p.disponible) {
        cuerpo = new THREE.Mesh(new THREE.BoxGeometry(W, h, D), new THREE.MeshLambertMaterial({ color: 0xdfeeea }));
        g.add(cuerpo);
        for (let k = 0; k < 5; k++) {
          const v = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5), new THREE.MeshLambertMaterial({ color: 0x3c5a63, emissive: 0xf0953c, emissiveIntensity: 0 }));
          v.position.set((k - 2) * 0.66, 0, D / 2 + 0.012);
          g.add(v);
          ventanas.push(v);
        }
        for (let k = 0; k < 3; k++) {
          const v = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5).rotateY(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x3c5a63, emissive: 0xf0953c, emissiveIntensity: 0 }));
          v.position.set(W / 2 + 0.012, 0, (k - 1) * 0.74);
          g.add(v);
          ventanas.push(v);
        }
      } else {
        const obra = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, h, D, 1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x5f8783, transparent: true, opacity: 0.9 }));
        const losa = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, D), new THREE.MeshLambertMaterial({ color: 0xd9e2df, transparent: true, opacity: 0.8 }));
        losa.position.y = -h / 2;
        g.add(obra, losa);
      }
      const etq = rotulo(p.disponible ? p.corto : `${p.corto}, próxima etapa`, 0.4, p.disponible ? { border: "#0f6e6b" } : { bg: "#eef1ee", color: "#5b7276" });
      etq.position.set(W / 2 + 0.3 + etq.scale.x / 2, 0, D / 2);
      g.add(etq);
      mundo.add(g);
      return { g, ventanas, cuerpo, luz: 0, y0: g.position.y };
    });
    const alturaTotal = 0.8 + pisos.length * (h + 0.05);
    const letrero = rotulo(vivo.current.nombre, 0.62, { bg: "#d96b47", color: "#ffffff" });
    letrero.position.set(0, alturaTotal + 0.6, 0);
    mundo.add(letrero);
    let nombre = vivo.current.nombre;

    const puntero = { x: 0, y: 0 };
    const mover = (ev: PointerEvent) => {
      puntero.x = (ev.clientX / window.innerWidth) * 2 - 1;
      puntero.y = (ev.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", mover, { passive: true });
    let dist = 18;
    const ajustar = (w: number, hh: number) => {
      cam.aspect = w / hh;
      dist = distanciaPara(cam, 10.4, alturaTotal + 2.4);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    let pulso = vivo.current.pulso;
    let onda = 9;
    let abierto = vivo.current.vigente ? 1 : 0;
    const cur = { x: 0, y: 0 };
    st.loop((dt, t) => {
      const p = vivo.current;
      if (p.nombre !== nombre) {
        nombre = p.nombre;
        reescribir(letrero, nombre, { bg: "#d96b47", color: "#ffffff" });
        pulso = p.pulso;
        onda = 0.6;
      }
      if (p.pulso !== pulso) {
        pulso = p.pulso;
        onda = 0;
        pisos.forEach((f) => (f.luz = 0));
      }
      onda += dt * 2.2;
      pisos.forEach((f, i) => {
        const on = p.vigente && p.pisos[i]?.activo && onda > i * 0.8;
        f.luz = damp(f.luz, on ? 1 : 0, 4, dt);
        f.ventanas.forEach((v, k) => (v.material.emissiveIntensity = f.luz * (0.85 + 0.15 * Math.sin(t * 1.5 + k * 1.3 + i))));
        const s = onda - i * 0.8;
        f.g.position.y = f.y0 + (s > 0 && s < 1 && !reduce ? Math.sin(s * Math.PI) * 0.16 : 0);
        if (f.cuerpo) f.cuerpo.material.color.setScalar(p.vigente ? 1 : 0.82).multiply(MURO);
      });
      abierto = damp(abierto, p.vigente ? 1 : 0, 4, dt);
      cd.scale.setScalar(1.25 * (1 - abierto) + 0.001);
      cd.visible = abierto < 0.98;
      cd.rotation.z = p.vigente ? abierto * 1.2 : reduce ? 0 : Math.sin(t * 2) * 0.06;
      puerta.material.emissiveIntensity = 0.15 + abierto * 0.7;
      sol.intensity = 1.5 + abierto * 0.5;
      cur.x = damp(cur.x, puntero.x, 2.4, dt);
      cur.y = damp(cur.y, puntero.y, 2.4, dt);
      const a = 0.52 + cur.x * 0.24;
      const e = 0.2 - cur.y * 0.06;
      const cy = alturaTotal / 2 + 0.3;
      cam.position.set(Math.sin(a) * Math.cos(e) * dist, cy + Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist);
      cam.lookAt(1.1, cy, 0);
      renderer.render(scene, cam);
    });
    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="edificio3d" aria-hidden="true" />;
}
