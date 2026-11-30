"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, BadgeCheck, CalendarClock, Clock3, Pause, Pencil, Play, Plus, SearchX, Search, Trash2, Users } from "lucide-react";
import { FOTOS_SECTOR } from "@/lib/fotos";
import { MODULOS } from "@/lib/mock/modulos";
import { SECTORES } from "@/lib/mock/empresas";
import { useTalento } from "@/lib/store";
import type { Empresa, EstadoLicencia, Plan } from "@/lib/tipos";
import { MESES_LARGOS, cara, diasEntre, espera, estadoLicencia, fecha, foto, masMeses, plural, sinAcentos } from "@/lib/util";
import { Edificio } from "./three";
import { Campo, Cargando, Confirmar, Gaveta, Modal, Paginas, Vacio } from "./ui";

const POR = 8;
const ESTADOS: EstadoLicencia[] = ["Activa", "Por vencer", "Vencida", "Suspendida"];
const claseEstado = (x: string) => `estado e-${x.replace(" ", "-").toLowerCase()}`;

type Orden = "vence" | "nombre" | "personal";

interface Borrador {
  id: string | null;
  nombre: string;
  sector: string;
  ciudad: string;
  contacto: string;
  cargo: string;
  plan: Plan;
  personal: string;
}
const VACIO: Borrador = { id: null, nombre: "", sector: SECTORES[0], ciudad: "", contacto: "", cargo: "", plan: "Mensual", personal: "" };

export default function Licencias() {
  const { e, d, aviso } = useTalento();
  const [q, setQ] = useState("");
  const [estado, setEstado] = useState("");
  const [plan, setPlan] = useState("");
  const [orden, setOrden] = useState<Orden>("vence");
  const [pagina, setPagina] = useState(1);
  const [sel, setSel] = useState("arupo");
  const [abierta, setAbierta] = useState(false);
  const [pulso, setPulso] = useState(0);
  const [form, setForm] = useState<Borrador | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [borrar, setBorrar] = useState<Empresa | null>(null);
  const [pago, setPago] = useState<{ plan: Plan; ref: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => setPagina(1), [q, estado, plan, orden]);

  const filas = useMemo(() => {
    const t = sinAcentos(q);
    return e.empresas
      .map((x) => ({ x, est: estadoLicencia(x, e.dia) }))
      .filter(({ x, est }) => (!t || sinAcentos(`${x.nombre} ${x.sector} ${x.ciudad} ${x.contacto.nombre}`).includes(t)) && (!estado || est === estado) && (!plan || x.plan === plan))
      .sort((a, b) => (orden === "nombre" ? a.x.nombre.localeCompare(b.x.nombre) : orden === "personal" ? b.x.personal - a.x.personal : a.x.vence.localeCompare(b.x.vence)));
  }, [e.empresas, e.dia, q, estado, plan, orden]);

  const cuenta = useMemo(() => {
    const c: Record<EstadoLicencia, number> = { Activa: 0, "Por vencer": 0, Vencida: 0, Suspendida: 0 };
    let gente = 0;
    e.empresas.forEach((x) => {
      const s = estadoLicencia(x, e.dia);
      c[s]++;
      if (s === "Activa" || s === "Por vencer") gente += x.personal;
    });
    return { ...c, gente };
  }, [e.empresas, e.dia]);

  const meses = useMemo(() => {
    const base = `${e.dia.slice(0, 7)}-01`;
    return Array.from({ length: 8 }, (_, i) => {
      const m = masMeses(base, i);
      return { k: m, n: e.empresas.filter((x) => x.vence.slice(0, 7) === m.slice(0, 7) && x.vence >= e.dia).length };
    });
  }, [e.empresas, e.dia]);

  if (!e.listo)
    return (
      <div className="pagina">
        <Cargando filas={8} />
      </div>
    );

  const maxMes = Math.max(1, ...meses.map((m) => m.n));
  const actual = e.empresas.find((x) => x.id === sel) ?? e.empresas[0];
  const estActual = actual ? estadoLicencia(actual, e.dia) : "Activa";
  const vigente = estActual === "Activa" || estActual === "Por vencer";
  const visibles = filas.slice((pagina - 1) * POR, pagina * POR);
  const proximas = e.empresas
    .filter((x) => estadoLicencia(x, e.dia) === "Por vencer")
    .sort((a, b) => a.vence.localeCompare(b.vence))
    .slice(0, 3);

  const guardar = async () => {
    if (!form) return;
    const er: Record<string, string> = {};
    if (form.nombre.trim().length < 3) er.nombre = "Escriba el nombre de la empresa.";
    else if (e.empresas.some((x) => x.id !== form.id && sinAcentos(x.nombre) === sinAcentos(form.nombre))) er.nombre = "Ya existe una empresa con ese nombre.";
    if (!form.ciudad.trim()) er.ciudad = "Escriba la ciudad.";
    if (!form.contacto.trim()) er.contacto = "Escriba el nombre del contacto.";
    if (!(Number(form.personal) > 0)) er.personal = "Escriba cuántas personas trabajan ahí.";
    setErrores(er);
    if (Object.keys(er).length) return;
    setGuardando(true);
    await espera(700);
    const previa = e.empresas.find((x) => x.id === form.id);
    const propios = previa ? e.personal.filter((p) => p.empresaId === previa.id).length : 0;
    const nueva: Empresa = {
      id: previa?.id ?? `emp-${crypto.randomUUID().slice(0, 8)}`,
      nombre: form.nombre.trim(),
      sector: form.sector,
      ciudad: form.ciudad.trim(),
      contacto: { nombre: form.contacto.trim(), cargo: form.cargo.trim() || "Talento Humano", foto: previa && previa.contacto.nombre === form.contacto.trim() ? previa.contacto.foto : null },
      plan: form.plan,
      vence: previa?.vence ?? masMeses(e.dia, form.plan === "Anual" ? 12 : 1),
      suspendida: previa?.suspendida ?? false,
      modulos: previa?.modulos ?? ["clima"],
      personal: propios || Number(form.personal),
      desde: previa?.desde ?? e.dia,
      pagos: previa?.pagos ?? [],
    };
    d({ t: "empresa-guardar", e: nueva });
    setSel(nueva.id);
    setPulso((p) => p + 1);
    setGuardando(false);
    setForm(null);
    aviso(previa ? "Cambios guardados." : `${nueva.nombre} ya tiene su licencia.`);
  };

  const confirmarPago = async () => {
    if (!pago || !actual) return;
    if (pago.ref.trim().length < 3) {
      setErrores({ ref: "Escriba el número de la transferencia o del comprobante." });
      return;
    }
    setErrores({});
    setGuardando(true);
    await espera(800);
    d({ t: "empresa-pago", id: actual.id, plan: pago.plan, referencia: pago.ref.trim() });
    setPulso((p) => p + 1);
    setGuardando(false);
    setPago(null);
    aviso(`Pago confirmado. ${actual.nombre} sigue activa.`);
  };

  const editar = (x: Empresa) => {
    setErrores({});
    setForm({ id: x.id, nombre: x.nombre, sector: x.sector, ciudad: x.ciudad, contacto: x.contacto.nombre, cargo: x.contacto.cargo, plan: x.plan, personal: String(x.personal) });
  };

  return (
    <div className="pagina entra">
      <div className="pagina-cab">
        <div>
          <h1>Licencias</h1>
          <p>Las empresas que contratan el servicio, sus módulos y sus vencimientos.</p>
        </div>
        <div className="pagina-acc">
          <button
            type="button"
            className="btn btn-pri"
            onClick={() => {
              setErrores({});
              setForm({ ...VACIO });
            }}
          >
            <Plus size={18} /> Nueva empresa
          </button>
        </div>
      </div>

      <div className="cifras grid">
        {ESTADOS.slice(0, 3).map((s) => (
          <button key={s} type="button" className={`cifra cifra-btn ${estado === s ? "activa" : ""}`} onClick={() => setEstado(estado === s ? "" : s)}>
            <small>{s === "Activa" ? "Activas" : s === "Por vencer" ? "Por vencer" : "Vencidas"}</small>
            <b>{cuenta[s]}</b>
            <span>{estado === s ? "Quitar filtro" : "Ver solo estas"}</span>
          </button>
        ))}
        <div className="cifra">
          <small>Personas cubiertas</small>
          <b>{cuenta.gente.toLocaleString("es-EC")}</b>
          <span>en licencias vigentes</span>
        </div>
      </div>

      <div className="dos grid">
        <section className="panel panel-escena">
          <div className="edificio-caja">{actual ? <Edificio nombre={actual.nombre} vigente={vigente} pulso={pulso} pisos={MODULOS.map((m) => ({ id: m.id, corto: m.corto, disponible: m.disponible, activo: actual.modulos.includes(m.id) }))} /> : null}</div>
          {actual ? (
            <div className="edificio-pie">
              <div>
                <b>{actual.nombre}</b>
                <span className={claseEstado(estActual)}>{estActual}</span>
              </div>
              <div>
                {vigente ? null : (
                  <button
                    type="button"
                    className="btn btn-pri btn-p"
                    onClick={() => {
                      setErrores({});
                      setPago({ plan: actual.plan, ref: "" });
                    }}
                  >
                    <BadgeCheck size={16} /> Confirmar pago
                  </button>
                )}
                <button type="button" className="btn btn-sec btn-p" onClick={() => setAbierta(true)}>
                  Ver licencia
                </button>
              </div>
            </div>
          ) : null}
        </section>
        <section className="panel">
          <h2 className="panel-t">
            <CalendarClock size={18} /> Vencimientos por mes
          </h2>
          <div className="barras" role="img" aria-label="Licencias que vencen en cada mes">
            {meses.map((m, i) => (
              <div key={m.k} className="barra-col">
                <b>{m.n}</b>
                <div className={`barra ${i === 0 ? "pronto" : ""}`} style={{ height: `${8 + (m.n / maxMes) * 118}px`, animationDelay: `${i * 60}ms` }} />
                <small>{MESES_LARGOS[Number(m.k.slice(5, 7)) - 1].slice(0, 3)}</small>
              </div>
            ))}
          </div>
          <p className="ayuda">Se avisa 7 días antes en el plan mensual y 30 en el anual. Al renovar antes de tiempo, los días que faltaban no se pierden.</p>
          <ul className="proximas">
            {proximas.map((x) => (
              <li key={x.id}>
                <span>
                  <b>{x.nombre}</b>
                  <small>
                    {x.plan}, {diasEntre(e.dia, x.vence) === 0 ? "vence hoy" : `vence en ${plural(diasEntre(e.dia, x.vence), "día", "días")}`}
                  </small>
                </span>
                <button
                  type="button"
                  className="btn btn-sec btn-p"
                  onClick={() => {
                    setSel(x.id);
                    setErrores({});
                    setPago({ plan: x.plan, ref: "" });
                  }}
                >
                  Renovar
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="filtros">
          <label className="buscar">
            <Search size={17} />
            <input type="search" placeholder="Buscar empresa, sector, ciudad o contacto" value={q} onChange={(ev) => setQ(ev.target.value)} />
          </label>
          <select className="entrada" aria-label="Estado" value={estado} onChange={(ev) => setEstado(ev.target.value)}>
            <option value="">Todos los estados</option>
            {ESTADOS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select className="entrada" aria-label="Plan" value={plan} onChange={(ev) => setPlan(ev.target.value)}>
            <option value="">Todos los planes</option>
            <option>Mensual</option>
            <option>Anual</option>
          </select>
          <label className="orden">
            <ArrowDownUp size={16} />
            <select className="entrada" aria-label="Ordenar" value={orden} onChange={(ev) => setOrden(ev.target.value as Orden)}>
              <option value="vence">Vence primero</option>
              <option value="nombre">Nombre</option>
              <option value="personal">Más personal</option>
            </select>
          </label>
        </div>
        {visibles.length === 0 ? (
          <Vacio icono={<SearchX size={26} />} titulo="Ninguna empresa coincide" texto="Pruebe con otro nombre o quite los filtros.">
            <button
              type="button"
              className="btn btn-sec"
              onClick={() => {
                setQ("");
                setEstado("");
                setPlan("");
              }}
            >
              Quitar filtros
            </button>
          </Vacio>
        ) : (
          <ul className="lista empresas">
            {visibles.map(({ x, est }, i) => {
              const dias = diasEntre(e.dia, x.vence);
              const img = FOTOS_SECTOR[x.sector];
              return (
                <li key={x.id} className={`entra-fila ${x.id === actual?.id ? "elegida" : ""}`} style={{ animationDelay: `${i * 35}ms` }}>
                  <button
                    type="button"
                    className="empresa-fila"
                    onClick={() => {
                      setSel(x.id);
                      setPulso((p) => p + 1);
                      setAbierta(true);
                    }}
                  >
                    {img ? <img src={foto(img, 144, 100)} alt={x.sector} width={72} height={50} loading="lazy" /> : null}
                    <span className="empresa-n">
                      <b>{x.nombre}</b>
                      <small>
                        {x.sector}, {x.ciudad}
                      </small>
                    </span>
                    <span className="empresa-m">
                      {x.modulos.length
                        ? x.modulos.map((m) => (
                            <i key={m} className="pastilla">
                              {MODULOS.find((k) => k.id === m)?.corto}
                            </i>
                          ))
                        : "Sin módulos"}
                    </span>
                    <span className="empresa-p">
                      <Users size={14} /> {x.personal}
                    </span>
                    <span className="empresa-v">
                      <b>{x.plan}</b>
                      <small>{dias < 0 ? `venció hace ${plural(-dias, "día", "días")}` : dias === 0 ? "vence hoy" : `vence en ${plural(dias, "día", "días")}`}</small>
                    </span>
                    <span className={claseEstado(est)}>{est}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <Paginas pagina={pagina} total={filas.length} por={POR} ir={setPagina} />
      </section>

      <Gaveta abierta={abierta && !!actual} titulo={actual?.nombre ?? ""} onCerrar={() => setAbierta(false)}>
        {actual ? (
          <div className="ficha">
            <div className="ficha-contacto">
              {actual.contacto.foto ? <img src={cara(actual.contacto.foto, 56)} alt={actual.contacto.nombre} width={56} height={56} /> : null}
              <div>
                <b>{actual.contacto.nombre}</b>
                <small>{actual.contacto.cargo}</small>
              </div>
              <span className={claseEstado(estActual)}>{estActual}</span>
            </div>
            <dl className="datos">
              <div>
                <dt>Plan</dt>
                <dd>{actual.plan}</dd>
              </div>
              <div>
                <dt>{diasEntre(e.dia, actual.vence) < 0 ? "Venció" : "Vence"}</dt>
                <dd>{fecha(actual.vence)}</dd>
              </div>
              <div>
                <dt>Cliente desde</dt>
                <dd>{fecha(actual.desde)}</dd>
              </div>
              <div>
                <dt>Personal</dt>
                <dd>{actual.personal}</dd>
              </div>
            </dl>

            <h4>Módulos de la licencia</h4>
            <ul className="interruptores">
              {MODULOS.map((m) => (
                <li key={m.id} className={m.disponible ? "" : "luego"}>
                  <span>
                    {m.nombre}
                    {m.disponible ? null : (
                      <small>
                        <Clock3 size={12} /> Próxima etapa
                      </small>
                    )}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={actual.modulos.includes(m.id)}
                    aria-label={m.nombre}
                    disabled={!m.disponible}
                    className={`interruptor ${actual.modulos.includes(m.id) ? "on" : ""}`}
                    onClick={() => {
                      const tenia = actual.modulos.includes(m.id);
                      d({ t: "empresa-modulo", id: actual.id, modulo: m.id });
                      setPulso((p) => p + 1);
                      aviso(`${m.nombre} ${tenia ? "quedó fuera de" : "ahora está en"} la licencia.`, "info");
                    }}
                  >
                    <i />
                  </button>
                </li>
              ))}
            </ul>

            <div className="ficha-acc">
              <button
                type="button"
                className="btn btn-pri"
                onClick={() => {
                  setErrores({});
                  setPago({ plan: actual.plan, ref: "" });
                }}
              >
                <BadgeCheck size={17} /> Confirmar pago
              </button>
              <button
                type="button"
                className="btn btn-sec"
                onClick={() => {
                  d({ t: "empresa-suspender", id: actual.id });
                  aviso(actual.suspendida ? "Licencia activada." : "Licencia suspendida. No podrá abrir encuestas.", actual.suspendida ? "ok" : "alerta");
                }}
              >
                {actual.suspendida ? <Play size={16} /> : <Pause size={16} />} {actual.suspendida ? "Activar" : "Suspender"}
              </button>
              <button type="button" className="icono-btn" aria-label="Editar empresa" onClick={() => editar(actual)}>
                <Pencil size={17} />
              </button>
              <button type="button" className="icono-btn peligro" aria-label="Eliminar empresa" onClick={() => setBorrar(actual)}>
                <Trash2 size={17} />
              </button>
            </div>

            <h4>Pagos confirmados</h4>
            {actual.pagos.length ? (
              <ul className="pagos">
                {actual.pagos.map((p) => (
                  <li key={p.id} className="entra-fila">
                    <span>
                      <b>{p.referencia}</b>
                      <small>{fecha(p.fecha)}</small>
                    </span>
                    <span>
                      {p.plan}, hasta {fecha(p.hasta)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ayuda">Todavía no hay pagos confirmados.</p>
            )}
          </div>
        ) : null}
      </Gaveta>

      <Modal abierto={!!pago} titulo="Confirmar pago" onCerrar={() => setPago(null)} ancho={480}>
        {pago && actual ? (
          <>
            <div className="opciones" role="radiogroup" aria-label="Plan que pagó">
              {(["Mensual", "Anual"] as Plan[]).map((p) => {
                const base = actual.vence >= e.dia ? actual.vence : e.dia;
                return (
                  <button key={p} type="button" role="radio" aria-checked={pago.plan === p} className={`opcion ${pago.plan === p ? "activa" : ""}`} onClick={() => setPago({ ...pago, plan: p })}>
                    <b>{p}</b>
                    <span>hasta el {fecha(masMeses(base, p === "Anual" ? 12 : 1))}</span>
                  </button>
                );
              })}
            </div>
            <Campo etiqueta="Número de transferencia o comprobante" error={errores.ref}>
              <input className="entrada" value={pago.ref} placeholder="TRF 5821" onChange={(ev) => setPago({ ...pago, ref: ev.target.value })} />
            </Campo>
            <div className="modal-pie">
              <button type="button" className="btn btn-sec" onClick={() => setPago(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-pri" disabled={guardando} onClick={confirmarPago}>
                {guardando ? "Confirmando" : "Confirmar y renovar"}
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      <Modal abierto={!!form} titulo={form?.id ? "Editar empresa" : "Nueva empresa"} onCerrar={() => setForm(null)}>
        {form ? (
          <>
            <div className="formu grid">
              <Campo etiqueta="Nombre de la empresa" error={errores.nombre}>
                <input className="entrada" value={form.nombre} onChange={(ev) => setForm({ ...form, nombre: ev.target.value })} />
              </Campo>
              <Campo etiqueta="Sector">
                <select className="entrada" value={form.sector} onChange={(ev) => setForm({ ...form, sector: ev.target.value })}>
                  {SECTORES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Campo>
              <Campo etiqueta="Ciudad" error={errores.ciudad}>
                <input className="entrada" value={form.ciudad} onChange={(ev) => setForm({ ...form, ciudad: ev.target.value })} />
              </Campo>
              <Campo etiqueta="Cantidad de personas" error={errores.personal}>
                <input className="entrada" inputMode="numeric" value={form.personal} onChange={(ev) => setForm({ ...form, personal: ev.target.value.replace(/\D/g, "") })} />
              </Campo>
              <Campo etiqueta="Contacto" error={errores.contacto}>
                <input className="entrada" value={form.contacto} onChange={(ev) => setForm({ ...form, contacto: ev.target.value })} />
              </Campo>
              <Campo etiqueta="Cargo del contacto">
                <input className="entrada" value={form.cargo} onChange={(ev) => setForm({ ...form, cargo: ev.target.value })} />
              </Campo>
              <Campo etiqueta="Plan">
                <select className="entrada" value={form.plan} onChange={(ev) => setForm({ ...form, plan: ev.target.value as Plan })}>
                  <option>Mensual</option>
                  <option>Anual</option>
                </select>
              </Campo>
            </div>
            {form.id ? null : <p className="ayuda">La licencia empieza hoy y vence el {fecha(masMeses(e.dia, form.plan === "Anual" ? 12 : 1))}.</p>}
            <div className="modal-pie">
              <button type="button" className="btn btn-sec" onClick={() => setForm(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-pri" disabled={guardando} onClick={guardar}>
                {guardando ? "Guardando" : "Guardar"}
              </button>
            </div>
          </>
        ) : null}
      </Modal>

      <Confirmar
        abierto={!!borrar}
        titulo="Eliminar empresa"
        texto={`Se eliminan ${borrar?.nombre ?? ""}, su personal y sus encuestas. Esta acción no se puede deshacer.`}
        boton="Eliminar"
        onNo={() => setBorrar(null)}
        onSi={() => {
          if (!borrar) return;
          d({ t: "empresa-borrar", id: borrar.id });
          if (e.sesion === borrar.id) {
            const otra = e.empresas.find((x) => x.id !== borrar.id && ["arupo", "flor", "nogal"].includes(x.id));
            if (otra) d({ t: "sesion", id: otra.id });
          }
          setAbierta(false);
          setSel("arupo");
          aviso(`${borrar.nombre} fue eliminada.`, "info");
          setBorrar(null);
        }}
      />
    </div>
  );
}
