import { body } from "express-validator";
import { Usuario } from "../Modelos/usuarioModelo.js";
import { Sesion } from "../Modelos/sesionModelo.js";
import { crearCrud } from "../Utils/fabricaCrud.js";
import { ErrorApi } from "../Utils/errores.js";
import { hashearContrasena, REGEX_CONTRASENA_FUERTE } from "../Utils/seguridad.js";
import { campo, unico } from "../Middlewares/validar.js";

// =====================================================================
// VALIDACIONES (express-validator)
// "esActualizacion" = true -> es PATCH: cada campo es opcional, pero si llega se valida.
// =====================================================================
export const validacionesUsuario = (esActualizacion = false) => [
  campo(body, "usuario", esActualizacion)
    .trim().toLowerCase()
    .notEmpty().withMessage("El nombre de usuario es obligatorio")
    .isLength({ min: 3, max: 50 }).withMessage("El usuario debe tener entre 3 y 50 caracteres")
    .matches(/^[a-z0-9._-]+$/).withMessage("El usuario solo admite letras, números, punto, guion y guion bajo")
    .custom(unico(Usuario, "usuario", "Ese nombre de usuario ya está en uso")),

  campo(body, "correo", esActualizacion)
    .trim().toLowerCase()
    .notEmpty().withMessage("El correo es obligatorio")
    .isEmail().withMessage("El formato del correo no es válido")
    .custom(unico(Usuario, "correo", "Ese correo ya está registrado")),

  campo(body, "contrasena", esActualizacion)
    .notEmpty().withMessage("La contraseña es obligatoria")
    .matches(REGEX_CONTRASENA_FUERTE).withMessage("La contraseña debe tener mínimo 8 caracteres, con mayúscula, minúscula y número"),

  campo(body, "perfil", esActualizacion)
    .isIn(["Administrador", "Coordinador", "Voluntario"]).withMessage("El rol debe ser Administrador, Coordinador o Voluntario"),
];

// =====================================================================
// CRUD de usuarios (solo Administrador, Rutas/usuarioRutas.js)
// =====================================================================
export const usuarios = crearCrud({
  Modelo: Usuario,
  etiqueta: "usuario",
  camposPermitidos: ["usuario", "correo", "contrasena", "perfil"],
  atributos: { exclude: ["contrasena_hash"] },

  // La contraseña llega en texto plano por HTTP, pero se guarda hasheada
  antesDeCrear: async (datos) => {
    const { contrasena, ...resto } = datos;
    return { ...resto, contrasena_hash: await hashearContrasena(contrasena) };
  },

  antesDeActualizar: async (datos, registro, req) => {
    // Evita que un administrador se quite a sí mismo el rol y deje el sistema sin admin
    if (registro.id === req.usuario.id && datos.perfil && datos.perfil !== registro.perfil) {
      throw new ErrorApi(409, "No puedes cambiar tu propio rol");
    }
    const { contrasena, ...resto } = datos;
    if (contrasena) {
      // Al cambiar la contraseña se cierran las sesiones abiertas de esa cuenta
      await Sesion.update({ revocada: true }, { where: { usuario_id: registro.id } });
      return { ...resto, contrasena_hash: await hashearContrasena(contrasena) };
    }
    return resto;
  },

  antesDeEliminar: async (registro, req) => {
    if (registro.id === req.usuario.id) throw new ErrorApi(409, "No puedes eliminar tu propia cuenta");
    await Sesion.update({ revocada: true }, { where: { usuario_id: registro.id } }); // expulsa sus sesiones
  },
});
