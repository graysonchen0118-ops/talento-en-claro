// Informe en PDF. Siempre sale con la protección completa, sin importar qué se esté comparando en pantalla.
import type { PDFFont, PDFPage } from "pdf-lib";
import { MINIMO, media, ocultas } from "./anonimato";
import type { Panorama } from "./resultados";
import type { Empresa, Encuesta } from "./tipos";
import { dec, fecha, pct } from "./util";

export async function informePdf(empresa: Empresa, x: Encuesta, p: Panorama, dia: string): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(`${x.nombre}, ${empresa.nombre}`);
  doc.setCreator("Talento en Claro");
  doc.setProducer("Talento en Claro");
  const f = await doc.embedFont(StandardFonts.Helvetica);
  const b = await doc.embedFont(StandardFonts.HelveticaBold);
  const tinta = rgb(0.09, 0.2, 0.23);
  const gris = rgb(0.4, 0.47, 0.49);
  const verde = rgb(0.06, 0.43, 0.42);
  const coral = rgb(0.85, 0.42, 0.28);
  const claro = rgb(0.91, 0.94, 0.93);
  let pag: PDFPage = doc.addPage([595, 842]);
  let y = 786;
  const salto = (alto: number) => {
    if (y - alto < 60) {
      pag = doc.addPage([595, 842]);
      y = 786;
    }
  };
  const txt = (s: string, xx: number, yy: number, size: number, font: PDFFont = f, color = tinta) => pag.drawText(s, { x: xx, y: yy, size, font, color });
  const parrafo = (s: string, size = 10.5, color = gris) => {
    let linea = "";
    const sacar = () => {
      salto(16);
      txt(linea, 48, y, size, f, color);
      y -= size + 5;
    };
    for (const w of s.split(" ")) {
      const prueba = linea ? `${linea} ${w}` : w;
      if (f.widthOfTextAtSize(prueba, size) > 499) {
        sacar();
        linea = w;
      } else linea = prueba;
    }
    if (linea) sacar();
  };
  const titulo = (s: string) => {
    salto(60);
    y -= 14;
    txt(s, 48, y, 14, b, verde);
    y -= 22;
  };

  pag.drawRectangle({ x: 0, y: 826, width: 595, height: 16, color: verde });
  txt(empresa.nombre, 48, y, 11, b, coral);
  y -= 28;
  txt(x.nombre, 48, y, 22, b);
  y -= 20;
  txt(`Del ${fecha(x.inicio)} al ${fecha(x.cierre)}. Cuestionario versión ${x.version}.`, 48, y, 10.5, f, gris);
  y -= 34;
  const datos: [string, string][] = [
    [dec(p.indice), "índice general, de 1 a 5"],
    [`${p.n} de ${x.invitados}`, "personas respondieron"],
    [`${pct(p.n, x.invitados)} %`, "de participación"],
  ];
  datos.forEach(([n, t], i) => {
    pag.drawRectangle({ x: 48 + i * 170, y: y - 34, width: 159, height: 58, color: claro });
    txt(n, 60 + i * 170, y, 19, b);
    txt(t, 60 + i * 170, y - 20, 9, f, gris);
  });
  y -= 60;

  titulo("Resultados de toda la empresa");
  p.dims.forEach((d) => {
    salto(22);
    const v = p.porDim[d].general;
    txt(d, 48, y, 10.5);
    pag.drawRectangle({ x: 200, y: y - 1, width: 290, height: 9, color: claro });
    pag.drawRectangle({ x: 200, y: y - 1, width: 290 * ((v - 1) / 4), height: 9, color: v < 3 ? coral : verde });
    txt(dec(v), 502, y, 10.5, b);
    y -= 22;
  });

  titulo("Resultados por área");
  const fuera = ocultas(p.porArea, "completa");
  p.porArea.forEach((g) => {
    salto(20);
    txt(g.clave, 48, y, 10.5);
    if (fuera.has(g.clave)) txt("Protegida, no se publica", 200, y, 10, f, gris);
    else {
      txt(`${g.n} personas`, 200, y, 10, f, gris);
      txt(dec(media(g)), 502, y, 10.5, b);
    }
    y -= 19;
  });
  y -= 6;
  if (fuera.size) {
    parrafo(
      `Un área con menos de ${MINIMO} respuestas no se publica. Cuando hay una sola en ese caso, también se reserva la siguiente más pequeña: así el resultado no se puede calcular restando las demás áreas del total.`,
    );
  }

  const com = x.respuestas.filter((r) => r.comentario);
  if (com.length >= MINIMO) {
    titulo("Comentarios de toda la empresa");
    parrafo("Sin área, sin fecha y en orden mezclado.");
    y -= 4;
    com.forEach((r) => {
      parrafo(`- ${r.comentario}`, 10.5, tinta);
      y -= 3;
    });
  }

  doc.getPages().forEach((pg, i, todas) => {
    pg.drawText(`Talento en Claro. Generado el ${fecha(dia)}. Página ${i + 1} de ${todas.length}.`, { x: 48, y: 30, size: 8.5, font: f, color: gris });
  });
  return doc.save();
}

export function descargar(bytes: Uint8Array | string, nombre: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
