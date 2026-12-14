import crypto from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(crypto.scrypt);

// =====================================================================
// SEGURIDAD: contraseñas, tokens, IP y navegador
// Solo usamos el módulo "crypto" que ya trae Node
// =====================================================================

// ---- Contraseñas -----------------------------------------------------
// Se guardan con scrypt + sal aleatoria. Formato guardado: "scrypt$<sal>$<hash>".
// Nunca se guarda la contraseña en texto plano.
export async function hashearContrasena(contrasena) {
  const sal = crypto.randomBytes(16).toString("hex");
  const hash = (await scrypt(contrasena, sal, 64)).toString("hex");
  return `scrypt$${sal}$${hash}`;
}

export async function verificarContrasena(contrasena, guardado) {
  const [algoritmo, sal, hash] = String(guardado || "").split("$");
  if (algoritmo !== "scrypt" || !sal || !hash) return false;
  const calculado = await scrypt(contrasena, sal, 64);
  const esperado = Buffer.from(hash, "hex");
  // timingSafeEqual evita ataques que miden el tiempo de comparación
  return calculado.length === esperado.length && crypto.timingSafeEqual(calculado, esperado);
}

// Hash de relleno: se usa cuando el usuario no existe, para que la respuesta
// tarde lo mismo y no se pueda descubrir qué usuarios existen.
export const HASH_FALSO = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;

// Política de contraseña fuerte (igual que el medidor del frontend)
export const REGEX_CONTRASENA_FUERTE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

// ---- Tokens de sesión ------------------------------------------------
// El token es un valor aleatorio. En la BD solo se guarda su huella SHA-256,
// así que aunque alguien lea la tabla "sesiones" no puede usar los tokens.
export const generarToken = () => crypto.randomBytes(48).toString("hex");
export const huellaToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// ---- Códigos de recuperación (4 dígitos, como en el frontend) --------
export const generarCodigo = () => String(crypto.randomInt(0, 10000)).padStart(4, "0");
export const huellaCodigo = (codigo, usuarioId) =>
  crypto.createHash("sha256").update(`${usuarioId}:${codigo}`).digest("hex");

// ---- Datos del cliente para la auditoría -----------------------------
// La IP la determina el SERVIDOR (el navegador no puede falsearla en el body).
export function obtenerIp(req) {
  const ip = (req.ip || req.socket?.remoteAddress || "desconocida").replace(/^::ffff:/, "");
  return ip === "::1" ? "127.0.0.1" : ip; // ::1 es "localhost" en IPv6
}

export function obtenerNavegador(req) {
  const agente = req.get("user-agent") || "";
  if (agente.includes("Edg/")) return "Microsoft Edge";
  if (agente.includes("Chrome/")) return "Google Chrome";
  if (agente.includes("Firefox/")) return "Mozilla Firefox";
  if (agente.includes("Safari/")) return "Safari";
  return agente ? "Otro navegador" : "Navegador Web";
}
