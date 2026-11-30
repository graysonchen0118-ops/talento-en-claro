import type { Metadata } from "next";
import Vista from "@/components/Cuestionarios";

export const metadata: Metadata = { title: "Cuestionarios | Talento en Claro" };

export default function Pagina() {
  return <Vista />;
}
