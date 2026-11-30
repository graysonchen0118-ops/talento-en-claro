"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { damp, distanciaPara, mount, softShadow } from "./kit";
import { candado, gente, luces, rotulo, texSobre } from "./piezas";

export type Paso = "espera" | "corre" | "bien" | "mal";
interface Props {
  pasos: [Paso, Paso, Paso];
}

/** Tres maquetas, una por prueba: el muro entre empresas, la cúpula del área chica y la puerta de la licencia vencida. */
export default function PruebasEscena(props: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const vivo = useRef(props);
  vivo.current = props;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = mount(el);
    if (!st) return;
    const { scene, renderer, reduce } = st;
    const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    luces(scene);
    const X = [-5.4, 0, 5.4];
    const islas = X.map((x) => {
      const g = new THREE.Group();
      g.position.x = x;
      const losa = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.3, 0.3, 40), new THREE.MeshLambertMaterial({ color: 0xfbfaf6 }));
      losa.position.y = -0.15;
      const aro = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.07, 8, 60).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xb9c9c4 }));
      const s = softShadow(6, 6, 0.28);
      s.position.y = -0.36;
      g.add(s, losa, aro);
      scene.add(g);
      return { g, aro: aro as THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> };
    });

    // 1. dos empresas y un vidrio entre ellas
    const casa = (color: number, x: number) => {
      const c = new THREE.Group();
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.3, 0.9), new THREE.MeshLambertMaterial({ color }));
      cuerpo.position.y = 0.65;
      const techo = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.12, 1.03), new THREE.MeshLambertMaterial({ color: 0x14525a }));
      techo.position.y = 1.36;
      c.add(cuerpo, techo);
      for (let k = 0; k < 4; k++) {
        const v = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.26), new THREE.MeshBasicMaterial({ color: 0xffe3b8 }));
        v.position.set(k % 2 ? 0.22 : -0.22, k < 2 ? 0.95 : 0.5, 0.456);
        c.add(v);
      }
      c.position.x = x;
      return c;
    };
    const muro = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2, 2.4), new THREE.MeshPhongMaterial({ color: 0xa8d8d2, transparent: true, opacity: 0.45, shininess: 120, specular: 0xffffff, depthWrite: false }));
    muro.position.y = 1;
    muro.renderOrder = 3;
    const carta = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.33, 0.04), new THREE.MeshLambertMaterial({ map: texSobre() }));
    islas[0].g.add(casa(0x3aa59b, -1.2), casa(0xd6a44a, 1.2), muro, carta);

    // 2. tres personas bajo la cúpula
    const tres = gente(3, 1.9);
    [-0.6, 0, 0.6].forEach((x, i) => {
      tres.poner(i, x, 0, i === 1 ? 0.25 : -0.1);
      tres.pintar(i, 0xd96b47);
    });
    tres.listo();
    tres.listoColor();
    const domo = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshPhongMaterial({ color: 0xbfe3df, transparent: true, opacity: 0.4, shininess: 120, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide }),
    );
    domo.renderOrder = 3;
    const cd2 = candado(0x0f6e6b, 1.1);
    cd2.position.y = 1.85;
    islas[1].g.add(tres.cuerpos, tres.cabezas, domo, cd2);

    // 3. la puerta con candado
    const pared = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2, 0.3), new THREE.MeshLambertMaterial({ color: 0xe9e2d3 }));
    pared.position.y = 1;
    const hoja = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.5, 0.12).translate(0.475, 0, 0), new THREE.MeshLambertMaterial({ color: 0x7d5a86 }));
    hoja.position.set(-0.475, 0.76, 0.2);
    const cd3 = candado(0xc2414b, 1.1);
    cd3.position.set(0, 0.8, 0.5);
    islas[2].g.add(pared, hoja, cd3);

    ["Datos separados", "Área de 3 personas", "Licencia vencida"].forEach((s, i) => {
      const r = rotulo(s, 0.5, { border: "#0f6e6b" });
      r.position.set(X[i], 3.35, 0);
      scene.add(r);
    });

    let dist = 18;
    const ajustar = (w: number, h: number) => {
      cam.aspect = w / h;
      dist = distanciaPara(cam, 16.8, 5.7);
      cam.updateProjectionMatrix();
    };
    ajustar(st.size().w, st.size().h);
    st.onResize(ajustar);
    let px = 0;
    let cx = 0;
    const mover = (ev: PointerEvent) => (px = (ev.clientX / window.innerWidth) * 2 - 1);
    window.addEventListener("pointermove", mover, { passive: true });

    const gris = new THREE.Color(0xb9c9c4);
    const verde = new THREE.Color(0x2f8f5b);
    const ambar = new THREE.Color(0xd6a44a);
    const rojo = new THREE.Color(0xc2414b);
    const alza = [0, 0, 0];
    let cae = 0;
    let jala = 0;
    let brillo = 0.3;
    st.loop((dt, t) => {
      const p = vivo.current.pasos;
      p.forEach((x, i) => {
        islas[i].aro.material.color.lerp(x === "bien" ? verde : x === "mal" ? rojo : x === "corre" ? ambar : gris, 1 - Math.exp(-5 * dt));
        alza[i] = damp(alza[i], x === "corre" ? 0.35 : x === "bien" ? 0.12 : 0, 4, dt);
        islas[i].g.position.y = alza[i] + (reduce ? 0 : Math.sin(t * 1.2 + i * 2) * 0.04);
      });
      // la carta intenta cruzar, choca con el vidrio y vuelve
      const c = p[0] === "corre" && !reduce ? Math.abs(Math.sin(t * 2.6)) : 0.1;
      carta.position.set(-0.62 + c * 0.42, 0.85 + c * 0.3, 1.05);
      carta.rotation.z = c * 0.35;
      brillo = damp(brillo, p[0] === "corre" ? 0.75 : 0.42, 5, dt);
      muro.material.opacity = brillo;
      cae = damp(cae, p[1] === "espera" ? 0.75 : 0, 3.5, dt);
      domo.position.y = cae;
      cd2.position.y = 1.85 + cae;
      cd2.rotation.y = reduce ? 0 : Math.sin(t) * 0.5;
      jala = damp(jala, p[2] === "corre" && !reduce ? 0.1 + Math.sin(t * 14) * 0.06 : 0, 12, dt);
      hoja.rotation.y = -jala;
      cd3.rotation.z = jala * 2.5;
      cx = damp(cx, px, 2.4, dt);
      cam.position.set(Math.sin(cx * 0.14) * dist, 4.2, Math.cos(cx * 0.14) * dist);
      cam.lookAt(0, 1.4, 0);
      renderer.render(scene, cam);
    });
    return () => {
      window.removeEventListener("pointermove", mover);
      st.dispose();
    };
  }, []);

  return <div ref={ref} className="pruebas3d" aria-hidden="true" />;
}
