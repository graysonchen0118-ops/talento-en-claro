import type { Metadata } from "next";
import Vista from "@/components/Resultados";

export const metadata: Metadata = { title: "Resultados | Talento en Claro" };

export default function Pagina() {
  return <Vista />;
}
