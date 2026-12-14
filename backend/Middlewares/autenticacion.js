import { Op } from "sequelize";
import { Sesion } from "../Modelos/sesionModelo.js";
import { Usuario } from "../Modelos/usuarioModelo.js";
import { huellaToken } from "../Utils/seguridad.js";
import { ErrorApi } from "../Utils/errores.js";

// Roles del sistema (los mismos del frontend)
export const ADMIN = "Administrador";
export const COORD = "Coordinador";
export const VOLUNT = "Voluntario";

// =====================================================================
// AUTENTICACIÓN: ¿quién eres?
// El frontend envía el token Authorization: Bearer <token>.
// Buscamos su huella en la tabla "sesiones" y comprobamos que no esté
// vencida ni revocada (cerrar sesión en el servidor).
// =====================================================================
export const autenticar = async (req, res, next) => {
  const cabecera = req.get("authorization") || "";
  const [tipo, token] = cabecera.split(" ");
  if (tipo !== "Bearer" || !token) {
    throw new ErrorApi(401, "Debes iniciar sesión para usar este recurso");
  }

  const sesion = await Sesion.findOne({
    where: { token_hash: huellaToken(token), revocada: false, expira: { [Op.gt]: new Date() } },
    // required:true -> si el usuario fue eliminado
    include: [{ model: Usuario, as: "usuario", required: true }],
  });
  if (!sesion) throw new ErrorApi(401, "Sesión inválida o expirada. Inicia sesión nuevamente");

  req.sesion = sesion;
  req.usuario = sesion.usuario; 
  next();
};

// =====================================================================
// AUTORIZACIÓN: ¿qué puedes hacer?  (control de permisos por rol)
// En rutas permitir(ADMIN, COORD)
// El servidor es quien decide
// =====================================================================
export const permitir = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario?.perfil)) {
    throw new ErrorApi(403, `Tu rol (${req.usuario?.perfil}) no tiene permiso para esta operación`);
  }
  next();
};
