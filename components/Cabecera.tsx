"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BarChart3, Building2, ClipboardList, Home, KeyRound, MailOpen, Menu, ShieldCheck, Smartphone, X } from "lucide-react";
import { useParallax } from "./useParallax";

export const NAV = [
  { href: "/", txt: "Inicio", icono: Home },
  { href: "/licencias", txt: "Licencias", icono: KeyRound },
  { href: "/cuestionarios", txt: "Cuestionarios", icono: ClipboardList },
  { href: "/empresa", txt: "Empresa", icono: Building2 },
  { href: "/responder", txt: "Responder", icono: Smartphone },
  { href: "/resultados", txt: "Resultados", icono: BarChart3 },
  { href: "/pruebas", txt: "Pruebas", icono: ShieldCheck },
];

function Marca() {
  return (
    <>
      <span className="marca-sello">
        <MailOpen size={18} strokeWidth={2.3} />
      </span>
      <span className="marca-nombre">
        Talento <b>en Claro</b>
      </span>
    </>
  );
}

export default function Cabecera() {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  useParallax();
  useEffect(() => setAbierto(false), [ruta]);

  return (
    <>
      <header className="cabecera">
        <div className="cabecera-in">
          <button type="button" className="icono-btn solo-movil" aria-label="Abrir menú" onClick={() => setAbierto(true)}>
            <Menu size={20} />
          </button>
          <Link href="/" className="marca">
            <Marca />
          </Link>
          <nav className="nav" aria-label="Principal">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`nav-link ${ruta === n.href ? "activo" : ""}`}>
                <n.icono size={16} />
                {n.txt}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className={`velo ${abierto ? "ver" : ""}`} onClick={() => setAbierto(false)} />
      <aside className={`menu-movil ${abierto ? "abierto" : ""}`} aria-hidden={!abierto}>
        <div className="menu-movil-cab">
          <span className="marca">
            <Marca />
          </span>
          <button type="button" className="icono-btn" aria-label="Cerrar menú" tabIndex={abierto ? 0 : -1} onClick={() => setAbierto(false)}>
            <X size={20} />
          </button>
        </div>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`menu-link ${ruta === n.href ? "activo" : ""}`} tabIndex={abierto ? 0 : -1}>
            <n.icono size={18} />
            {n.txt}
          </Link>
        ))}
      </aside>
    </>
  );
}
