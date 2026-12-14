import { useEffect, useMemo, useState } from "react";
import { api, obtener } from "../api";

// PaginaModulo: pantalla CRUD reutilizable conectada a la API.


// Fortaleza de la contraseña: Débil, Intermedia o Fuerte
function medirFortaleza(contrasena) {
  if (!contrasena) return { texto: "Sin contraseña", color: "bg-slate-200", ancho: "0%" };
  let puntos = 0;
  if (contrasena.length >= 8) puntos++;
  if (/[A-Z]/.test(contrasena)) puntos++;
  if (/[a-z]/.test(contrasena)) puntos++;
  if (/[0-9]/.test(contrasena)) puntos++;
  if (/[^A-Za-z0-9]/.test(contrasena)) puntos++;

  if (puntos <= 2) return { texto: "Débil", color: "bg-red-500", ancho: "33%" };
  if (puntos <= 4) return { texto: "Intermedia", color: "bg-amber-500", ancho: "66%" };
  return { texto: "Fuerte", color: "bg-blue-700", ancho: "100%" };
}

const REGEX_CLAVE_VALIDA = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const normalizarOpcion = (o) => (typeof o === "string" ? { valor: o, etiqueta: o } : o);
const formatearHora = (h) => (typeof h === "string" && /^\d{2}:\d{2}:\d{2}$/.test(h) ? h.slice(0, 5) : h);

const COLORES_ETIQUETA = {
  Activo: "bg-emerald-100 text-emerald-800", "En ejecución": "bg-emerald-100 text-emerald-800", Presente: "bg-emerald-100 text-emerald-800",
  Cumplido: "bg-emerald-100 text-emerald-800", Finalizado: "bg-slate-200 text-slate-700", Finalizada: "bg-slate-200 text-slate-700",
  Inactivo: "bg-slate-200 text-slate-700", Cancelado: "bg-red-100 text-red-700", Ausente: "bg-red-100 text-red-700",
  Pendiente: "bg-amber-100 text-amber-800", Planificado: "bg-blue-100 text-blue-800", Programada: "bg-blue-100 text-blue-800",
  "En curso": "bg-blue-100 text-blue-800", "En evaluación": "bg-amber-100 text-amber-800", Justificado: "bg-amber-100 text-amber-800",
  Administrador: "bg-blue-900 text-amber-300", Coordinador: "bg-blue-100 text-blue-900", Voluntario: "bg-amber-100 text-amber-900",
};

function PaginaModulo({
  titulo,
  descripcion,
  endpoint,
  campos = [],
  columnas = [],
  estadisticas,
  boton = "Registrar",
  permisos = { crear: true, editar: true, eliminar: true },
}) {
  const [registros, setRegistros] = useState([]);
  const [activos, setActivos] = useState([]); // para las estadísticas (registros activos)
  const [claveCargada, setClaveCargada] = useState(""); 
  const [errorCarga, setErrorCarga] = useState("");
  const [verEliminados, setVerEliminados] = useState(false);
  const [catalogos, setCatalogos] = useState({}); 

  const [datos, setDatos] = useState({});
  const [errores, setErrores] = useState({});
  const [mensaje, setMensaje] = useState({ texto: "", tipo: "ok" });
  const [idEditando, setIdEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const fortaleza = useMemo(() => medirFortaleza(datos.contrasena || ""), [datos.contrasena]);

  // ---------- Cargar el listado desde la API ----------
  // (tras crear, editar, eliminar...)
  const [version, setVersion] = useState(0);
  const cargar = () => setVersion((v) => v + 1);
  const claveActual = `${endpoint}|${verEliminados}`;
  const cargando = claveCargada !== claveActual;

  useEffect(() => {
    let activo = true;
    obtener(`${endpoint}${verEliminados ? "?eliminados=true" : ""}`)
      .then((lista) => {
        if (!activo) return;
        setRegistros(lista);
        if (!verEliminados) setActivos(lista);
        setErrorCarga("");
      })
      .catch((error) => activo && setErrorCarga(error.message))
      .finally(() => activo && setClaveCargada(claveActual));
    return () => { activo = false; };
  }, [endpoint, verEliminados, version, claveActual]);

  // ---------- Cargar listas desplegables (voluntarios, proyectos) ----------
  const clavesCatalogo = useMemo(() => [...new Set(campos.filter((c) => c.opcionesDe).map((c) => c.opcionesDe))], [campos]);
  const textoClaves = clavesCatalogo.join(",");
  useEffect(() => {
    let activo = true;
    Promise.all(
      textoClaves.split(",").filter(Boolean).map(async (clave) => {
        const lista = await obtener(`/catalogos/${clave}`);
        return [clave, lista.map((x) => ({ valor: String(x.id), etiqueta: x.nombre }))];
      })
    )
      .then((pares) => activo && setCatalogos(Object.fromEntries(pares)))
      .catch(() => {});
    return () => { activo = false; };
  }, [textoClaves]);

  const opcionesDe = (campo) => (campo.opcionesDe ? catalogos[campo.opcionesDe] || [] : (campo.opciones || []).map(normalizarOpcion));

  function avisar(texto, tipo = "ok") {
    setMensaje({ texto, tipo });
  }

  function manejarCambio(evento) {
    const { name, value } = evento.target;
    setDatos((actuales) => ({ ...actuales, [name]: value }));
    setErrores((actuales) => ({ ...actuales, [name]: "" }));
    setMensaje({ texto: "", tipo: "ok" });
  }

  // ---------- Validaciones del formulario ----------
  function validarFormulario() {
    const nuevosErrores = {};
    campos.forEach((campo) => {
      const valor = String(datos[campo.nombre] ?? "").trim();
      const requerido = campo.requerido !== false && !(campo.tipo === "password" && idEditando);

      if (requerido && !valor) {
        nuevosErrores[campo.nombre] = "Este campo es requerido.";
      } else if (campo.tipo === "email" && valor && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
        nuevosErrores[campo.nombre] = "Formato de correo no válido.";
      } else if (campo.tipo === "password" && valor && !REGEX_CLAVE_VALIDA.test(valor)) {
        nuevosErrores[campo.nombre] = "Mínimo 8 caracteres, con mayúscula, minúscula y número.";
      } else if (campo.tipo === "tel" && valor && !/^[0-9+()\s-]{7,20}$/.test(valor)) {
        nuevosErrores[campo.nombre] = "Número de teléfono no válido.";
      } else if (campo.tipo === "number" && valor && !(Number(valor) > 0)) {
        nuevosErrores[campo.nombre] = "Debe ser un número mayor a 0.";
      } else if (campo.patron && valor && !campo.patron.test(valor)) {
        nuevosErrores[campo.nombre] = campo.mensajePatron || "Formato no válido.";
      }
    });
    return nuevosErrores;
  }

  // Convierte lo escrito en el formulario al JSON que espera la API
  function armarCuerpo() {
    const cuerpo = {};
    campos.forEach((campo) => {
      const valor = String(datos[campo.nombre] ?? "").trim();
      if (valor === "") {
        // Campo vacío: al editar se envía null solo si el campo admite quedar vacío
        if (idEditando && campo.anulable) cuerpo[campo.nombre] = null;
        return; // si no, se omite (no cambiar)
      }
      cuerpo[campo.nombre] = campo.tipo === "number" || campo.opcionesDe ? Number(valor) : valor;
    });
    return cuerpo;
  }

  // ---------- Crear o actualizar ----------
  async function manejarEnvio(evento) {
    evento.preventDefault();
    const nuevosErrores = validarFormulario();
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) {
      avisar("⚠️ Por favor revisa los campos en rojo.", "error");
      return;
    }

    setGuardando(true);
    try {
      await api(idEditando ? `${endpoint}/${idEditando}` : endpoint, {
        metodo: idEditando ? "PATCH" : "POST",
        cuerpo: armarCuerpo(),
      });
      avisar(idEditando ? "✅ Registro actualizado correctamente." : "✅ Registro guardado con éxito.");
      setDatos({});
      setIdEditando(null);
      cargar();
    } catch (error) {
      // Errores de validación del servidor: se muestran bajo cada campo
      const porCampo = {};
      (error.extra?.errores || []).forEach((e) => { porCampo[e.campo] = e.mensaje; });
      setErrores(porCampo);
      avisar(`⚠️ ${error.message}`, "error");
    } finally {
      setGuardando(false);
    }
  }

  function editarRegistro(registro) {
    const valores = {};
    campos.forEach((campo) => {
      if (campo.tipo === "password") { valores[campo.nombre] = ""; return; }
      const v = registro[campo.nombre];
      valores[campo.nombre] = v === null || v === undefined ? "" : String(formatearHora(v));
    });
    setDatos(valores);
    setIdEditando(registro.id);
    setErrores({});
    avisar("Modo edición activado. Modifica los campos y haz clic en Guardar.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelarEdicion() {
    setDatos({});
    setIdEditando(null);
    setErrores({});
    setMensaje({ texto: "", tipo: "ok" });
  }

  // ---------- Eliminación lógica y restauración ----------
  async function cambiarEliminacion(registro) {
    try {
      if (registro.eliminado) {
        await api(`${endpoint}/${registro.id}/restaurar`, { metodo: "PATCH" });
        avisar("♻️ Registro restaurado con éxito a la lista de activos.");
      } else {
        if (!window.confirm("¿Dar de baja este registro? (eliminación lógica: podrás restaurarlo desde la papelera)")) return;
        await api(`${endpoint}/${registro.id}`, { metodo: "DELETE" });
        avisar("🗑️ Registro desactivado (Eliminación lógica aplicada).");
        if (idEditando === registro.id) cancelarEdicion();
      }
      cargar();
    } catch (error) {
      avisar(`⚠️ ${error.message}`, "error");
    }
  }

  const tarjetas = typeof estadisticas === "function" ? estadisticas(activos) : estadisticas || [];
  const hayAcciones = permisos.editar || permisos.eliminar;

  // Valor mostrado en una celda
  function celda(registro, columna) {
    const clave = typeof columna === "string" ? columna : columna.clave;
    if (typeof columna !== "string" && columna.render) return columna.render(registro);
    if (clave === "contrasena") return <span className="font-mono text-xs text-slate-400">🔒 ••••••••</span>;
    const valor = formatearHora(registro[clave]);
    if (valor === null || valor === undefined || valor === "") return "—";
    if (COLORES_ETIQUETA[valor] && (clave === "estado" || clave === "perfil")) {
      return <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-black ${COLORES_ETIQUETA[valor]}`}>{valor}</span>;
    }
    return String(valor);
  }

  const etiquetaColumna = (columna) =>
    typeof columna === "string" ? campos.find((c) => c.nombre === columna)?.etiqueta || columna : columna.etiqueta;

  return (
    <div className="space-y-6">
      {/* Título y descripción del módulo */}
      <div>
        <h2 className="text-xl font-black text-slate-800 sm:text-2xl">{titulo}</h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">{descripcion}</p>
      </div>

      {/* Tarjetas de estadísticas calculadas con los datos reales */}
      {tarjetas.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tarjetas.map((dato) => (
            <article key={dato.nombre} className="rounded-2xl border border-l-4 border-slate-200 border-l-blue-800 bg-white p-4 shadow-xs sm:p-5">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{dato.nombre}</p>
              <p className="mt-2 text-2xl font-black text-blue-900 sm:text-3xl">{dato.valor}</p>
            </article>
          ))}
        </div>
      )}

      {/* Formulario de Registro / Edición (solo si el rol puede crear o editar) */}
      {campos.length > 0 && (idEditando ? permisos.editar : permisos.crear) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 sm:text-base">
              {idEditando ? "✏️ Editar Información" : "📝 Formulario de Registro"}
            </h3>
            {idEditando && (
              <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-700">Modificando registro existente</span>
            )}
          </div>

          <form onSubmit={manejarEnvio} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {campos.map((campo) => (
                <div key={campo.nombre} className="flex flex-col gap-1.5">
                  <label htmlFor={`campo-${campo.nombre}`} className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    {campo.etiqueta}{" "}
                    {campo.requerido !== false && !(campo.tipo === "password" && idEditando) && <span className="text-red-500">*</span>}
                  </label>

                  {campo.tipo === "select" || campo.opcionesDe ? (
                    <select
                      id={`campo-${campo.nombre}`}
                      name={campo.nombre}
                      value={datos[campo.nombre] || ""}
                      onChange={manejarCambio}
                      className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">{campo.requerido === false ? "-- Ninguno --" : "-- Seleccionar opción --"}</option>
                      {opcionesDe(campo).map((opcion) => (
                        <option key={opcion.valor} value={opcion.valor}>{opcion.etiqueta}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id={`campo-${campo.nombre}`}
                      type={campo.tipo || "text"}
                      name={campo.nombre}
                      value={datos[campo.nombre] || ""}
                      onChange={manejarCambio}
                      autoComplete={campo.tipo === "password" ? "new-password" : "off"}
                      step={campo.tipo === "number" ? "any" : undefined}
                      min={campo.tipo === "number" ? "0" : undefined}
                      placeholder={
                        campo.tipo === "password" && idEditando
                          ? "Déjala vacía para no cambiarla"
                          : campo.placeholder || `Ingresa ${campo.etiqueta.toLowerCase()}`
                      }
                      className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  )}

                  {errores[campo.nombre] && <span className="text-xs font-semibold text-red-600">{errores[campo.nombre]}</span>}

                  {/* Medidor de contraseña: Débil / Intermedia / Fuerte */}
                  {campo.tipo === "password" && (
                    <div className="mt-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full transition-all duration-300 ${fortaleza.color}`} style={{ width: fortaleza.ancho }} />
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-600">Nivel de Seguridad:</span>
                        <span className={`font-black ${fortaleza.texto === "Débil" ? "text-red-600" : fortaleza.texto === "Intermedia" ? "text-amber-600" : "text-blue-700"}`}>
                          {fortaleza.texto}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        🔒 La contraseña viaja al servidor y allí se guarda <strong>encriptada (hash scrypt con sal)</strong>; nunca en texto plano.
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {mensaje.texto && (
              <p className={`rounded-xl border p-2.5 text-xs font-semibold sm:text-sm ${mensaje.tipo === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-blue-200 bg-blue-50 text-blue-900"}`}>
                {mensaje.texto}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={guardando}
                className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-black text-blue-950 shadow-xs transition hover:bg-amber-500 disabled:opacity-60 sm:text-sm"
              >
                {guardando ? "Guardando..." : idEditando ? "💾 Guardar Cambios" : `+ ${boton}`}
              </button>
              {idEditando && (
                <button type="button" onClick={cancelarEdicion} className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 sm:text-sm">
                  Cancelar Edición
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      {/* Mensajes cuando no hay formulario visible (ej. tras eliminar) */}
      {mensaje.texto && !(campos.length > 0 && (idEditando ? permisos.editar : permisos.crear)) && (
        <p className={`rounded-xl border p-2.5 text-xs font-semibold sm:text-sm ${mensaje.tipo === "error" ? "border-red-200 bg-red-50 text-red-700" : "border-blue-200 bg-blue-50 text-blue-900"}`}>{mensaje.texto}</p>
      )}

      {/* Tabla de Registros (CRUD y Eliminación Lógica) */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h3 className="text-sm font-bold text-slate-800 sm:text-base">📋 Listado de Registros</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {verEliminados ? "Mostrando registros dados de baja (Eliminación Lógica)" : "Mostrando registros habilitados y activos"}
            </p>
          </div>
          {permisos.eliminar && (
            <button
              type="button"
              onClick={() => setVerEliminados((prev) => !prev)}
              className={`cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold transition ${
                verEliminados ? "border-blue-800 bg-blue-800 text-white hover:bg-blue-900" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {verEliminados ? "👀 Ver Registros Activos" : "🗑️ Ver Eliminados / Papelera"}
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-600">
              <tr>
                {columnas.map((columna) => (
                  <th key={typeof columna === "string" ? columna : columna.clave} className="px-4 py-3.5">{etiquetaColumna(columna)}</th>
                ))}
                {hayAcciones && <th className="px-4 py-3.5 text-right">Acciones</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cargando ? (
                <tr><td colSpan={columnas.length + 1} className="px-4 py-8 text-center text-xs text-slate-400">Cargando datos del servidor...</td></tr>
              ) : errorCarga ? (
                <tr><td colSpan={columnas.length + 1} className="px-4 py-8 text-center text-xs font-semibold text-red-600">⚠️ {errorCarga}</td></tr>
              ) : registros.length > 0 ? (
                registros.map((registro) => (
                  <tr key={registro.id} className="transition hover:bg-blue-50/40">
                    {columnas.map((columna) => (
                      <td key={typeof columna === "string" ? columna : columna.clave} className="px-4 py-3.5 text-slate-700">{celda(registro, columna)}</td>
                    ))}
                    {hayAcciones && (
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!registro.eliminado && permisos.editar && (
                            <button onClick={() => editarRegistro(registro)} className="cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-100">✏️ Editar</button>
                          )}
                          {permisos.eliminar && (
                            <button
                              onClick={() => cambiarEliminacion(registro)}
                              className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold ${
                                registro.eliminado ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100" : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                              }`}
                            >
                              {registro.eliminado ? "♻️ Restaurar" : "🗑️ Eliminar"}
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columnas.length + 1} className="px-4 py-8 text-center text-xs text-slate-400">
                    {verEliminados ? "La papelera está vacía." : "No hay registros para mostrar."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default PaginaModulo;
