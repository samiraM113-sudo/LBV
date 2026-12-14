import crypto from "node:crypto";
import { config } from "../config/entorno.js";

// =====================================================================
// CAPTCHA 
// =====================================================================
const captchas = new Map(); // id -> { resultado, expira }

export function crearCaptcha() {
  // Limpieza de captchas vencidos
  const ahora = Date.now();
  for (const [id, c] of captchas) if (c.expira < ahora) captchas.delete(id);

  const n1 = crypto.randomInt(1, 10);
  const n2 = crypto.randomInt(1, 10);
  const id = crypto.randomUUID();
  captchas.set(id, { resultado: n1 + n2, expira: ahora + config.seguridad.minutosCaptcha * 60_000 });
  return { captchaId: id, pregunta: `${n1} + ${n2}` }; 
}

export function verificarCaptcha(id, respuesta) {
  const captcha = captchas.get(id);
  captchas.delete(id); // de un solo uso: acierte o falle, ya no sirve
  if (!captcha || captcha.expira < Date.now()) return false;
  return Number.parseInt(String(respuesta).trim(), 10) === captcha.resultado;
}
