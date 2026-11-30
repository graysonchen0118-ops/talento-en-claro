"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Inbox, Link2, Lock, MailOpen, Send, ShieldCheck, Shuffle } from "lucide-react";
import { pedirEncuestas } from "@/lib/acceso";
import { FOTOS, FOTOS_SECTOR } from "@/lib/fotos";
import { preguntasDe } from "@/lib/resultados";
import { useTalento } from "@/lib/store";
import { dec, espera, foto, plural, puntaje } from "@/lib/util";
import SelectorEmpresa from "./SelectorEmpresa";
import { Sobre } from "./three";
import { Cargando, Vacio } from "./ui";

type Fase = "inicio" | "preguntas" | "comentario" | "enviando" | "listo";

export default function Responder() {
  const { e, d, empresa, aviso } = useTalento();
  const abierta = useMemo(() => pedirEncuestas(e.sesion, e.encuestas).find((x) => x.estado === "Abierta") ?? null, [e.sesion, e.encuestas]);
  const pendientes = useMemo(() => (abierta ? e.personal.filter((p) => p.empresaId === e.sesion && !abierta.usados.includes(p.id)).sort((a, b) => a.nombre.localeCompare(b.nombre)) : []), [abierta, e.personal, e.sesion]);
  const [quien, setQuien] = useState("");
  const [fase, setFase] = useState<Fase>("inicio");
  const [i, setI] = useState(0);
  const [valores, setValores] = useState<number[]>([]);
  const [comentario, setComentario] = useState("");
  const [envios, setEnvios] = useState(0);
  const [ultima, setUltima] = useState<string | null>(null);
  const [ultimoEnlace, setUltimoEnlace] = useState<string | null>(null);
  const cuerpo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuien("");
    setFase("inicio");
    setI(0);
    setValores([]);
    setComentario("");
    setUltima(null);
    setUltimoEnlace(null);
  }, [e.sesion, abierta?.id]);
  useEffect(() => {
    cuerpo.current?.scrollTo({ top: 0 });
  }, [fase, i]);

  if (!e.listo || !empresa)
    return (
      <div className="pagina">
        <Cargando filas={6} />
      </div>
    );
  if (!abierta)
    return (
      <div className="pagina entra">
        <SelectorEmpresa />
        <Vacio icono={<MailOpen size={26} />} titulo="No hay una encuesta abierta" texto={`${empresa.nombre} no tiene enlaces por responder en este momento.`}>
          <Link href="/empresa" className="btn btn-sec">
            Ver encuestas
          </Link>
        </Vacio>
      </div>
    );

  const preguntas = preguntasDe(abierta, e.cuestionarios);
  const escala = e.cuestionarios.find((q) => q.id === abierta.cuestionarioId)!.escala;
  const persona = pendientes.find((p) => p.id === quien) ?? null;
  const hechas = valores.filter(Boolean).length;
  const portada = empresa.id === "arupo" ? FOTOS.fabrica : FOTOS_SECTOR[empresa.sector];

  const marcar = async (v: number) => {
    const n = [...valores];
    n[i] = v;
    setValores(n);
    const actual = i;
    await espera(260);
    if (actual < preguntas.length - 1) setI(actual + 1);
    else setFase("comentario");
  };

  const enviar = async () => {
    if (!persona) return;
    setFase("enviando");
    setEnvios((x) => x + 1);
    await espera(1500);
    // el código se genera al azar y el lugar en la lista también: ninguno dice quién fue ni cuándo
    const id = crypto.randomUUID().slice(0, 8);
    d({
      t: "encuesta-responder",
      id: abierta.id,
      personaId: persona.id,
      lugar: Math.floor(Math.random() * (abierta.respuestas.length + 1)),
      respuesta: { id, area: persona.area, antiguedad: persona.antiguedad, valores, comentario: comentario.trim() || null },
    });
    setUltima(id);
    setUltimoEnlace(persona.nombre);
    setFase("listo");
    aviso("Respuesta recibida, sin nombre.");
  };

  const otra = () => {
    setQuien("");
    setFase("inicio");
    setI(0);
    setValores([]);
    setComentario("");
  };

  // se muestran algunas respuestas de la caja; la recién llegada aparece en cualquier puesto
  const muestra = (() => {
    const pos = ultima ? abierta.respuestas.findIndex((r) => r.id === ultima) : -1;
    const desde = pos < 0 ? 0 : Math.max(0, Math.min(abierta.respuestas.length - 6, pos - 3));
    return abierta.respuestas.slice(desde, desde + 6);
  })();
  const enlaces = e.personal.filter((p) => p.empresaId === e.sesion).sort((a, b) => a.nombre.localeCompare(b.nombre));
  const centro = ultimoEnlace ? enlaces.findIndex((p) => p.nombre === ultimoEnlace) : 2;
  const verEnlaces = enlaces.slice(Math.max(0, Math.min(enlaces.length - 6, centro - 2)), Math.max(0, Math.min(enlaces.length - 6, centro - 2)) + 6);

  return (
    <div className="pagina entra">
      <SelectorEmpresa />
      <div className="pagina-cab">
        <div>
          <h1>Responder una encuesta</h1>
          <p>Así la recibe un colaborador en su celular, y esto es lo que se guarda al enviarla.</p>
        </div>
      </div>

      <div className="responder grid">
        <div className="celular">
          <div className="celular-pantalla">
            <div className="celular-barra">
              <span>{empresa.nombre}</span>
              <Lock size={13} />
            </div>
            {fase === "preguntas" ? (
              <div className="celular-avance">
                <div style={{ width: `${(hechas / preguntas.length) * 100}%` }} />
              </div>
            ) : null}
            <div className="celular-cuerpo" ref={cuerpo}>
              {fase === "inicio" ? (
                <div className="cel-inicio entra-suave">
                  {portada ? <img src={foto(portada, 640, 320)} alt={empresa.sector} width={320} height={160} /> : null}
                  <h2>{abierta.nombre}</h2>
                  <p>{preguntas.length} afirmaciones, menos de tres minutos. Su nombre no se guarda con la respuesta.</p>
                  <label className="campo">
                    <span>Enlace personal de</span>
                    <select className="entrada" aria-label="Enlace personal de" value={quien} onChange={(ev) => setQuien(ev.target.value)}>
                      <option value="">Elija a un colaborador</option>
                      {pendientes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre}, {p.area}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button type="button" className="btn btn-pri btn-g" disabled={!persona} onClick={() => setFase("preguntas")}>
                    Empezar <ArrowRight size={17} />
                  </button>
                  {pendientes.length === 0 ? <p className="ayuda">Todas las personas ya respondieron.</p> : null}
                </div>
              ) : null}

              {fase === "preguntas" ? (
                <div className="cel-pregunta entra-suave" key={i}>
                  <small>
                    {i + 1} de {preguntas.length}
                  </small>
                  <h3>{preguntas[i].texto}</h3>
                  <div className="cel-opciones" role="radiogroup" aria-label="Respuesta">
                    {escala.map((s, k) => (
                      <button key={s} type="button" role="radio" aria-checked={valores[i] === k + 1} className={`cel-opcion ${valores[i] === k + 1 ? "marcada" : ""}`} onClick={() => marcar(k + 1)}>
                        <i>{valores[i] === k + 1 ? <Check size={14} strokeWidth={3} /> : k + 1}</i>
                        {s}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="btn btn-fant" onClick={() => (i === 0 ? setFase("inicio") : setI(i - 1))}>
                    <ArrowLeft size={16} /> Volver
                  </button>
                </div>
              ) : null}

              {fase === "comentario" ? (
                <div className="cel-pregunta entra-suave">
                  <small>Último paso, opcional</small>
                  <h3>Cuéntenos algo más, si quiere</h3>
                  <textarea className="entrada" rows={4} maxLength={240} aria-label="Comentario" value={comentario} placeholder="Evite nombres o detalles que permitan reconocerlo." onChange={(ev) => setComentario(ev.target.value)} />
                  <button type="button" className="btn btn-pri btn-g" onClick={enviar}>
                    <Send size={17} /> Enviar sin mi nombre
                  </button>
                  <button
                    type="button"
                    className="btn btn-fant"
                    onClick={() => {
                      setI(preguntas.length - 1);
                      setFase("preguntas");
                    }}
                  >
                    <ArrowLeft size={16} /> Volver
                  </button>
                </div>
              ) : null}

              {fase === "enviando" ? (
                <div className="cel-fin entra-suave">
                  <Shuffle size={34} className="gira" />
                  <h3>Separando su nombre</h3>
                  <p>El enlace se marca como usado y la respuesta entra mezclada con las demás.</p>
                </div>
              ) : null}

              {fase === "listo" ? (
                <div className="cel-fin entra-suave">
                  <CheckCircle2 size={44} />
                  <h3>Gracias por responder</h3>
                  <p>Su enlace ya no funciona. Los resultados se publican cuando la encuesta cierre.</p>
                  <button type="button" className="btn btn-sec" onClick={otra}>
                    Responder con otro enlace
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="separa">
          <section className="panel panel-escena">
            <div className="sobre-caja">
              <Sobre avance={preguntas.length ? hechas / preguntas.length : 0} envios={envios} />
            </div>
          </section>
          <div className="cajas grid">
            <section className="panel caja-enlaces">
              <h2 className="panel-t">
                <Link2 size={17} /> Lista de enlaces
              </h2>
              <p className="ayuda">Sirve para no repetir y para recordar. No tiene respuestas. Talento Humano solo ve el total.</p>
              <ul>
                {verEnlaces.map((p) => {
                  const usado = abierta.usados.includes(p.id);
                  return (
                    <li key={p.id} className={p.nombre === ultimoEnlace ? "nuevo" : ""}>
                      <span>{p.nombre}</span>
                      <em className={usado ? "ok" : ""}>{usado ? "usado" : "pendiente"}</em>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section className="panel caja-respuestas">
              <h2 className="panel-t">
                <Inbox size={17} /> Caja de respuestas
              </h2>
              <p className="ayuda">{plural(abierta.respuestas.length, "respuesta", "respuestas")}, sin nombre, sin hora y en orden mezclado.</p>
              <ul>
                {muestra.map((r) => (
                  <li key={r.id} className={r.id === ultima ? "nuevo" : ""}>
                    <span>{r.area}</span>
                    <em>{dec(puntaje(r.valores, preguntas), 1)}</em>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <p className="nota-linea">
            <ShieldCheck size={15} /> Este detalle se muestra aquí para explicar el recorrido. Una empresa nunca ve respuestas una por una, solo grupos protegidos.
          </p>
        </div>
      </div>
    </div>
  );
}
