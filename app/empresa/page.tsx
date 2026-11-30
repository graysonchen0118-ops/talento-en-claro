import type { Metadata } from "next";
import Vista from "@/components/Empresa";

export const metadata: Metadata = { title: "Empresa | Talento en Claro" };

export default function Pagina() {
  return <Vista />;
}
