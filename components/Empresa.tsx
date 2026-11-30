"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, BarChart3, Bell, CheckCircle2, ClipboardList, Download, FileSpreadsheet, Lock, Merge, Pencil, Play, Plus, Search, SearchX, Square, Trash2, Upload, UserPlus, Users } from "lucide-react";
import { pedirEncuestas, pedirPersonal, puedeAbrir } from "@/lib/acceso";
import { leerTabla } from "@/lib/excel";
import { MODULOS } from "@/lib/mock/modulos";
import { ANTIGUEDADES } from "@/lib/mock/personal";
import { publicada, useTalento } from "@/lib/store";
import type { Encuesta, ModuloId, Persona } from "@/lib/tipos";
import { diasEntre, espera, fecha, llaveCargo, masDias, pct, plural, sinAcentos } from "@/lib/util";
import SelectorEmpresa from "./SelectorEmpresa";
import { Gente } from "./three";
import { Campo, Cargando, Confirmar, Modal, Paginas, Vacio } from "./ui";

const POR = 10;

interface Lectura {
  archivo: string;
  buenas: Persona[];
  malas: { fila: number; motivo: string }[];
  grupos: { llave: string; variantes: string[]; elegido: string }[];
}

type Forma = Omit<Persona, "id" | "empresaId"> & { id: string | null };

export default function EmpresaVista() {
  const { e, d, empresa, aviso } = useTalento();
  const [tab, setTab] = useState<"encuestas" | "personal">("encuestas");
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [orden, setOrden] = useState<"nombre" | "area" | "cargo">("nombre");
  const [pagina, setPagina] = useState(1);
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [errorArchivo, setErrorArchivo] = useState("");
  const [form, setForm] = useState<Forma | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [borrarP, setBorrarP] = useState<Persona | null>(null);
  const [borrarE, setBorrarE] = useState<Encuesta | null>(null);
  const [cerrar, setCerrar] = useState<Encuesta | null>(null);
  const [nueva, setNueva] = useState<{ modulo: ModuloId; nombre: string; dias: string } | null>(null);
  const [ocupada, setOcupada] = useState<string | null>(null);
  const [bloqueo, setBloqueo] = useState("");
  const entrada = useRef<HTMLInputElement>(null);

  useEffect(() => setPagina(1), [q, area, orden, e.sesion]);
  useEffect(() => {
    setQ("");
    setArea("");
    setBloqueo("");
    setLectura(null);
    setErrorArchivo("");
  }, [e.sesion]);

  const personal = useMemo(() => pedirPersonal(e.sesion, e.sesion, e.personal).dato ?? [], [e.sesion, e.personal]);
  const encuestas = useMemo(() => {
    const peso = { Abierta: 0, Borrador: 1, Cerrada: 2 };
    return [...pedirEncuestas(e.sesion, e.encuestas)].sort((a, b) => peso[a.estado] - peso[b.estado] || b.cierre.localeCompare(a.cierre));
  }, [e.sesion, e.encuestas]);
  const areas = useMemo(() => [...new Set(personal.map((p) => p.area))].sort((a, b) => a.localeCompare(b)), [personal]);
  const filas = useMemo(() => {
    const t = sinAcentos(q);
    return personal.filter((p) => (!area || p.area === area) && (!t || sinAcentos(`${p.nombre} ${p.cargo} ${p.correo}`).includes(t))).sort((a, b) => a[orden].localeCompare(b[orden]) || a.nombre.localeCompare(b.nombre));
  }, [personal, q, area, orden]);

  if (!e.listo || !empresa)
    return (
      <div className="pagina">
        <Cargando filas={7} />
      </div>
    );

  const abierta = encuestas.find((x) => x.estado === "Abierta") ?? null;
  const visibles = filas.slice((pagina - 1) * POR, pagina * POR);

  const abrir = async (x: Encuesta) => {
    const r = puedeAbrir(empresa, x.modulo, e.dia);
    if (!r.ok) {
      setBloqueo(r.motivo);
      aviso(r.motivo, "alerta");
      return;
    }
    if (!personal.length) {
      aviso("Cargue primero el personal.", "alerta");
      return;
    }
    setBloqueo("");
    setOcupada(x.id);
    await espera(900);
    d({ t: "encuesta-abrir", id: x.id });
    setOcupada(null);
    aviso(`Se enviaron ${plural(personal.length, "enlace", "enlaces")}, uno por persona.`);
  };

  const recordar = async (x: Encuesta) => {
    setOcupada(x.id);
    await espera(700);
    d({ t: "encuesta-recordar", id: x.id });
    setOcupada(null);
    aviso(`Recordatorio enviado a ${plural(x.invitados - x.usados.length, "persona pendiente", "personas pendientes")}.`);
  };

  const crear = () => {
    if (!nueva) return;
    const er: Record<string, string> = {};
    if (nueva.nombre.trim().length < 4) er.nombre = "Póngale un nombre a la encuesta.";
    const dias = Number(nueva.dias);
    if (!(dias >= 1 && dias <= 60)) er.dias = "Entre 1 y 60 días.";
    setErrores(er);
    if (Object.keys(er).length) return;
    const c = e.cuestionarios.find((k) => k.modulo === nueva.modulo)!;
    d({
      t: "encuesta-crear",
      e: {
        id: `enc-${crypto.randomUUID().slice(0, 6)}`,
        empresaId: empresa.id,
        modulo: nueva.modulo,
        cuestionarioId: c.id,
        version: publicada(c).n,
        nombre: nueva.nombre.trim(),
        inicio: e.dia,
        cierre: masDias(e.dia, dias),
        estado: "Borrador",
        invitados: personal.length,
        usados: [],
        respuestas: [],
        recordatorios: 0,
      },
    });
    setNueva(null);
    aviso("Encuesta creada. Ábrala cuando quiera enviar los enlaces.");
  };

  const procesar = async (nombre: string, buf: ArrayBuffer) => {
    setLeyendo(true);
    setErrorArchivo("");
    setLectura(null);
    try {
      const [tabla] = await Promise.all([leerTabla(nombre, buf), espera(700)]);
      const cab = (tabla[0] ?? []).map(sinAcentos);
      const col = (...ns: string[]) => cab.findIndex((h) => ns.some((n) => h.startsWith(n)));
      const ix = { nombre: col("nombre"), correo: col("correo", "email", "e-mail"), cargo: col("cargo", "puesto"), area: col("area", "departamento"), ant: col("antiguedad") };
      const faltan = [ix.nombre < 0 && "Nombre", ix.correo < 0 && "Correo", ix.cargo < 0 && "Cargo", ix.area < 0 && "Área"].filter(Boolean);
      if (faltan.length) throw new Error(`Faltan estas columnas: ${faltan.join(", ")}. Puede usar la plantilla.`);
      const vistos = new Set(personal.map((p) => p.correo.toLowerCase()));
      const buenas: Persona[] = [];
      const malas: Lectura["malas"] = [];
      tabla.slice(1).forEach((r, k) => {
        const v = (i: number) => (i >= 0 ? (r[i] ?? "").replace(/\s+/g, " ").trim() : "");
        if (!r.some((c) => c)) return;
        const fila = k + 2;
        const nom = v(ix.nombre);
        const correo = v(ix.correo).toLowerCase();
        if (!nom) return malas.push({ fila, motivo: "Falta el nombre." });
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return malas.push({ fila, motivo: `${nom}: falta el correo o no es válido.` });
        if (vistos.has(correo)) return malas.push({ fila, motivo: `${nom}: ese correo ya existe.` });
        if (!v(ix.area)) return malas.push({ fila, motivo: `${nom}: falta el área.` });
        if (!v(ix.cargo)) return malas.push({ fila, motivo: `${nom}: falta el cargo.` });
        vistos.add(correo);
        const ant = ANTIGUEDADES.find((a) => sinAcentos(a) === sinAcentos(v(ix.ant))) ?? ANTIGUEDADES[0];
        buenas.push({ id: `${empresa.id}-i${crypto.randomUUID().slice(0, 8)}`, empresaId: empresa.id, nombre: nom, correo, cargo: v(ix.cargo), area: v(ix.area), antiguedad: ant });
      });
      // cargos escritos de varias maneras, dentro del archivo y contra los que ya existen
      const cuenta = new Map<string, number>();
      [...personal, ...buenas].forEach((p) => cuenta.set(p.cargo, (cuenta.get(p.cargo) ?? 0) + 1));
      const porLlave = new Map<string, string[]>();
      [...cuenta.keys()].forEach((c) => porLlave.set(llaveCargo(c), [...(porLlave.get(llaveCargo(c)) ?? []), c]));
      const grupos = [...porLlave.entries()]
        .filter(([, vs]) => vs.length > 1)
        .map(([llave, vs]) => {
          const variantes = [...vs].sort((a, b) => (cuenta.get(b) ?? 0) - (cuenta.get(a) ?? 0));
          return { llave, variantes, elegido: variantes[0] };
        });
      setLectura({ archivo: nombre, buenas, malas, grupos });
    } catch (err) {
      setErrorArchivo(err instanceof Error ? err.message : "No se pudo leer el archivo.");
    } finally {
      setLeyendo(false);
      if (entrada.current) entrada.current.value = "";
    }
  };

  const ejemplo = async () => {
    const r = await fetch("/personal-ejemplo.xlsx");
    await procesar("personal-ejemplo.xlsx", await r.arrayBuffer());
  };

  const importar = () => {
    if (!lectura) return;
    const cargos: Record<string, string> = {};
    lectura.grupos.forEach((g) => g.variantes.forEach((v) => v !== g.elegido && (cargos[v] = g.elegido)));
    d({ t: "personal-importar", empresaId: empresa.id, nuevas: lectura.buenas, cargos });
    aviso(`${plural(lectura.buenas.length, "persona agregada", "personas agregadas")}${lectura.grupos.length ? ` y ${plural(lectura.grupos.length, "cargo unificado", "cargos unificados")}` : ""}.`);
    setLectura(null);
    setArea("");
    setQ("");
  };

  const guardarPersona = () => {
    if (!form) return;
    const er: Record<string, string> = {};
    if (form.nombre.trim().length < 3) er.nombre = "Escriba el nombre.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) er.correo = "Escriba un correo válido.";
    else if (personal.some((p) => p.id !== form.id && p.correo.toLowerCase() === form.correo.trim().toLowerCase())) er.correo = "Ese correo ya existe.";
    if (!form.cargo.trim()) er.cargo = "Escriba el cargo.";
    if (!form.area.trim()) er.area = "Escriba el área.";
    setErrores(er);
    if (Object.keys(er).length) return;
    // si el cargo ya existe con otra escritura, se usa el que ya está
    const igual = personal.find((p) => p.id !== form.id && llaveCargo(p.cargo) === llaveCargo(form.cargo));
    d({ t: "persona-guardar", p: { ...form, id: form.id ?? `${empresa.id}-n${crypto.randomUUID().slice(0, 8)}`, empresaId: empresa.id, nombre: form.nombre.trim(), correo: form.correo.trim().toLowerCase(), cargo: igual ? igual.cargo : form.cargo.trim(), area: form.area.trim() } });
    aviso(form.id ? "Cambios guardados." : "Persona agregada.");
    setForm(null);
  };

  return (
    <div className="pagina entra">
      <SelectorEmpresa />
      <div className="pagina-cab">
        <div>
          <h1>{empresa.nombre}</h1>
          <p>
            {plural(personal.length, "persona", "personas")} en {plural(areas.length, "área", "áreas")}.
          </p>
        </div>
      </div>

      {bloqueo ? (
        <div className="veredicto mal" role="alert">
          <AlertTriangle size={22} />
          <div>
            <b>La encuesta no se abrió</b>
            <p>{bloqueo}</p>
            <Link href="/licencias" className="enlace">
              Ir a Licencias
            </Link>
          </div>
        </div>
      ) : null}

      <div className="tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "encuestas"} className={`tab ${tab === "encuestas" ? "activo" : ""}`} onClick={() => setTab("encuestas")}>
          <ClipboardList size={16} /> Encuestas
        </button>
        <button type="button" role="tab" aria-selected={tab === "personal"} className={`tab ${tab === "personal" ? "activo" : ""}`} onClick={() => setTab("personal")}>
          <Users size={16} /> Personal
        </button>
      </div>

      {tab === "encuestas" ? (
        <>
          {abierta ? (
            <section className="panel panel-escena participa">
              <div className="gente-caja">
                <Gente total={abierta.invitados} activos={abierta.usados.length} />
              </div>
              <div className="participa-txt">
                <span className="sobretitulo">En curso</span>
                <h2>{abierta.nombre}</h2>
                <b className="grande">{pct(abierta.usados.length, abierta.invitados)} %</b>
                <p>
                  {abierta.usados.length} de {abierta.invitados} personas ya respondieron. Las figuras se encienden al azar y no señalan a nadie.
                </p>
              </div>
            </section>
          ) : null}
          <div className="fila-acc">
            <h2>Encuestas</h2>
            <button
              type="button"
              className="btn btn-pri"
              disabled={empresa.modulos.length === 0}
              onClick={() => {
                setErrores({});
                setNueva({ modulo: empresa.modulos[0], nombre: "", dias: "14" });
              }}
            >
              <Plus size={17} /> Nueva encuesta
            </button>
          </div>
          {encuestas.length === 0 ? <Vacio icono={<ClipboardList size={26} />} titulo="Sin encuestas" texto="Cree la primera y envíela a todo el personal." /> : null}
          <div className="encuestas grid">
            {encuestas.map((x, i) => {
              const dias = diasEntre(e.dia, x.cierre);
              const parte = pct(x.usados.length, x.invitados);
              return (
                <article key={x.id} className="encuesta entra-fila" style={{ animationDelay: `${i * 60}ms` }}>
                  <div className="encuesta-cab">
                    <span className={`estado s-${x.estado.toLowerCase()}`}>{x.estado}</span>
                    <small>
                      {MODULOS.find((m) => m.id === x.modulo)?.corto}, versión {x.version}
                    </small>
                  </div>
                  <h3>{x.nombre}</h3>
                  <p className="ayuda">
                    {x.estado === "Cerrada" ? `Cerró el ${fecha(x.cierre)}` : x.estado === "Abierta" ? (dias >= 0 ? `Cierra en ${plural(dias, "día", "días")}` : "Ya pasó la fecha de cierre") : `Cierre previsto: ${fecha(x.cierre)}`}
                  </p>
                  {x.estado === "Borrador" ? (
                    <p className="ayuda">Se enviará a {plural(personal.length, "persona", "personas")}.</p>
                  ) : (
                    <div className="avance" role="img" aria-label={`${parte} por ciento de participación`}>
                      <div style={{ width: `${parte}%` }} />
                      <span>
                        {x.usados.length} de {x.invitados}
                      </span>
                    </div>
                  )}
                  <div className="encuesta-acc">
                    {x.estado === "Borrador" ? (
                      <>
                        <button type="button" className="btn btn-pri btn-p" disabled={ocupada === x.id} onClick={() => abrir(x)}>
                          <Play size={15} /> {ocupada === x.id ? "Enviando enlaces" : "Abrir y enviar"}
                        </button>
                        <button type="button" className="icono-btn peligro" aria-label={`Eliminar ${x.nombre}`} onClick={() => setBorrarE(x)}>
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : x.estado === "Abierta" ? (
                      <>
                        <button type="button" className="btn btn-sec btn-p" disabled={ocupada === x.id || x.usados.length >= x.invitados} onClick={() => recordar(x)}>
                          <Bell size={15} /> {ocupada === x.id ? "Enviando" : "Recordar"}
                        </button>
                        <button type="button" className="btn btn-sec btn-p" onClick={() => setCerrar(x)}>
                          <Square size={14} /> Cerrar
                        </button>
                        <span className="candado-txt">
                          <Lock size={13} /> Resultados al cerrar
                        </span>
                      </>
                    ) : (
                      <Link href="/resultados" className="btn btn-sec btn-p">
                        <BarChart3 size={15} /> Ver resultados
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <section className="panel importa">
            <div className="importa-txt">
              <h2 className="panel-t">
                <FileSpreadsheet size={18} /> Cargar personal desde Excel
              </h2>
              <p>El archivo se lee en esta computadora. Antes de guardar verá qué filas tienen problemas y qué cargos están escritos de varias maneras.</p>
            </div>
            <div className="importa-acc">
              <input ref={entrada} type="file" accept=".xlsx,.csv" hidden onChange={async (ev) => {
                const f = ev.target.files?.[0];
                if (f) await procesar(f.name, await f.arrayBuffer());
              }} />
              <button type="button" className="btn btn-pri" disabled={leyendo} onClick={() => entrada.current?.click()}>
                <Upload size={17} /> {leyendo ? "Leyendo" : "Elegir archivo"}
              </button>
              <button type="button" className="btn btn-sec" disabled={leyendo} onClick={ejemplo}>
                Usar archivo de ejemplo
              </button>
              <a className="btn btn-fant" href="/plantilla-personal.xlsx" download>
                <Download size={16} /> Plantilla
              </a>
            </div>
            {errorArchivo ? (
              <div className="veredicto mal" role="alert">
                <AlertTriangle size={20} />
                <div>
                  <b>No se pudo usar el archivo</b>
                  <p>{errorArchivo}</p>
                </div>
              </div>
            ) : null}
            {lectura ? (
              <div className="lectura entra">
                <div className="lectura-cifras">
                  <span className="bien">
                    <CheckCircle2 size={17} /> {plural(lectura.buenas.length, "fila lista", "filas listas")}
                  </span>
                  <span className={lectura.malas.length ? "mal" : "bien"}>
                    <AlertTriangle size={17} /> {plural(lectura.malas.length, "fila con problemas", "filas con problemas")}
                  </span>
                  <span className={lectura.grupos.length ? "aviso" : "bien"}>
                    <Merge size={17} /> {plural(lectura.grupos.length, "cargo repetido", "cargos repetidos")}
                  </span>
                </div>
                {lectura.grupos.map((g) => (
                  <div key={g.llave} className="grupo-cargo">
                    <div className="grupo-vars">
                      {g.variantes.map((v) => (
                        <span key={v} className={v === g.elegido ? "queda" : ""}>
                          {v}
                        </span>
                      ))}
                    </div>
                    <label>
                      Guardar todos como
                      <select
                        className="entrada"
                        aria-label={`Nombre final de ${g.elegido}`}
                        value={g.elegido}
                        onChange={(ev) => setLectura({ ...lectura, grupos: lectura.grupos.map((k) => (k.llave === g.llave ? { ...k, elegido: ev.target.value } : k)) })}
                      >
                        {g.variantes.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ))}
                {lectura.malas.length ? (
                  <ul className="malas">
                    {lectura.malas.map((m) => (
                      <li key={m.fila}>
                        <b>Fila {m.fila}</b> {m.motivo}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="modal-pie">
                  <button type="button" className="btn btn-sec" onClick={() => setLectura(null)}>
                    Cancelar
                  </button>
                  <button type="button" className="btn btn-pri" disabled={!lectura.buenas.length} onClick={importar}>
                    Guardar {plural(lectura.buenas.length, "persona", "personas")}
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          <section className="panel">
            <div className="filtros">
              <label className="buscar">
                <Search size={17} />
                <input type="search" placeholder="Buscar por nombre, cargo o correo" value={q} onChange={(ev) => setQ(ev.target.value)} />
              </label>
              <select className="entrada" aria-label="Área" value={area} onChange={(ev) => setArea(ev.target.value)}>
                <option value="">Todas las áreas</option>
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
              <select className="entrada" aria-label="Ordenar personal" value={orden} onChange={(ev) => setOrden(ev.target.value as typeof orden)}>
                <option value="nombre">Por nombre</option>
                <option value="area">Por área</option>
                <option value="cargo">Por cargo</option>
              </select>
              <button
                type="button"
                className="btn btn-sec"
                onClick={() => {
                  setErrores({});
                  setForm({ id: null, nombre: "", correo: "", cargo: "", area: areas[0] ?? "", antiguedad: ANTIGUEDADES[0] });
                }}
              >
                <UserPlus size={17} /> Agregar
              </button>
            </div>
            {visibles.length === 0 ? (
              <Vacio icono={<SearchX size={26} />} titulo="Nadie coincide" texto="Pruebe con otro nombre o cambie el área." />
            ) : (
              <div className="tabla-caja">
                <table className="tabla gente-tabla">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Cargo</th>
                      <th>Área</th>
                      <th>Antigüedad</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <b>{p.nombre}</b>
                          <small>{p.correo}</small>
                        </td>
                        <td>{p.cargo}</td>
                        <td>{p.area}</td>
                        <td>{p.antiguedad}</td>
                        <td className="acciones">
                          <button
                            type="button"
                            className="icono-btn"
                            aria-label={`Editar a ${p.nombre}`}
                            onClick={() => {
                              setErrores({});
                              setForm(p);
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button type="button" className="icono-btn peligro" aria-label={`Eliminar a ${p.nombre}`} onClick={() => setBorrarP(p)}>
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Paginas pagina={pagina} total={filas.length} por={POR} ir={setPagina} />
          </section>
        </>
      )}

      <Modal abierto={!!form} titulo={form?.id ? "Editar persona" : "Agregar persona"} onCerrar={() => setForm(null)}>
        {form ? (
          <>
            <div className="formu grid">
              <Campo etiqueta="Nombre" error={errores.nombre}>
                <input className="entrada" value={form.nombre} onChange={(ev) => setForm({ ...form, nombre: ev.target.value })} />
              </Campo>
              <Campo etiqueta="Correo" error={errores.correo}>
                <input className="entrada" type="email" value={form.correo} onChange={(ev) => setForm({ ...form, correo: ev.target.value })} />
              </Campo>
              <Campo etiqueta="Cargo" error={errores.cargo}>
                <input className="entrada" list="cargos" value={form.cargo} onChange={(ev) => setForm({ ...form, cargo: ev.target.value })} />
                <datalist id="cargos">
                  {[...new Set(personal.map((p) => p.cargo))].map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Campo>
              <Campo etiqueta="Área" error={errores.area}>
                <input className="entrada" list="areas" value={form.area} onChange={(ev) => setForm({ ...form, area: ev.target.value })} />
                <datalist id="areas">
                  {areas.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </Campo>
              <Campo etiqueta="Antigüedad">
                <select className="entrada" value={form.antiguedad} onChange={(ev) => setForm({ ...form, antiguedad: ev.target.value })}>
                  {ANTIGUEDADES.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              </Campo>
            </div>
            <div className="modal-pie">
              <button type="button" className="btn btn-sec" onClick={() => setForm(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-pri" onClick={guardarPersona}>
                Guardar
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      <Modal abierto={!!nueva} titulo="Nueva encuesta" onCerrar={() => setNueva(null)} ancho={520}>
        {nueva ? (
          <>
            <div className="opciones" role="radiogroup" aria-label="Evaluación">
              {empresa.modulos.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={nueva.modulo === m} className={`opcion ${nueva.modulo === m ? "activa" : ""}`} onClick={() => setNueva({ ...nueva, modulo: m })}>
                  <b>{MODULOS.find((k) => k.id === m)?.nombre}</b>
                  <span>cuestionario versión {publicada(e.cuestionarios.find((k) => k.modulo === m)!).n}</span>
                </button>
              ))}
            </div>
            <Campo etiqueta="Nombre" error={errores.nombre}>
              <input className="entrada" value={nueva.nombre} placeholder="Clima del primer semestre" onChange={(ev) => setNueva({ ...nueva, nombre: ev.target.value })} />
            </Campo>
            <Campo etiqueta="Días abierta" error={errores.dias}>
              <input className="entrada" inputMode="numeric" value={nueva.dias} onChange={(ev) => setNueva({ ...nueva, dias: ev.target.value.replace(/\D/g, "") })} />
            </Campo>
            <div className="modal-pie">
              <button type="button" className="btn btn-sec" onClick={() => setNueva(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-pri" onClick={crear}>
                Crear encuesta
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      <Confirmar
        abierto={!!cerrar}
        titulo="Cerrar encuesta"
        texto="Los enlaces sin usar dejan de funcionar y se publican los resultados protegidos."
        boton="Cerrar encuesta"
        onNo={() => setCerrar(null)}
        onSi={() => {
          if (cerrar) d({ t: "encuesta-cerrar", id: cerrar.id });
          setCerrar(null);
          aviso("Encuesta cerrada. Los resultados ya están listos.");
        }}
      />
      <Confirmar
        abierto={!!borrarE}
        titulo="Eliminar encuesta"
        texto={`Se elimina el borrador ${borrarE?.nombre ?? ""}.`}
        boton="Eliminar"
        onNo={() => setBorrarE(null)}
        onSi={() => {
          if (borrarE) d({ t: "encuesta-borrar", id: borrarE.id });
          setBorrarE(null);
          aviso("Borrador eliminado.", "info");
        }}
      />
      <Confirmar
        abierto={!!borrarP}
        titulo="Eliminar persona"
        texto={`${borrarP?.nombre ?? ""} sale de la lista. Las respuestas anónimas ya enviadas no se pueden vincular con nadie, así que se conservan.`}
        boton="Eliminar"
        onNo={() => setBorrarP(null)}
        onSi={() => {
          if (borrarP) d({ t: "persona-borrar", id: borrarP.id });
          setBorrarP(null);
          aviso("Persona eliminada.", "info");
        }}
      />
    </div>
  );
}
