import type { Metadata, Viewport } from "next";
import { Lexend } from "next/font/google";
import "./globals.css";
import Cabecera from "@/components/Cabecera";
import Pie from "@/components/Pie";
import { Fondo } from "@/components/three";
import { Toasts } from "@/components/ui";
import { Proveedor } from "@/lib/store";

const lexend = Lexend({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Talento en Claro",
  description: "Evaluaciones de Talento Humano con respuestas sinceras y áreas pequeñas protegidas.",
};

export const viewport: Viewport = { themeColor: "#f5f3ee" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={lexend.className}>
        <Proveedor>
          <Fondo />
          <Cabecera />
          <main className="contenido main">{children}</main>
          <Pie />
          <Toasts />
        </Proveedor>
      </body>
    </html>
  );
}
