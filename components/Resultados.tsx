"use client";

import { useEffect, useMemo, useState } from "react";
import { Calculator, Download, Eye, EyeOff, Lock, MessageSquareText, RotateCcw, ScanSearch, ShieldAlert, ShieldCheck, TrendingDown, TrendingUp, Users } from "lucide-react";
import { MINIMO, deducir, media, ocultas, publicar, restar, type Hallazgo, type Nivel } from "@/lib/anonimato";
import { pedirEncuestas } from "@/lib/acceso";
import { tono } from "@/lib/colores";
import { descargar, informePdf } from "@/lib/informe";
import { cruceDe, panorama } from "@/lib/resultados";
import { useTalento } from "@/lib/store";
import { dec, espera, fecha, pct, plural, sinAcentos } from "@/lib/util";
import SelectorEmpresa from "./SelectorEmpresa";
import { Torre } from "./three";
import { Cargando, Vacio } from "./ui";

const NIVELES: { id: Nivel; t: string; x: string }[] = [
  { id: "ninguna", t: "Sin protección", x: "Se publica todo, también las áreas de pocas personas." },
  { id: "basica", t: "Ocultar áreas pequeñas", x: `Se esconden solo las que tienen menos de ${MINIMO} respuestas.` },
  { id: "completa", t: "Protección completa", x: "Se esconde también lo que permitiría calcularlas." },
];

const calor = (v: number) => {
  const k = Math.max(0, Math.min(1, (v - 1.5) / 3));
  return k < 0.5 ? `color-mix(in srgb, #f0b79f ${Math.round((1 - k * 2) * 100)}%, #f6efdc)` : `color-mix(in srgb, #8cc9bd ${Math.round((k - 0.5) * 200)}%, #f6efdc)`;
};

export default function Resultados() {
  const { e, empresa, aviso } = useTalento();
  const propias = useMemo(() => pedirEncuestas(e.sesion, e.encuestas), [e.sesion, e.encuestas]);
  const cerradas = propias.filter((x) => x.estado === "Cerrada").sort((a, b) => b.cierre.localeCompare(a.cierre));
  const abiertas = propias.filter((x) => x.estado === "Abierta");
  const [sel, setSel] = useState<string | null>(null);
  const [nivel, setNivel] = useState<Nivel>("basica");
  const [restando, setRestando] = useState(false);
  const [hallazgos, setHallazgos] = useState<Hallazgo[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [bajando, setBajando] = useState(false);
  const [vista, setVista] = useState<"areas" | "cruce" | "comentarios">("areas");

  const x = cerradas.find((c) => c.id === sel) ?? cerradas[0] ?? null;
  const p = useMemo(() => (x ? panorama(x, e.cuestionarios) : null), [x, e.cuestionarios]);
  const cruce = useMemo(() => (x && p ? cruceDe(x, p) : null), [x, p]);
  const pub = useMemo(() => (cruce ? publicar(cruce, nivel) : null), [cruce, nivel]);
  const fuera = useMemo(() => (p ? ocultas(p.porArea, nivel) : new Set<string>()), [p, nivel]);
  const resta = useMemo(() => (p ? restar(p.porArea, nivel) : null), [p, nivel]);
  const anterior = useMemo(() => {
    if (!x) return null;
    const y = propias.filter((c) => c.estado === "Cerrada" && c.modulo === x.modulo && c.cierre < x.cierre).sort((a, b) => b.cierre.localeCompare(a.cierre))[0];
    return y ? { enc: y, p: y.version === x.version ? panorama(y, e.cuestionarios) : null } : null;
  }, [x, propias, e.cuestionarios]);

  // al cambiar de encuesta o de nivel, la cuenta empieza de cero
  useEffect(() => {
    setRestando(false);
    setHallazgos(null);
  }, [x?.id, nivel]);

  if (!e.listo)
    return (
      <div className="pagina">
        <Cargando filas={7} />
      </div>
    );
  if (!x || !p || !cruce || !pub || !resta || !empresa)
    return (
      <div className="pagina">
        <SelectorEmpresa />
        <Vacio icono={<Lock size={26} />} titulo="Todavía no hay resultados" texto="Los resultados aparecen cuando se cierra una encuesta. Mientras está abierta solo se ve la participación." />
      </div>
    );

  const bloques = p.porArea.map((g, i) => ({ clave: g.clave, n: g.n, valor: dec(media(g)), color: tono(i), oculta: fuera.has(g.clave) }));
  const textoResto = resta.quedan.length === 0 ? "" : resta.descubre ? `${resta.quedan.join(" y ")}: cerca de ${dec(resta.restoMedia, 1)}` : `${resta.restoN} personas mezcladas`;
  const comentarios = x.respuestas.filter((r) => r.comentario);

  const buscar = async () => {
    setBuscando(true);
    setHallazgos(null);
    await espera(900);
    setHallazgos(deducir(cruce, pub));
    setBuscando(false);
  };

  const bajar = async () => {
    setBajando(true);
    try {
      const [bytes] = await Promise.all([informePdf(empresa, x, p, e.dia), espera(600)]);
      descargar(bytes, `${sinAcentos(`${empresa.nombre} ${x.nombre}`).replace(/[^a-z0-9]+/g, "-")}.pdf`, "application/pdf");
      aviso("Informe listo, con la protección completa.");
    } catch {
      aviso("No se pudo crear el informe. Inténtelo otra vez.", "alerta");
    } finally {
      setBajando(false);
    }
  };

  return (
    <div className="pagina entra">
      <SelectorEmpresa />
      <div className="pagina-cab">
        <div>
          <h1>Resultados</h1>
          <p>
            {x.nombre}. Del {fecha(x.inicio)} al {fecha(x.cierre)}, cuestionario versión {x.version}.
          </p>
        </div>
        <div className="pagina-acc">
          <select className="entrada" aria-label="Encuesta" value={x.id} onChange={(ev) => setSel(ev.target.value)}>
            {cerradas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-pri" onClick={bajar} disabled={bajando}>
            <Download size={17} className={bajando ? "salta" : ""} /> {bajando ? "Preparando" : "Informe PDF"}
          </button>
        </div>
      </div>

      {abiertas.length > 0 ? (
        <p className="nota-linea">
          <Lock size={15} /> {abiertas.map((a) => a.nombre).join(", ")} sigue abierta. Sus resultados aparecen al cerrarla, para que nadie pueda comparar el antes y el después de una respuesta.
        </p>
      ) : null}

      <div className="cifras grid">
        <div className="cifra">
          <small>Índice general</small>
          <b>{dec(p.indice)}</b>
          <span>en una escala de 1 a 5</span>
        </div>
        <div className="cifra">
          <small>Participación</small>
          <b>{pct(p.n, x.invitados)} %</b>
          <span>
            {p.n} de {x.invitados} personas
          </span>
        </div>
        <div className="cifra">
          <small>Frente al ciclo anterior</small>
          {anterior?.p ? (
            <>
              <b className={p.indice >= anterior.p.indice ? "sube" : "baja"}>
                {p.indice >= anterior.p.indice ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
                {p.indice >= anterior.p.indice ? "+" : ""}
                {dec(p.indice - anterior.p.indice)}
              </b>
              <span>{anterior.enc.nombre}, misma versión</span>
            </>
          ) : anterior ? (
            <>
              <b>Sin comparar</b>
              <span>El cuestionario cambió de versión</span>
            </>
          ) : (
            <>
              <b>Primer ciclo</b>
              <span>Servirá de base para el próximo</span>
            </>
          )}
        </div>
        <div className="cifra">
          <small>Áreas protegidas</small>
          <b>{fuera.size}</b>
          <span>{fuera.size ? [...fuera].join(" y ") : "Todas se publican"}</span>
        </div>
      </div>

      <section className="panel laboratorio">
        <div className="lab-cab">
          <div>
            <span className="sobretitulo">Compare los tres niveles</span>
            <h2>La resta que delata a un área pequeña</h2>
          </div>
          <p className="lab-nota">
            <ShieldCheck size={16} /> El informe PDF siempre sale con la protección completa.
          </p>
        </div>
        <div className="niveles" role="radiogroup" aria-label="Nivel de protección">
          {NIVELES.map((k) => (
            <button key={k.id} type="button" role="radio" aria-checked={nivel === k.id} className={`nivel n-${k.id} ${nivel === k.id ? "activo" : ""}`} onClick={() => setNivel(k.id)}>
              <b>
                {k.id === "ninguna" ? <Eye size={17} /> : k.id === "basica" ? <EyeOff size={17} /> : <ShieldCheck size={17} />}
                {k.t}
              </b>
              <span>{k.x}</span>
            </button>
          ))}
        </div>

        <div className="lab-cuerpo">
          <div className="lab-escena">
            <Torre bloques={bloques} restando={restando} descubre={resta.descubre} resto={textoResto} />
          </div>
          <div className="lab-cuenta">
            <div className="cuenta">
              <div className="cuenta-fila cuenta-total">
                <span>Toda la empresa</span>
                <span>{resta.total.n} personas</span>
                <b>{dec(resta.total.media)}</b>
              </div>
              {resta.quitadas.map((g, i) => (
                <div key={g.clave} className={`cuenta-fila ${restando ? "quitada" : ""}`} style={{ transitionDelay: restando ? `${i * 420}ms` : "0ms" }}>
                  <span>
                    <i style={{ background: bloques.find((k) => k.clave === g.clave)?.color }} /> {g.clave}
                  </span>
                  <span>{g.n}</span>
                  <b>{dec(g.media)}</b>
                </div>
              ))}
              {resta.quedan.map((k) => (
                <div key={k} className="cuenta-fila cuenta-oculta">
                  <span>
                    <Lock size={14} /> {k}
                  </span>
                  <span>oculta</span>
                  <b>?</b>
                </div>
              ))}
            </div>

            {resta.quedan.length === 0 ? (
              p.porArea.some((g) => g.n < MINIMO) ? (
                <div className="veredicto mal">
                  <ShieldAlert size={22} />
                  <div>
                    <b>No hace falta calcular nada</b>
                    <p>
                      {p.porArea
                        .filter((g) => g.n < MINIMO)
                        .map((g) => `${g.clave}, con ${plural(g.n, "persona", "personas")}, aparece con ${dec(media(g))}`)
                        .join(". ")}
                      .
                    </p>
                  </div>
                </div>
              ) : (
                <div className="veredicto bien">
                  <ShieldCheck size={22} />
                  <div>
                    <b>Ningún área es pequeña</b>
                    <p>Todas tienen {MINIMO} respuestas o más, así que se publican completas.</p>
                  </div>
                </div>
              )
            ) : (
              <>
                <button type="button" className={`btn btn-g ${restando ? "btn-sec" : "btn-pri"}`} onClick={() => setRestando((v) => !v)}>
                  {restando ? <RotateCcw size={18} /> : <Calculator size={18} />}
                  {restando ? "Volver a empezar" : "Restar las áreas visibles"}
                </button>
                {restando ? (
                  <div className={`veredicto ${resta.descubre ? "mal" : "bien"}`} style={{ animationDelay: `${resta.quitadas.length * 430 + 300}ms` }} role="status">
                    {resta.descubre ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />}
                    <div>
                      {resta.descubre ? (
                        <>
                          <b>
                            {resta.quedan[0]} quedó al descubierto: cerca de {dec(resta.restoMedia, 1)}
                          </b>
                          <p>Quedan {plural(resta.restoN, "persona", "personas")} y su promedio, con un pequeño margen por el redondeo. Bastaron el total y las otras áreas.</p>
                        </>
                      ) : (
                        <>
                          <b>Queda una mezcla de {resta.restoN} personas</b>
                          <p>{resta.quedan.join(" y ")} salen juntas. La resta no alcanza para separarlas.</p>
                        </>
                      )}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      </section>

      <div className="tabs" role="tablist">
        {(
          [
            ["areas", "Por área", Users],
            ["cruce", "Área y antigüedad", ScanSearch],
            ["comentarios", "Comentarios", MessageSquareText],
          ] as const
        ).map(([id, t, Icono]) => (
          <button key={id} type="button" role="tab" aria-selected={vista === id} className={`tab ${vista === id ? "activo" : ""}`} onClick={() => setVista(id)}>
            <Icono size={16} /> {t}
          </button>
        ))}
      </div>

      {vista === "areas" ? (
        <section className="panel">
          <div className="tabla-caja">
            <table className="tabla mapa">
              <thead>
                <tr>
                  <th>Área</th>
                  <th className="num">Personas</th>
                  <th className="num">Índice</th>
                  {p.dims.map((d) => (
                    <th key={d} className="num">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="fila-total">
                  <td>Toda la empresa</td>
                  <td className="num">{p.n}</td>
                  <td className="num">
                    <b>{dec(p.indice)}</b>
                  </td>
                  {p.dims.map((d) => (
                    <td key={d} className="num celda" style={{ background: calor(p.porDim[d].general) }}>
                      {dec(p.porDim[d].general)}
                      {anterior?.p ? (
                        <small className={p.porDim[d].general >= anterior.p.porDim[d].general ? "sube" : "baja"}>
                          {p.porDim[d].general >= anterior.p.porDim[d].general ? "+" : ""}
                          {dec(p.porDim[d].general - anterior.p.porDim[d].general, 1)}
                        </small>
                      ) : null}
                    </td>
                  ))}
                </tr>
                {p.porArea.map((g, i) =>
                  fuera.has(g.clave) ? (
                    <tr key={g.clave} className="fila-oculta">
                      <td>
                        <i className="punto" style={{ background: tono(i) }} /> {g.clave}
                      </td>
                      <td colSpan={2 + p.dims.length}>
                        <span className="protegida">
                          <Lock size={14} /> Protegida, no se publica
                        </span>
                      </td>
                    </tr>
                  ) : (
                    <tr key={g.clave} className={g.n < MINIMO ? "fila-riesgo" : ""}>
                      <td>
                        <i className="punto" style={{ background: tono(i) }} /> {g.clave}
                      </td>
                      <td className="num">{g.n}</td>
                      <td className="num">
                        <b>{dec(media(g))}</b>
                      </td>
                      {p.dims.map((d) => (
                        <td key={d} className="num celda" style={{ background: calor(p.porDim[d].areas[g.clave]) }}>
                          {dec(p.porDim[d].areas[g.clave])}
                        </td>
                      ))}
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {vista === "cruce" ? (
        <section className="panel">
          <div className="cruce-cab">
            <p>
              Cruzar dos datos achica los grupos muy rápido. Este botón toma solo los números publicados en la tabla y trata de despejar los que faltan, con todas las sumas posibles por fila y por columna.
            </p>
            <button type="button" className="btn btn-pri" onClick={buscar} disabled={buscando}>
              <ScanSearch size={17} className={buscando ? "gira" : ""} /> {buscando ? "Calculando" : "Intentar deducir"}
            </button>
          </div>
          <div className="tabla-caja">
            <table className="tabla cruce">
              <thead>
                <tr>
                  <th>Área</th>
                  {cruce.cols.map((c) => (
                    <th key={c} className="num">
                      {c}
                    </th>
                  ))}
                  <th className="num">Total del área</th>
                </tr>
              </thead>
              <tbody>
                {cruce.filas.map((f, i) => (
                  <tr key={f}>
                    <td>{f}</td>
                    {cruce.cols.map((c, j) => {
                      const g = cruce.celdas[i][j];
                      const halla = hallazgos?.some((h) => h.filas.includes(f) && (h.cols.length === 0 || h.cols.includes(c)) && g.n > 0);
                      return (
                        <td key={c} className={`num celda-cruce ${pub.celda[i][j] ? "" : "tapada"} ${halla ? "hallada" : ""}`}>
                          {pub.celda[i][j] ? (
                            g.n ? (
                              <>
                                {dec(media(g))} <small>{plural(g.n, "persona", "personas")}</small>
                              </>
                            ) : (
                              <small>sin respuestas</small>
                            )
                          ) : (
                            <Lock size={14} aria-label="Protegida" />
                          )}
                        </td>
                      );
                    })}
                    <td className={`num celda-cruce ${pub.fila[i] ? "" : "tapada"}`}>
                      {pub.fila[i] ? (
                        <>
                          <b>{dec(media(cruce.filaTot[i]))}</b> <small>{plural(cruce.filaTot[i].n, "persona", "personas")}</small>
                        </>
                      ) : (
                        <Lock size={14} aria-label="Protegida" />
                      )}
                    </td>
                  </tr>
                ))}
                <tr className="fila-total">
                  <td>Toda la empresa</td>
                  {cruce.cols.map((c, j) => (
                    <td key={c} className={`num celda-cruce ${pub.col[j] ? "" : "tapada"}`}>
                      {pub.col[j] ? (
                        <>
                          {dec(media(cruce.colTot[j]))} <small>{plural(cruce.colTot[j].n, "persona", "personas")}</small>
                        </>
                      ) : (
                        <Lock size={14} aria-label="Protegida" />
                      )}
                    </td>
                  ))}
                  <td className="num celda-cruce">
                    <b>{dec(media(cruce.total))}</b> <small>{plural(cruce.total.n, "persona", "personas")}</small>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {hallazgos ? (
            hallazgos.length ? (
              <div className="hallazgos" role="status">
                <b>
                  <ShieldAlert size={18} /> {plural(hallazgos.length, "grupo pequeño descubierto", "grupos pequeños descubiertos")}
                </b>
                <ul>
                  {hallazgos.map((h, i) => (
                    <li key={i} className="entra-fila" style={{ animationDelay: `${i * 70}ms` }}>
                      <span>
                        {h.filas.join(" y ")}
                        {h.cols.length ? `, ${h.cols.join(" y ").toLowerCase()}` : ", toda el área"}
                      </span>
                      <span>
                        {plural(h.n, "persona", "personas")}, promedio {dec(h.media, 1)}
                      </span>
                      <em>{h.aLaVista ? "estaba a la vista" : "se calculó"}</em>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="veredicto bien" role="status">
                <ShieldCheck size={22} />
                <div>
                  <b>No se pudo despejar ningún grupo pequeño</b>
                  <p>
                    Ninguna celda y ninguna combinación de una misma fila o columna con menos de {MINIMO} personas sale de los números publicados.
                  </p>
                </div>
              </div>
            )
          ) : null}
        </section>
      ) : null}

      {vista === "comentarios" ? (
        <section className="panel">
          {comentarios.length < MINIMO && nivel !== "ninguna" ? (
            <Vacio icono={<Lock size={24} />} titulo="Comentarios reservados" texto={`Hay menos de ${MINIMO} comentarios, así que no se publican.`} />
          ) : (
            <>
              <p className="nota-linea">
                {nivel === "completa" ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}
                {nivel === "completa"
                  ? "Se leen a nivel de toda la empresa, sin área, sin fecha y en orden mezclado."
                  : nivel === "basica"
                    ? "Cada comentario lleva su área. Donde dice “Área oculta” solo puede ser la que falta en la tabla."
                    : "Cada comentario lleva su área, también los de las áreas pequeñas."}
              </p>
              <ul className="comentarios">
                {comentarios.map((r, i) => {
                  const chica = fuera.has(r.area);
                  return (
                    <li key={r.id} className={`entra-fila ${nivel === "basica" && chica ? "delata" : nivel === "ninguna" && (p.porArea.find((g) => g.clave === r.area)?.n ?? 9) < MINIMO ? "delata" : ""}`} style={{ animationDelay: `${i * 50}ms` }}>
                      <p>{r.comentario}</p>
                      {nivel === "completa" ? null : <span>{chica ? "Área oculta" : r.area}</span>}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </section>
      ) : null}
    </div>
  );
}
