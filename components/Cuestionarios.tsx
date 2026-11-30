"use client";

import { useMemo, useState } from "react";
import { CopyPlus, Info, Lock, Pencil, Plus, Scale, Send, Trash2, Undo2 } from "lucide-react";
import { tono } from "@/lib/colores";
import { MODULOS } from "@/lib/mock/modulos";
import { borrador, publicada, useTalento } from "@/lib/store";
import type { Pregunta } from "@/lib/tipos";
import { dimensiones, espera, fecha, plural } from "@/lib/util";
import { Columnas } from "./three";
import { Campo, Cargando, Confirmar, Modal } from "./ui";

export default function Cuestionarios() {
  const { e, d, aviso } = useTalento();
  const [id, setId] = useState("q-clima");
  const [ver, setVer] = useState<number | null>(null);
  const [form, setForm] = useState<Pregunta | null>(null);
  const [error, setError] = useState("");
  const [borrar, setBorrar] = useState<Pregunta | null>(null);
  const [publicando, setPublicando] = useState(false);

  const q = e.cuestionarios.find((x) => x.id === id) ?? e.cuestionarios[0];
  const b = borrador(q);
  const v = q.versiones.find((x) => x.n === ver) ?? b ?? publicada(q);
  const editable = v.estado === "Borrador";
  const dims = dimensiones(v.preguntas);
  const totalPeso = v.preguntas.reduce((s, p) => s + p.peso, 0);
  const columnas = useMemo(
    () => dims.map((x, i) => ({ clave: x, color: tono(i), valor: totalPeso ? v.preguntas.filter((p) => p.dimension === x).reduce((s, p) => s + p.peso, 0) / totalPeso : 0 })),
    [dims, v.preguntas, totalPeso],
  );

  if (!e.listo)
    return (
      <div className="pagina">
        <Cargando filas={7} />
      </div>
    );

  const usos = e.encuestas.filter((x) => x.cuestionarioId === q.id && x.version === v.n && x.estado !== "Borrador").length;

  const guardar = () => {
    if (!form) return;
    if (form.texto.trim().length < 12) return setError("Escriba la afirmación completa.");
    if (!form.dimension.trim()) return setError("Indique la dimensión.");
    d({ t: "pregunta-guardar", id: q.id, p: { ...form, texto: form.texto.trim(), dimension: form.dimension.trim() } });
    setForm(null);
    aviso("Cambio guardado en el borrador.");
  };

  const publicar = async () => {
    setPublicando(true);
    await espera(800);
    d({ t: "version-publicar", id: q.id });
    setPublicando(false);
    setVer(null);
    aviso(`La versión ${v.n} ya se usará en las encuestas nuevas.`);
  };

  return (
    <div className="pagina entra">
      <div className="pagina-cab">
        <div>
          <h1>Cuestionarios</h1>
          <p>Preguntas, escala y pesos en un solo lugar. Cada evaluación los toma de aquí.</p>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {MODULOS.map((m) => {
          const c = e.cuestionarios.find((x) => x.modulo === m.id);
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={c?.id === q.id}
              disabled={!c}
              title={c ? m.nombre : "Próxima etapa"}
              className={`tab ${c?.id === q.id ? "activo" : ""}`}
              onClick={() => {
                if (!c) return;
                setId(c.id);
                setVer(null);
              }}
            >
              {m.corto}
              {c ? null : <small>luego</small>}
            </button>
          );
        })}
      </div>

      <section className="panel panel-escena">
        <h2 className="panel-t">
          <Scale size={18} /> Cuánto pesa cada dimensión en el índice
        </h2>
        <div className="columnas-caja">
          <Columnas datos={columnas} />
        </div>
        <div className="leyenda">
          {columnas.map((c) => (
            <span key={c.clave}>
              <i style={{ background: c.color }} /> {c.clave}
            </span>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="version-cab">
          <div>
            <h2>{q.nombre}</h2>
            <div className="versiones">
              {q.versiones.map((x) => (
                <button key={x.n} type="button" className={`pastilla-btn ${x.n === v.n ? "activa" : ""}`} onClick={() => setVer(x.n)}>
                  {x.estado === "Publicada" ? <Lock size={13} /> : <Pencil size={13} />} Versión {x.n}
                </button>
              ))}
            </div>
          </div>
          <div className="pagina-acc">
            {editable ? (
              <>
                <button
                  type="button"
                  className="btn btn-sec"
                  onClick={() => {
                    d({ t: "version-descartar", id: q.id });
                    setVer(null);
                    aviso("Borrador descartado.", "info");
                  }}
                >
                  <Undo2 size={16} /> Descartar
                </button>
                <button type="button" className="btn btn-pri" disabled={publicando || v.preguntas.length === 0} onClick={publicar}>
                  <Send size={16} /> {publicando ? "Publicando" : `Publicar versión ${v.n}`}
                </button>
              </>
            ) : b ? null : (
              <button
                type="button"
                className="btn btn-pri"
                onClick={() => {
                  d({ t: "version-nueva", id: q.id });
                  setVer(null);
                  aviso("Se abrió una versión nueva. La anterior no cambia.", "info");
                }}
              >
                <CopyPlus size={17} /> Crear versión {Math.max(...q.versiones.map((x) => x.n)) + 1}
              </button>
            )}
          </div>
        </div>
        <p className="nota-linea">
          {editable ? <Info size={15} /> : <Lock size={15} />}
          {editable
            ? "Los cambios quedan en este borrador. Las encuestas enviadas conservan la versión que la gente leyó."
            : `Publicada el ${fecha(v.fecha)}, usada en ${plural(usos, "encuesta", "encuestas")}. Queda cerrada para que dos ciclos se puedan comparar.`}
        </p>

        <ol className="preguntas">
          {v.preguntas.map((p, i) => (
            <li key={p.id} className="entra-fila" style={{ animationDelay: `${i * 30}ms`, borderLeftColor: tono(dims.indexOf(p.dimension)) }}>
              <span className="preg-n">{i + 1}</span>
              <div className="preg-t">
                <p>{p.texto}</p>
                <small>{p.dimension}</small>
              </div>
              {editable ? (
                <>
                  <label className="peso">
                    Peso
                    <select className="entrada" aria-label={`Peso de la pregunta ${i + 1}`} value={p.peso} onChange={(ev) => d({ t: "pregunta-guardar", id: q.id, p: { ...p, peso: Number(ev.target.value) } })}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="icono-btn"
                    aria-label={`Editar pregunta ${i + 1}`}
                    onClick={() => {
                      setError("");
                      setForm(p);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="icono-btn peligro" aria-label={`Quitar pregunta ${i + 1}`} onClick={() => setBorrar(p)}>
                    <Trash2 size={16} />
                  </button>
                </>
              ) : (
                <span className="peso-fijo">Peso {p.peso}</span>
              )}
            </li>
          ))}
        </ol>
        {editable ? (
          <button
            type="button"
            className="btn btn-sec"
            onClick={() => {
              setError("");
              setForm({ id: `n-${crypto.randomUUID().slice(0, 6)}`, texto: "", dimension: dims[0] ?? "", peso: 1 });
            }}
          >
            <Plus size={17} /> Agregar pregunta
          </button>
        ) : null}
        <div className="escala">
          {q.escala.map((s, i) => (
            <span key={s}>
              <b>{i + 1}</b> {s}
            </span>
          ))}
        </div>
      </section>

      <Modal abierto={!!form} titulo="Pregunta" onCerrar={() => setForm(null)} ancho={540}>
        {form ? (
          <>
            <Campo etiqueta="Afirmación" error={error}>
              <textarea className="entrada" rows={3} value={form.texto} onChange={(ev) => setForm({ ...form, texto: ev.target.value })} />
            </Campo>
            <div className="formu grid">
              <Campo etiqueta="Dimensión">
                <input className="entrada" list="dims" value={form.dimension} onChange={(ev) => setForm({ ...form, dimension: ev.target.value })} />
                <datalist id="dims">
                  {dims.map((x) => (
                    <option key={x} value={x} />
                  ))}
                </datalist>
              </Campo>
              <Campo etiqueta="Peso">
                <select className="entrada" value={form.peso} onChange={(ev) => setForm({ ...form, peso: Number(ev.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </Campo>
            </div>
            <div className="modal-pie">
              <button type="button" className="btn btn-sec" onClick={() => setForm(null)}>
                Cancelar
              </button>
              <button type="button" className="btn btn-pri" onClick={guardar}>
                Guardar pregunta
              </button>
            </div>
          </>
        ) : null}
      </Modal>
      <Confirmar
        abierto={!!borrar}
        titulo="Quitar pregunta"
        texto="Se quita solo de este borrador. Las versiones publicadas la conservan."
        boton="Quitar"
        onNo={() => setBorrar(null)}
        onSi={() => {
          if (borrar) d({ t: "pregunta-borrar", id: q.id, preguntaId: borrar.id });
          setBorrar(null);
        }}
      />
    </div>
  );
}
