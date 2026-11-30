"use client";

import dynamic from "next/dynamic";

// Todo lo que usa WebGL se carga solo en el navegador; mientras tanto queda un fondo con los colores del sitio.
const hueco = (clase: string) => {
  const Hueco = () => <div className={`${clase} espera3d`} aria-hidden="true" />;
  return Hueco;
};

export const Fondo = dynamic(() => import("./FondoEscena"), { ssr: false, loading: hueco("fondo3d") });
export const Planta = dynamic(() => import("./PlantaEscena"), { ssr: false, loading: hueco("planta3d") });
export const Torre = dynamic(() => import("./TorreEscena"), { ssr: false, loading: hueco("torre3d") });
export const Edificio = dynamic(() => import("./EdificioEscena"), { ssr: false, loading: hueco("edificio3d") });
export const Columnas = dynamic(() => import("./ColumnasEscena"), { ssr: false, loading: hueco("columnas3d") });
export const Gente = dynamic(() => import("./GenteEscena"), { ssr: false, loading: hueco("gente3d") });
export const Sobre = dynamic(() => import("./SobreEscena"), { ssr: false, loading: hueco("sobre3d") });
export const Maquetas = dynamic(() => import("./PruebasEscena"), { ssr: false, loading: hueco("pruebas3d") });
