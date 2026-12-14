import { config } from "../config/entorno.js";

// =====================================================================
// CORS: frontend consuma API.
//    redes locales (192.168.x.x, 10.x.x.x...) para probar desde un celular.
// =====================================================================
const REDES_LOCALES = /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

const origenPermitido = (origen) =>
  config.frontendUrls.includes(origen) || (!config.produccion && REDES_LOCALES.test(origen));

export function cors(req, res, next) {
  const origen = req.get("origin");
  if (origen && origenPermitido(origen)) {
    res.set("Access-Control-Allow-Origin", origen);
    res.set("Vary", "Origin");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204); // respuesta a la "pre-petición" del navegador
  next();
}
