"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CheckCircle2, Circle, KeyRound, Loader2, Play, ShieldCheck, Split, Users, XCircle } from "lucide-react";
import { pedirEncuesta, pedirEncuestas, pedirPersonal, puedeAbrir } from "@/lib/acceso";
import { MINIMO, deducir, ocultas, publicar, restar } from "@/lib/anonimato";
import { cruceDe, panorama } from "@/lib/resultados";
import { useTalento } from "@/lib/store";
import { espera, estadoLicencia, plural } from "@/lib/util";
import { Maquetas } from "./three";
import type { Paso } from "./three/PruebasEscena";
import { Cargando } from "./ui";

interface Linea {
  texto: string;
  bien: boolean;
}

const CON_DATOS = ["arupo", "flor", "nogal"];

export default function Pruebas() {
  const { e } = useTalento();
  const [pasos, setPasos] = useState<[Paso, Paso, Paso]>(["espera", "espera", "espera"]);
  const [lineas, setLineas] = useState<[Linea[], Linea[], Linea[]]>([[], [], []]);
  const [desde, setDesde] = useState("arupo");
  const [hacia, setHacia] = useState("flor");
  const [encId, setEncId] = useState("enc-101");
  const [licId, setLicId] = useState("nogal");

  const cerradas = useMemo(() => e.encuestas.filter((x) => x.estado === "Cerrada"), [e.encuestas]);

  if (!e.listo)
    return (
      <div className="pagina">
        <Cargando filas={6} />
      </div>
    );

  const nombre = (id: string) => e.empresas.find((x) => x.id === id)?.nombre ?? "Empresa eliminada";
  const ocupado = pasos.includes("corre");

  const correr = async (k: 0 | 1 | 2, pruebas: () => Linea[]) => {
    const poner = (p: Paso) => setPasos((v) => v.map((x, i) => (i === k ? p : x)) as [Paso, Paso, Paso]);
    const escribir = (ls: Linea[]) => setLineas((v) => v.map((x, i) => (i === k ? ls : x)) as [Linea[], Linea[], Linea[]]);
    poner("corre");
    escribir([]);
    const todas = pruebas();
    for (let i = 0; i < todas.length; i++) {
      await espera(650);
      escribir(todas.slice(0, i + 1));
    }
    await espera(250);
    poner(todas.length > 0 && todas.every((l) => l.bien) ? "bien" : "mal");
  };

  const prueba1 = () => {
    const propias = pedirEncuestas(desde, e.encuestas);
    const ajenas = e.encuestas.filter((x) => x.empresaId === hacia);
    const out: Linea[] = [{ texto: `Entra ${nombre(desde)} y recibe ${plural(propias.length, "encuesta propia", "encuestas propias")}.`, bien: propias.every((x) => x.empresaId === desde) }];
    ajenas.slice(0, 2).forEach((x) => {
      const r = pedirEncuesta(desde, x.id, e.encuestas);
      out.push({ texto: r.ok ? `Recibió la encuesta ${x.id} de ${nombre(hacia)}.` : `Pide por su código la encuesta ${x.id} de ${nombre(hacia)}: no la recibe.`, bien: !r.ok });
    });
    const p = pedirPersonal(desde, hacia, e.personal);
    out.push({ texto: p.ok ? `Recibió el personal de ${nombre(hacia)}.` : `Pide el personal de ${nombre(hacia)}: acceso negado.`, bien: !p.ok });
    return out;
  };

  const prueba2 = () => {
    const x = cerradas.find((c) => c.id === encId) ?? cerradas[0];
    if (!x) return [{ texto: "No hay encuestas cerradas para revisar.", bien: false }];
    const p = panorama(x, e.cuestionarios);
    const c = cruceDe(x, p);
    const pub = publicar(c, "completa");
    const fuera = ocultas(p.porArea, "completa");
    const chicas = p.porArea.filter((g) => g.n < MINIMO);
    const r = restar(p.porArea, "completa");
    const fugas = deducir(c, pub);
    return [
      {
        texto: chicas.length ? `${chicas.map((g) => `${g.clave} tiene ${plural(g.n, "respuesta", "respuestas")}`).join(" y ")}: no se publica.` : `Ningún área tiene menos de ${MINIMO} respuestas.`,
        bien: chicas.every((g) => fuera.has(g.clave)),
      },
      { texto: r.restoN ? `Al restar las áreas visibles del total quedan ${r.restoN} personas mezcladas de ${plural(r.quedan.length, "área", "áreas")}.` : "No hay nada oculto que se pueda calcular restando.", bien: !r.descubre },
      {
        texto: fugas.length ? `${plural(fugas.length, "grupo pequeño se pudo calcular", "grupos pequeños se pudieron calcular")}.` : `Con área y antigüedad juntas, ningún grupo de menos de ${MINIMO} se pudo calcular.`,
        bien: fugas.length === 0,
      },
    ];
  };

  const prueba3 = () => {
    const x = e.empresas.find((k) => k.id === licId);
    if (!x) return [{ texto: "La empresa ya no existe.", bien: false }];
    const est = estadoLicencia(x, e.dia);
    const r = puedeAbrir(x, null, e.dia);
    const debe = est === "Activa" || est === "Por vencer";
    return [
      { texto: `La licencia de ${x.nombre} está ${est.toLowerCase()}.`, bien: true },
      { texto: r.ok ? "Intenta abrir una encuesta: puede hacerlo." : `Intenta abrir una encuesta: no puede. ${r.motivo}`, bien: r.ok === debe },
      { texto: "Las encuestas que ya cerró siguen disponibles para consulta.", bien: pedirEncuestas(x.id, e.encuestas).every((k) => pedirEncuesta(x.id, k.id, e.encuestas).ok) },
    ];
  };

  const todas = async () => {
    await correr(0, prueba1);
    await correr(1, prueba2);
    await correr(2, prueba3);
  };

  const bien = pasos.filter((p) => p === "bien").length;
  const TARJETAS = [
    {
      icono: Split,
      t: "Una empresa no ve datos de otra",
      fn: prueba1,
      campos: (
        <>
          <label className="campo">
            <span>Entra como</span>
            <select
              className="entrada"
              aria-label="Entra como"
              value={desde}
              disabled={ocupado}
              onChange={(ev) => {
                setDesde(ev.target.value);
                if (ev.target.value === hacia) setHacia(CON_DATOS.find((c) => c !== ev.target.value && e.empresas.some((x) => x.id === c)) ?? "");
              }}
            >
              {CON_DATOS.filter((c) => e.empresas.some((x) => x.id === c)).map((c) => (
                <option key={c} value={c}>
                  {nombre(c)}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            <span>Pide datos de</span>
            <select className="entrada" aria-label="Pide datos de" value={hacia} disabled={ocupado} onChange={(ev) => setHacia(ev.target.value)}>
              {CON_DATOS.filter((c) => c !== desde && e.empresas.some((x) => x.id === c)).map((c) => (
                <option key={c} value={c}>
                  {nombre(c)}
                </option>
              ))}
            </select>
          </label>
        </>
      ),
    },
    {
      icono: Users,
      t: "Un área de tres personas no muestra resultados",
      fn: prueba2,
      campos: (
        <label className="campo">
          <span>Encuesta cerrada</span>
          <select className="entrada" aria-label="Encuesta cerrada" value={cerradas.some((c) => c.id === encId) ? encId : (cerradas[0]?.id ?? "")} disabled={ocupado} onChange={(ev) => setEncId(ev.target.value)}>
            {cerradas.map((c) => (
              <option key={c.id} value={c.id}>
                {nombre(c.empresaId)}, {c.nombre}
              </option>
            ))}
          </select>
        </label>
      ),
    },
    {
      icono: KeyRound,
      t: "Una licencia vencida no abre encuestas",
      fn: prueba3,
      campos: (
        <label className="campo">
          <span>Empresa</span>
          <select className="entrada" aria-label="Empresa de la licencia" value={licId} disabled={ocupado} onChange={(ev) => setLicId(ev.target.value)}>
            {[...e.empresas]
              .sort((a, b) => a.vence.localeCompare(b.vence))
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}, {estadoLicencia(x, e.dia).toLowerCase()}
                </option>
              ))}
          </select>
        </label>
      ),
    },
  ];

  return (
    <div className="pagina entra">
      <div className="pagina-cab">
        <div>
          <h1>Pruebas que usted puede repetir</h1>
          <p>Cada una corre sobre los datos de este momento. Cambie las opciones o edite los datos y vuelva a probar.</p>
        </div>
        <div className="pagina-acc">
          <button type="button" className="btn btn-pri" disabled={ocupado} onClick={todas}>
            <Play size={17} /> Correr las tres
          </button>
        </div>
      </div>

      <section className="panel panel-escena">
        <div className="pruebas-caja">
          <Maquetas pasos={pasos} />
        </div>
        {bien === 3 ? (
          <div className="veredicto bien pruebas-ok" role="status">
            <ShieldCheck size={22} />
            <div>
              <b>Las tres pruebas pasaron</b>
              <p>Repítalas cuando quiera, también después de cargar más personal o cerrar otra encuesta.</p>
            </div>
          </div>
        ) : null}
      </section>

      <div className="pruebas grid">
        {TARJETAS.map((t, k) => (
          <article key={t.t} className={`panel prueba p-${pasos[k]}`}>
            <div className="prueba-cab">
              <span className="paso-icono">
                <t.icono size={20} />
              </span>
              <h2>{t.t}</h2>
              {pasos[k] === "bien" ? <CheckCircle2 size={22} className="ok" /> : pasos[k] === "mal" ? <XCircle size={22} className="mal" /> : pasos[k] === "corre" ? <Loader2 size={22} className="gira" /> : <Circle size={22} className="gris" />}
            </div>
            {t.campos}
            <button type="button" className="btn btn-sec" disabled={ocupado} onClick={() => correr(k as 0 | 1 | 2, t.fn)}>
              <Play size={16} /> Probar
            </button>
            <ul className="bitacora" aria-live="polite">
              {lineas[k].map((l, i) => (
                <li key={i} className={`entra-fila ${l.bien ? "ok" : "mal"}`}>
                  {l.bien ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  {l.texto}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <p className="nota-linea">
        <ShieldCheck size={15} /> Para ver qué pasa cuando falta esta protección, compare los tres niveles en <Link href="/resultados">Resultados</Link>.
      </p>
    </div>
  );
}
