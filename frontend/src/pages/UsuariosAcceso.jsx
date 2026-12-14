import { useState } from "react";
import PaginaModulo from "../components/PaginaModulo";
import { useApi } from "../useApi";
import { permisosDe } from "../permisos";

const COLOR_EVENTO = {
  Ingreso: "bg-emerald-100 text-emerald-800",
  Salida: "bg-slate-200 text-slate-700",
  "Intento fallido": "bg-amber-100 text-amber-800",
  Bloqueo: "bg-red-100 text-red-700",
};
const ICONO_EVENTO = { Ingreso: "🟢", Salida: "🔴", "Intento fallido": "🟡", Bloqueo: "⛔" };
const EVENTOS = ["Ingreso", "Salida", "Intento fallido", "Bloqueo", "Recuperación solicitada", "Contraseña restablecida"];

function UsuariosAcceso({ usuarioActual }) {
  const [evento, setEvento] = useState("");
  const [version, setVersion] = useState(0); // al aumentar, el hook vuelve a pedir el log
  const { datos: accesos, cargando, error } = useApi(
    `/accesos?limite=100${evento ? `&evento=${encodeURIComponent(evento)}` : ""}&v=${version}`
  );

  return (
    <div className="space-y-8">
      {/* Módulo CRUD de Usuarios (solo Administrador) */}
      <PaginaModulo
        titulo="Gestión de Usuarios y Permisos"
        descripcion="Administra las credenciales, contraseñas encriptadas y roles de los usuarios del sistema."
        boton="Crear Usuario"
        endpoint="/usuarios"
        permisos={permisosDe(usuarioActual?.perfil, "usuarios")}
        campos={[
          { nombre: "usuario", etiqueta: "Nombre de Usuario", patron: /^[A-Za-z0-9._-]{3,50}$/, mensajePatron: "3 a 50 caracteres: letras, números, punto, guion o guion bajo." },
          { nombre: "correo", etiqueta: "Correo Institucional", tipo: "email" },
          { nombre: "contrasena", etiqueta: "Contraseña de Acceso", tipo: "password" },
          { nombre: "perfil", etiqueta: "Rol / Permisos", tipo: "select", opciones: ["Administrador", "Coordinador", "Voluntario"] },
        ]}
        columnas={["usuario", "correo", "contrasena", "perfil"]}
        estadisticas={(filas) => [
          { nombre: "Usuarios Habilitados", valor: filas.length },
          { nombre: "Administradores", valor: filas.filter((f) => f.perfil === "Administrador").length },
          { nombre: "Roles Configurados", valor: new Set(filas.map((f) => f.perfil)).size },
        ]}
      />

      {/* Log de acceso del sistema (lo registra el servidor: IP real, navegador, evento y hora) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 sm:text-base">🛡️ Registro de Auditoría y Accesos (Log del Sistema)</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Historial de ingresos y salidas con usuario, IP, navegador, evento y fecha/hora exacta. Es de solo lectura.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={evento}
              onChange={(e) => setEvento(e.target.value)}
              aria-label="Filtrar por evento"
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              <option value="">Todos los eventos</option>
              {EVENTOS.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            <button
              onClick={() => setVersion((v) => v + 1)}
              className="cursor-pointer rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-blue-900 hover:bg-slate-100"
            >
              🔄 Refrescar
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-600">
              <tr>
                <th className="px-4 py-3.5">Usuario</th>
                <th className="px-4 py-3.5">Dirección IP</th>
                <th className="px-4 py-3.5">Evento</th>
                <th className="px-4 py-3.5">Navegador Web</th>
                <th className="px-4 py-3.5">Fecha y Hora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cargando ? (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-xs text-slate-400">Cargando registro de accesos...</td></tr>
              ) : error ? (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-xs font-semibold text-red-600">⚠️ {error}</td></tr>
              ) : accesos?.length > 0 ? (
                accesos.map((acceso) => (
                  <tr key={acceso.id} className="transition hover:bg-blue-50/30">
                    <td className="px-4 py-3.5 font-bold text-slate-800">{acceso.usuario}</td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-blue-900">{acceso.ip}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black ${COLOR_EVENTO[acceso.evento] || "bg-blue-100 text-blue-800"}`}>
                        {ICONO_EVENTO[acceso.evento] || "🔵"} {acceso.evento}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{acceso.navegador}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-600">
                      {new Date(acceso.fecha).toLocaleString("es-BO", { dateStyle: "short", timeStyle: "medium" })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="5" className="px-4 py-8 text-center text-xs text-slate-400">No hay eventos registrados con este filtro.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default UsuariosAcceso;
