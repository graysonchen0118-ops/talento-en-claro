"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount, softShadow } from "./kit";
import { luces, pintarHoja, rotulo, suave, texSobre } from "./piezas";

interface Props {
  /** preguntas contestadas, de 0 a 1 */
  avance: number;
  /** sube con cada envío */
  envios: number;
}

/** La respuesta y el nombre se separan: el nombre va a la lista de enlaces y la hoja, ya en su sobre, a la urna. */
export default function SobreEscena(props: Props) {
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
    luces(scene);

    const piso = softShadow(13, 6, 0.28);
    piso.position.y = -0.02;
    scene.add(piso);

    // a la izquierda, el tablero con los enlaces usados
    const tablero = new THREE.Group();
    const marco = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.2, 0.16), new THREE.MeshLambertMaterial({ color: 0x4f7fa6 }));
    const hoja = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.9), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    hoja.position.z = 0.09;
    tablero.add(marco, hoja);
    for (let k = 0; k < 5; k++) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.12), new THREE.MeshBasicMaterial({ color: 0xc8d6e2 }));
      l.position.set(0.15, 0.68 - k * 0.34, 0.1);
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ color: k < 4 ? 0x2f8f5b : 0xdfe6ec }));
      m.position.set(-0.62, 0.68 - k * 0.34, 0.1);
      tablero.add(l, m);
    }
    const ultimo = tablero.children[tablero.children.length - 1] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
    tablero.position.set(-3.7, 1.15, 0);
    tablero.rotation.y = 0.32;
    const r1 = rotulo("Enlaces usados", 0.42, { border: "#4f7fa6" });
    r1.position.set(-3.7, 2.72, 0);

    // a la derecha, la urna
    const urna = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 1.6), new THREE.MeshLambertMaterial({ color: 0x14525a }));
    base.position.y = 0.1;
    const tex = texSobre();
    const pila: THREE.Mesh[] = [];
    for (let k = 0; k < 11; k++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.62), new THREE.MeshLambertMaterial({ map: tex }));
      s.position.set((((k * 29) % 13) / 13 - 0.5) * 0.7, 0.27 + k * 0.095, (((k * 41) % 11) / 11 - 0.5) * 0.6);
      s.rotation.y = (k * 1.9) % 6.28;
      urna.add(s);
      pila.push(s);
    }
    const vidrio = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, 1.5), new THREE.MeshPhongMaterial({ color: 0xd8f0ec, transparent: true, opacity: 0.34, shininess: 140, specular: 0xffffff, depthWrite: false }));
    vidrio.position.y = 1.1;
    vidrio.renderOrder = 4;
    const tapa = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 1.65), new THREE.MeshLambertMaterial({ color: 0x0f6e6b }));
    tapa.position.y = 2.06;
    const ranura = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.02, 0.16), new THREE.MeshBasicMaterial({ color: 0x0a2c30 }));
    ranura.position.y = 2.14;
    urna.add(base, vidrio, tapa, ranura);
    urna.position.set(3.7, 0, 0);
    urna.rotation.y = -0.3;
    const r2 = rotulo("Respuestas", 0.42, { bg: "#14525a", color: "#ffffff" });
    r2.position.set(3.7, 2.72, 0);
    scene.add(tablero, r1, urna, r2);

    // la hoja en el centro, hecha de dos mitades que se doblan
    const lienzo = document.createElement("canvas");
    lienzo.width = 256;
    lienzo.height = 340;
    pintarHoja(lienzo, 0);
    const tHoja = new THREE.CanvasTexture(lienzo);
    tHoja.colorSpace = THREE.SRGBColorSpace;
    const papel = new THREE.Group();
    const mitad = (sup: boolean) => {
      const geo = new THREE.PlaneGeometry(1.7, 1.13);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let k = 0; k < uv.count; k++) uv.setY(k, sup ? 0.5 + uv.getY(k) / 2 : uv.getY(k) / 2);
      geo.translate(0, sup ? 0.565 : -0.565, 0);
      return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tHoja, side: THREE.DoubleSide }));
    };
    const arriba = mitad(true);
    const abajo = mitad(false);
    papel.add(arriba, abajo);
    papel.position.set(0, 1.5, 0.6);
    const nombre = rotulo("Nombre", 0.4, { bg: "#4f7fa6", color: "#ffffff" });
    const sobre = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.96, 0.07), new THREE.MeshLambertMaterial({ map: tex }));
    sobre.visible = false;
    scene.add(papel, nombre, sobre);

    let dist = 14;
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      dist = distanciaPara(cam, 11.2, 4.1);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);

    let px = 0;
    let cx = 0;
    const mover = (ev: PointerEvent) => (px = (ev.clientX / window.innerWidth) * 2 - 1);
    window.addEventListener("pointermove", mover, { passive: true });

    let filas = 0;
    let envios = vivo.current.envios;
    let inicio = -1;
    const DURA = 4.2;
    st.loop((dt, t) => {
      const p = vivo.current;
      const f = Math.round(p.avance * 6);
      if (p.envios !== envios) {
        envios = p.envios;
        inicio = performance.now() / 1000;
        ultimo.material.color.set(0xdfe6ec);
      }
      const k = inicio < 0 ? -1 : (performance.now() / 1000 - inicio) / (reduce ? 0.01 : DURA);
      const anima = k >= 0 && k < 1;
      if (!anima && f !== filas) {
        filas = f;
        pintarHoja(lienzo, filas);
        tHoja.needsUpdate = true;
      }
      if (k >= 1 && inicio > 0) {
        inicio = -1;
        ultimo.material.color.set(0x2f8f5b);
      }
      const flota = reduce ? 0 : Math.sin(t * 1.6) * 0.06;
      if (!anima) {
        papel.visible = true;
        sobre.visible = false;
        papel.scale.setScalar(1);
        arriba.rotation.x = 0;
        papel.rotation.set(0, Math.sin(t * 0.7) * 0.1, 0);
        papel.position.set(0, 1.5 + flota, 0.6);
        nombre.position.set(0, 2.95 + flota, 0.7);
        (nombre.material as THREE.SpriteMaterial).opacity = 1;
      } else {
        // 1. el nombre se desprende  2. la hoja se dobla  3. el sobre cae en la urna
        const a = suave(k / 0.34);
        nombre.position.set(-3.7 * a, 2.95 + Math.sin(a * Math.PI) * 0.5 - a * 1.9, 0.7);
        (nombre.material as THREE.SpriteMaterial).opacity = 1 - suave((k - 0.3) / 0.1);
        if (k > 0.36) ultimo.material.color.set(0x2f8f5b);
        const d = suave((k - 0.22) / 0.24);
        arriba.rotation.x = d * Math.PI * 0.98;
        papel.scale.setScalar(1 - d * 0.22);
        const enSobre = k > 0.48;
        papel.visible = !enSobre;
        sobre.visible = enSobre && k < 0.97;
        const v = suave((k - 0.52) / 0.3);
        const cae = suave((k - 0.84) / 0.14);
        sobre.position.set(3.7 * v, 1.2 + Math.sin(v * Math.PI) * 1.5 + v * 1.65 - cae * 1.5, 0.6 - v * 0.6);
        sobre.rotation.set(-v * Math.PI * 0.5, v * Math.PI * 2 - v * 0.3, 0);
        sobre.scale.setScalar(1 - v * 0.2);
        if (k > 0.9) {
          // la pila se vuelve a mezclar: el último en llegar no queda arriba
          pila.forEach((s, j) => {
            s.rotation.y += dt * (j % 2 ? 5 : -5);
          });
        }
      }
      cx = damp(cx, px, 2.4, dt);
      cam.position.set(Math.sin(cx * 0.16) * dist, 2.5, Math.cos(cx * 0.16) * dist);
      cam.lookAt(0, 1.45, 0);
      renderer.render(scene, cam);
    });
    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="sobre3d" aria-hidden="true" />;
}
