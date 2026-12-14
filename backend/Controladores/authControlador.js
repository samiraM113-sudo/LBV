import { Op } from "sequelize";
import { body } from "express-validator";
import { Usuario } from "../Modelos/usuarioModelo.js";
import { Sesion } from "../Modelos/sesionModelo.js";
import { Acceso } from "../Modelos/accesoModelo.js";
import { Recuperacion } from "../Modelos/recuperacionModelo.js";
import { config } from "../config/entorno.js";
import { ErrorApi } from "../Utils/errores.js";
import { ok, responder } from "../Utils/respuestas.js";
import { crearCaptcha, verificarCaptcha } from "../Utils/captcha.js";
import { segundosDeBloqueo, registrarFallo, reiniciarIntentos } from "../Utils/bloqueos.js";
import { enviarCorreo } from "../Utils/correo.js";
import {
  verificarContrasena, hashearContrasena, HASH_FALSO, REGEX_CONTRASENA_FUERTE,
  generarToken, huellaToken, generarCodigo, huellaCodigo, obtenerIp, obtenerNavegador,
} from "../Utils/seguridad.js";

// ---------------------------------------------------------------------
// Auditoría: guarda una fila en accesos_log (usuario, IP, navegador, evento, fecha)
// ---------------------------------------------------------------------
const registrarEvento = (req, usuario, evento) =>
  Acceso.create({ usuario, ip: obtenerIp(req), evento, navegador: obtenerNavegador(req) });

// =====================================================================
// VALIDACIONES (express-validator)
// =====================================================================
export const validacionesLogin = [
  body("usuario").trim().notEmpty().withMessage("Ingresa tu usuario"),
  body("contrasena").notEmpty().withMessage("Ingresa tu contraseña"),
  body("captchaId").notEmpty().withMessage("Falta el identificador del CAPTCHA"),
  body("captchaRespuesta").notEmpty().withMessage("Resuelve el CAPTCHA"),
];

export const validacionesSolicitarCodigo = [
  body("correo").trim().isEmail().withMessage("Ingresa un correo válido").toLowerCase(),
];

export const validacionesConfirmarCodigo = [
  body("correo").trim().isEmail().withMessage("Ingresa un correo válido").toLowerCase(),
  body("codigo").trim().matches(/^\d{4}$/).withMessage("El código debe tener 4 dígitos"),
  body("nuevaContrasena")
    .matches(REGEX_CONTRASENA_FUERTE)
    .withMessage("La contraseña debe tener mínimo 8 caracteres, con mayúscula, minúscula y número"),
];

// =====================================================================
// GET /auth/captcha  -> el servidor inventa la suma y devuelve solo la pregunta
// =====================================================================
export const obtenerCaptcha = (req, res) => {
  ok(res, crearCaptcha(), "CAPTCHA generado");
};

// =====================================================================
// POST /auth/login
// Orden de comprobaciones: bloqueo -> CAPTCHA -> credenciales
// =====================================================================
export const login = async (req, res) => {
  const { usuario, contrasena, captchaId, captchaRespuesta } = req.body;
  const nombre = usuario.toLowerCase();
  const claves = [`usuario:${nombre}`, `ip:${obtenerIp(req)}`];

  // 1) ¿Está bloqueado? (consultado en la BD: no se puede evitar recargando la página)
  const segundos = await segundosDeBloqueo(claves);
  if (segundos > 0) {
    throw new ErrorApi(429, `Acceso bloqueado. Espera ${segundos} segundos para reintentar`, { segundosRestantes: segundos });
  }

  // 2) CAPTCHA (se valida en el servidor y es de un solo uso)
  // 3) Credenciales: siempre se calcula el hash aunque el usuario no exista (mismo tiempo de respuesta)
  const captchaCorrecto = verificarCaptcha(captchaId, captchaRespuesta);
  const cuenta = await Usuario.scope("conClave").findOne({ where: { usuario: nombre } });
  const claveCorrecta = await verificarContrasena(contrasena, cuenta ? cuenta.contrasena_hash : HASH_FALSO);

  if (!captchaCorrecto || !cuenta || !claveCorrecta) {
    const fallo = await registrarFallo(claves);
    await registrarEvento(req, nombre, "Intento fallido");
    if (fallo.bloqueado) {
      await registrarEvento(req, nombre, "Bloqueo");
      throw new ErrorApi(429, `Superaste el límite de ${config.seguridad.maxIntentos} intentos. Acceso bloqueado ${fallo.segundos} segundos`, { segundosRestantes: fallo.segundos });
    }
    // Mensaje genérico: no revela si falló el usuario o la contraseña
    const mensaje = captchaCorrecto ? "Usuario o contraseña incorrectos" : "El resultado del CAPTCHA es incorrecto";
    throw new ErrorApi(401, mensaje, { intentosRestantes: fallo.intentosRestantes });
  }

  // Éxito: se limpian los contadores y se crea la sesión
  await reiniciarIntentos(claves);
  const token = generarToken();
  const expira = new Date(Date.now() + config.seguridad.horasSesion * 3600_000);
  await Sesion.create({ usuario_id: cuenta.id, token_hash: huellaToken(token), ip: obtenerIp(req), navegador: obtenerNavegador(req), expira });
  await registrarEvento(req, cuenta.usuario, "Ingreso");

  ok(res, {
    token,
    expira,
    usuario: { id: cuenta.id, usuario: cuenta.usuario, correo: cuenta.correo, perfil: cuenta.perfil },
  }, "Inicio de sesión exitoso");
};

// =====================================================================
// POST /auth/logout  (requiere token) -> revoca la sesión en el servidor
// =====================================================================
export const logout = async (req, res) => {
  await req.sesion.update({ revocada: true });
  await registrarEvento(req, req.usuario.usuario, "Salida");
  ok(res, null, "Sesión cerrada correctamente");
};

// GET /auth/perfil  (requiere token) -> datos del usuario de la sesión
export const perfil = (req, res) => {
  const { id, usuario, correo, perfil: rol } = req.usuario;
  ok(res, { id, usuario, correo, perfil: rol, sesionExpira: req.sesion.expira }, "Sesión activa");
};

// =====================================================================
// RECUPERACIÓN DE CONTRASEÑA (como en el frontend)
// =====================================================================

// Paso 1: POST /auth/recuperar/solicitar  { correo }
export const solicitarCodigo = async (req, res) => {
  const { correo } = req.body;
  const cuenta = await Usuario.findOne({ where: { correo } });
  let codigoDemo = null;

  // Siempre se responde lo mismo, así nadie puede averiguar qué correos existen
  if (cuenta) {
    const codigo = generarCodigo();
    await Recuperacion.update({ usado: true }, { where: { usuario_id: cuenta.id, usado: false } }); // anula códigos previos
    await Recuperacion.create({
      usuario_id: cuenta.id,
      codigo_hash: huellaCodigo(codigo, cuenta.id),
      expira: new Date(Date.now() + config.seguridad.minutosCodigoRecuperacion * 60_000),
    });
    try {
      await enviarCorreo({
        para: cuenta.correo,
        asunto: "Código de recuperación - LBV",
        texto: `Tu código de verificación es ${codigo}. Vence en ${config.seguridad.minutosCodigoRecuperacion} minutos.\n\nSi no fuiste tú, ignora este mensaje.`,
      });
    } catch (error) {
      // Si Gmail falla no se rompe la respuesta (así no se revela qué correos existen)
      console.error("No se pudo enviar el correo de recuperación:", error.message);
    }
    await registrarEvento(req, cuenta.usuario, "Recuperación solicitada");
    if (config.modoDemo) codigoDemo = codigo; // SOLO en modo demostración (sin correo real)
  }
  responder(res, 200, "Si el correo está registrado, recibirás un código de verificación", codigoDemo ? { codigoDemo } : null);
};

// Paso 2: POST /auth/recuperar/confirmar  { correo, codigo, nuevaContrasena }
export const confirmarCodigo = async (req, res) => {
  const { correo, codigo, nuevaContrasena } = req.body;
  const cuenta = await Usuario.findOne({ where: { correo } });
  const fallo = new ErrorApi(400, "Código inválido o vencido");
  if (!cuenta) throw fallo;

  const pedido = await Recuperacion.findOne({
    where: { usuario_id: cuenta.id, usado: false, expira: { [Op.gt]: new Date() } },
    order: [["id", "DESC"]],
  });
  if (!pedido) throw fallo;

  // Límite de intentos del código
  if (pedido.intentos >= config.seguridad.maxIntentosCodigo) {
    await pedido.update({ usado: true });
    throw new ErrorApi(429, "Demasiados intentos. Solicita un código nuevo");
  }
  if (pedido.codigo_hash !== huellaCodigo(codigo, cuenta.id)) {
    await pedido.update({ intentos: pedido.intentos + 1 });
    throw fallo;
  }

  const usuarioConClave = await Usuario.scope("conClave").findByPk(cuenta.id);
  await usuarioConClave.update({ contrasena_hash: await hashearContrasena(nuevaContrasena) });
  await pedido.update({ usado: true });
  await Sesion.update({ revocada: true }, { where: { usuario_id: cuenta.id } }); // cierra todas las sesiones abiertas
  await reiniciarIntentos([`usuario:${cuenta.usuario}`]);
  await registrarEvento(req, cuenta.usuario, "Contraseña restablecida");
  ok(res, null, "Contraseña restablecida con éxito. Ya puedes iniciar sesión");
};
