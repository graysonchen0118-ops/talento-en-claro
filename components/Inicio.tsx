"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, Building2, CheckCircle2, Clock3, KeyRound, Lock, MailCheck, Scissors, ShieldCheck, Smartphone, Upload } from "lucide-react";
import { FOTOS } from "@/lib/fotos";
import { MODULOS } from "@/lib/mock/modulos";
import { foto } from "@/lib/util";
import { Planta } from "./three";
import { Inclina, Revela } from "./ui";

const PASOS = [
  { icono: Upload, t: "Se carga el personal", x: "Con su cargo y su área, desde el Excel que la empresa ya usa." },
  { icono: Smartphone, t: "Cada persona responde", x: "Desde el celular, con un enlace propio que sirve una sola vez." },
  { icono: MailCheck, t: "El nombre se separa", x: "La lista de enlaces usados queda en un lado y la respuesta en otro." },
  { icono: ShieldCheck, t: "Se revisa cada cruce", x: "Un área pequeña no se muestra, y tampoco lo que permitiría calcularla.", clave: true },
  { icono: BarChart3, t: "Se publica el informe", x: "Talento Humano decide con respuestas sinceras." },
];

const MIRADAS = [
  { href: "/licencias", foto: FOTOS.equipo, icono: KeyRound, rol: "Quien vende el servicio", t: "Licencias y vencimientos", x: "Qué empresa está activa, qué módulos contrató y cuándo le toca renovar.", cta: "Ver licencias" },
  { href: "/empresa", foto: FOTOS.conversacion, icono: Building2, rol: "Talento Humano", t: "Personal y encuestas", x: "Carga su gente, abre una encuesta y ve cuántos ya respondieron.", cta: "Entrar como empresa" },
  { href: "/responder", foto: FOTOS.celular, icono: Smartphone, rol: "El colaborador", t: "Responder sin miedo", x: "Pocas preguntas claras y la certeza de que su nombre no viaja con la respuesta.", cta: "Responder ahora" },
];

export default function Inicio() {
  return (
    <>
      <section className="portada">
        <div className="portada-3d">
          <Planta />
        </div>
        <div className="portada-in">
          <div className="portada-texto entra">
            <span className="chapa">
              <Lock size={14} /> Evaluaciones de Talento Humano
            </span>
            <h1>
              Sepa qué piensa su gente <span>sin exponer a nadie</span>
            </h1>
            <p className="portada-sub">Cada respuesta pierde su nombre antes de llegar. Y un área pequeña queda protegida, incluso de quien sabe restar.</p>
            <div className="portada-acciones">
              <Link href="/resultados" className="btn btn-pri btn-g">
                Probar la resta <ArrowRight size={18} />
              </Link>
              <Link href="/responder" className="btn btn-sec btn-g">
                Responder una encuesta
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="seccion">
        <Revela className="seccion-cab">
          <span className="sobretitulo">Tres miradas</span>
          <h2>Cada quien ve lo que le toca</h2>
        </Revela>
        <div className="miradas grid">
          {MIRADAS.map((m, i) => (
            <Revela key={m.href} retraso={i * 90} className={`capa-${i}`}>
              <Inclina className="mirada">
                <Link href={m.href} className="mirada-link">
                  <div className="mirada-foto">{m.foto ? <img src={foto(m.foto, 760, 500)} alt={m.rol} width={760} height={500} loading="lazy" /> : null}</div>
                  <div className="mirada-info">
                    <small>
                      <m.icono size={14} /> {m.rol}
                    </small>
                    <h3>{m.t}</h3>
                    <p>{m.x}</p>
                    <span className="enlace">
                      {m.cta} <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              </Inclina>
            </Revela>
          ))}
        </div>
      </section>

      <section className="banda">
        <div className="seccion">
          <Revela className="seccion-cab">
            <span className="sobretitulo">El recorrido</span>
            <h2>Cómo viaja una respuesta</h2>
          </Revela>
          <ol className="pasos">
            {PASOS.map((p, i) => (
              <Revela as="li" key={p.t} retraso={i * 80} className={`paso capa-${i % 3} ${p.clave ? "paso-clave" : ""}`}>
                <span className="paso-n">{i + 1}</span>
                <span className="paso-icono">
                  <p.icono size={20} />
                </span>
                <h3>{p.t}</h3>
                <p>{p.x}</p>
              </Revela>
            ))}
          </ol>
        </div>
      </section>

      <section className="seccion">
        <Revela className="seccion-cab">
          <span className="sobretitulo">Una sola base</span>
          <h2>Seis evaluaciones que comparten el mismo motor</h2>
          <p>Las dos primeras usan la misma encuesta anónima. Las demás se suman después sobre el mismo personal y los mismos cargos.</p>
        </Revela>
        <div className="modulos grid">
          {MODULOS.map((m, i) => (
            <Revela key={m.id} retraso={i * 60}>
              <Inclina className={`modulo ${m.disponible ? "" : "modulo-luego"}`} max={5}>
                <span className={`modulo-estado ${m.disponible ? "ok" : ""}`}>
                  {m.disponible ? <CheckCircle2 size={14} /> : <Clock3 size={14} />}
                  {m.disponible ? "Primera etapa" : "Próxima etapa"}
                </span>
                <h3>{m.nombre}</h3>
                <p>{m.texto}</p>
              </Inclina>
            </Revela>
          ))}
        </div>
      </section>

      <section className="seccion">
        <div className="cierre">
          <div className="cierre-foto">{FOTOS.papeles ? <img src={foto(FOTOS.papeles, 900, 700)} alt="Escritorio de contabilidad" width={900} height={700} loading="lazy" /> : null}</div>
          <Revela className="cierre-txt">
            <span className="sobretitulo">La prueba de Contabilidad</span>
            <h2>Tres personas, un total y una calculadora</h2>
            <p>Esconder el resultado de Contabilidad parece suficiente. Pero si el informe muestra el total y todas las otras áreas, basta con ir quitándolas una por una para llegar al número escondido.</p>
            <div className="portada-acciones">
              <Link href="/resultados" className="btn btn-pri">
                <Scissors size={17} /> Hacer la resta
              </Link>
              <Link href="/pruebas" className="btn btn-sec">
                Ver las tres pruebas
              </Link>
            </div>
          </Revela>
        </div>
      </section>
    </>
  );
}
