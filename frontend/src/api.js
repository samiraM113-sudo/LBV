
// CLIENTE DE LA API ( Frontend <-> Backend)

const URL_BASE = (
  import.meta.env?.VITE_API_URL ||
  (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:3001` : "http://localhost:3001")
).replace(/\/$/, "");

const CLAVE_TOKEN = "lbv_token";
const almacen = typeof sessionStorage !== "undefined" ? sessionStorage : null;
let token = null;
try { token = almacen?.getItem(CLAVE_TOKEN) ?? null; } catch { token = null; }

export const tieneSesionGuardada = () => Boolean(token);

export function guardarToken(nuevo) {
  token = nuevo;
  try { almacen?.setItem(CLAVE_TOKEN, nuevo); } catch { /* sin almacenamiento: la sesión dura hasta recargar */ }
}

export function borrarToken() {
  token = null;
  try { almacen?.removeItem(CLAVE_TOKEN); } catch { /* nada que borrar */ }
}

// Error de la API: conserva el código HTTP y los errores por campo del backend
export class ErrorApi extends Error {
  constructor(estado, mensaje, extra = {}) {
    super(mensaje);
    this.estado = estado;
    this.extra = extra; // { errores: [{campo, mensaje}], segundosRestantes, intentosRestantes }
  }
}

// Si el servidor responde 401 con una sesión abierta, avisamos a App para volver al login
let alExpirar = null;
export const alExpirarSesion = (funcion) => { alExpirar = funcion; };

// Petición genérica. Devuelve el JSON completo { ok, mensaje, datos }.
export async function api(ruta, { metodo = "GET", cuerpo } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method: metodo,
      headers: {
        ...(cuerpo !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi(0, "No se pudo conectar con el servidor. Verifica que el backend esté encendido.");
  }

  let json = null;
  try { json = await respuesta.json(); } catch { /* respuesta sin JSON */ }

  if (!respuesta.ok) {
    if (respuesta.status === 401 && token && !ruta.startsWith("/auth/login")) {
      borrarToken();
      alExpirar?.();
    }
    throw new ErrorApi(respuesta.status, json?.mensaje || `Error ${respuesta.status} del servidor`, json || {});
  }
  return json;
}

// Atajo: devuelve solo "datos"
export const obtener = async (ruta, opciones) => (await api(ruta, opciones)).datos;
