import nodemailer from "nodemailer";
import { config } from "../config/entorno.js";

// =====================================================================
// ENVÍO DE CORREO REAL (Gmail + nodemailer)
//   CORREO_USUARIO = tu_cuenta@gmail.com
//   CORREO_CLAVE   = "contraseña de aplicación" de 16 letras

const { usuario, clave } = config.correo;
const hayCredenciales = Boolean(usuario && clave);

// El "transporte" es la conexión SMTP con Gmail 
const transporte = hayCredenciales
  ? nodemailer.createTransport({ service: "gmail", auth: { user: usuario, pass: clave } })
  : null;

export async function enviarCorreo({ para, asunto, texto }) {
  if (!transporte) {
    console.log(`[CORREO NO ENVIADO: faltan CORREO_USUARIO y CORREO_CLAVE en .env] Para: ${para} | Asunto: ${asunto}\n${texto}`);
    return { enviado: false };
  }
  await transporte.sendMail({
    from: `"Legión de la Buena Voluntad" <${usuario}>`,
    to: para,
    subject: asunto,
    text: texto,
  });
  console.log(`Correo enviado a ${para} (${asunto})`);
  return { enviado: true };
}
