import Link from "next/link";

export default function Pie() {
  return (
    <footer className="pie">
      <div className="pie-in">
        <b>Talento en Claro</b>
        <nav aria-label="Pie de página">
          <Link href="/licencias">Licencias</Link>
          <Link href="/resultados">Resultados</Link>
          <Link href="/pruebas">Pruebas</Link>
        </nav>
        <span>© 2026 Talento en Claro</span>
      </div>
    </footer>
  );
}
