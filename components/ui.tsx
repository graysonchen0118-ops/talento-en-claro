"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { useTalento } from "@/lib/store";

export function Toasts() {
  const { e, d } = useTalento();
  return (
    <div className="toasts" aria-live="polite">
      {e.toasts.map((t) => (
        <div key={t.id} className={`toast ${t.tono}`} role="status">
          {t.tono === "ok" ? <CheckCircle2 size={18} /> : t.tono === "alerta" ? <AlertTriangle size={18} /> : <Info size={18} />}
          <span>{t.texto}</span>
          <button type="button" aria-label="Cerrar aviso" onClick={() => d({ t: "toast-fuera", id: t.id })}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function Skel({ w = "100%", h = 14 }: { w?: string; h?: number }) {
  return <span className="skel" style={{ width: w, height: h }} />;
}

function usePortal() {
  const [listo, setListo] = useState(false);
  useEffect(() => setListo(true), []);
  return listo;
}

/** Modal montado en body: nunca queda atrapado bajo la cabecera ni corrido por una animación. */
export function Modal({ abierto, titulo, onCerrar, children, ancho = 620 }: { abierto: boolean; titulo: string; onCerrar: () => void; children: React.ReactNode; ancho?: number }) {
  const listo = usePortal();
  useEffect(() => {
    if (!abierto) return;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onCerrar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto, onCerrar]);
  if (!listo || !abierto) return null;
  return createPortal(
    <div className="modal-wrap" onMouseDown={(ev) => ev.target === ev.currentTarget && onCerrar()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }}>
        <div className="modal-cab">
          <h3>{titulo}</h3>
          <button type="button" className="icono-btn" aria-label="Cerrar" onClick={onCerrar}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-cuerpo">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Panel lateral derecho, recortado para no ensanchar la página cuando está cerrado. */
export function Gaveta({ abierta, titulo, onCerrar, children }: { abierta: boolean; titulo: string; onCerrar: () => void; children: React.ReactNode }) {
  const listo = usePortal();
  useEffect(() => {
    if (!abierta) return;
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && onCerrar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierta, onCerrar]);
  if (!listo) return null;
  return createPortal(
    <div className={`gaveta-clip ${abierta ? "abierta" : ""}`}>
      <div className="gaveta-velo" onClick={onCerrar} />
      <aside className="gaveta" role="dialog" aria-modal="true" aria-label={titulo} aria-hidden={!abierta}>
        <div className="modal-cab">
          <h3>{titulo}</h3>
          <button type="button" className="icono-btn" aria-label="Cerrar" onClick={onCerrar}>
            <X size={18} />
          </button>
        </div>
        <div className="gaveta-cuerpo">{abierta ? children : null}</div>
      </aside>
    </div>,
    document.body,
  );
}

/** Inclinación en perspectiva bajo el puntero, solo para tarjetas y fotos que no se tocan por dentro. */
export function Inclina({ children, className = "", max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mover = (ev: React.PointerEvent) => {
    const el = ref.current;
    if (!el || ev.pointerType === "touch") return;
    const r = el.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width - 0.5;
    const y = (ev.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateY(-3px)`;
    el.style.setProperty("--lx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--ly", `${(y + 0.5) * 100}%`);
  };
  const salir = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} className={`inclina ${className}`} onPointerMove={mover} onPointerLeave={salir}>
      {children}
    </div>
  );
}

/** Aparición al entrar en pantalla, con retraso escalonado. */
export function Revela({ children, className = "", retraso = 0, as: Tag = "div" }: { children: React.ReactNode; className?: string; retraso?: number; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLElement>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es[0]?.isIntersecting) {
          setVisto(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return (
    <T ref={ref as React.RefObject<HTMLDivElement>} className={`revela ${visto ? "visto" : ""} ${className}`} style={{ transitionDelay: `${retraso}ms` }}>
      {children}
    </T>
  );
}

export function Vacio({ icono, titulo, texto, children }: { icono: React.ReactNode; titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="vacio">
      <span className="vacio-icono">{icono}</span>
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {children}
    </div>
  );
}

export function Cargando({ filas = 6 }: { filas?: number }) {
  return (
    <div className="cargando" aria-busy="true" aria-label="Cargando datos">
      {Array.from({ length: filas }, (_, i) => (
        <Skel key={i} h={i === 0 ? 34 : 46} w={i === 0 ? "42%" : "100%"} />
      ))}
    </div>
  );
}

export function Paginas({ pagina, total, por, ir }: { pagina: number; total: number; por: number; ir: (p: number) => void }) {
  const n = Math.max(1, Math.ceil(total / por));
  if (total === 0) return null;
  return (
    <div className="paginas">
      <span>
        {(pagina - 1) * por + 1} a {Math.min(total, pagina * por)} de {total}
      </span>
      <div className="paginas-btns">
        <button type="button" className="btn btn-sec btn-p" disabled={pagina <= 1} onClick={() => ir(pagina - 1)}>
          Anterior
        </button>
        <b>
          {pagina} / {n}
        </b>
        <button type="button" className="btn btn-sec btn-p" disabled={pagina >= n} onClick={() => ir(pagina + 1)}>
          Siguiente
        </button>
      </div>
    </div>
  );
}

export function Campo({ etiqueta, error, children }: { etiqueta: string; error?: string; children: React.ReactNode }) {
  return (
    <label className={`campo ${error ? "con-error" : ""}`}>
      <span>{etiqueta}</span>
      {children}
      {error ? <em className="campo-error">{error}</em> : null}
    </label>
  );
}

/** Confirmación para lo que no se puede deshacer. */
export function Confirmar({ abierto, titulo, texto, boton, onSi, onNo }: { abierto: boolean; titulo: string; texto: string; boton: string; onSi: () => void; onNo: () => void }) {
  return (
    <Modal abierto={abierto} titulo={titulo} onCerrar={onNo} ancho={460}>
      <p>{texto}</p>
      <div className="modal-pie">
        <button type="button" className="btn btn-sec" onClick={onNo}>
          Cancelar
        </button>
        <button type="button" className="btn btn-peligro" onClick={onSi}>
          {boton}
        </button>
      </div>
    </Modal>
  );
}
