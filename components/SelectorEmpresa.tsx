"use client";

import { Building2 } from "lucide-react";
import { FOTOS_SECTOR } from "@/lib/fotos";
import { useTalento, useEstadoLicencia } from "@/lib/store";
import { foto } from "@/lib/util";

const CON_DATOS = ["arupo", "flor", "nogal"];

/** Franja con la empresa que tiene la sesión abierta. Todo lo que se ve debajo es solo de ella. */
export default function SelectorEmpresa() {
  const { e, d, empresa } = useTalento();
  const estado = useEstadoLicencia(empresa);
  const opciones = e.empresas.filter((x) => CON_DATOS.includes(x.id));
  if (!empresa) return <div className="sesion sesion-vacia" />;
  const img = FOTOS_SECTOR[empresa.sector];
  return (
    <div className="sesion">
      {img ? <img src={foto(img, 160, 110)} alt={empresa.sector} width={80} height={55} /> : null}
      <div className="sesion-txt">
        <small>Sesión de la empresa</small>
        <b>{empresa.nombre}</b>
      </div>
      <span className={`estado e-${estado.replace(" ", "-").toLowerCase()}`}>Licencia {estado.toLowerCase()}</span>
      <label className="sesion-cambio">
        <Building2 size={16} />
        <select aria-label="Cambiar de empresa" value={empresa.id} onChange={(ev) => d({ t: "sesion", id: ev.target.value })}>
          {opciones.map((x) => (
            <option key={x.id} value={x.id}>
              {x.nombre}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
