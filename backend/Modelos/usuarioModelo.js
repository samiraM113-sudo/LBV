import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// =====================================================================
// MODELO: usuarios 
// =====================================================================
export const Usuario = sequelize.define(
  "usuarios",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    usuario: { type: DataTypes.STRING(50), allowNull: false, unique: true },
    correo: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    contrasena_hash: { type: DataTypes.STRING(255), allowNull: false },
    perfil: { type: DataTypes.ENUM("Administrador", "Coordinador", "Voluntario"), allowNull: false },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    fecha_creacion: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  },
  {
    // Por defecto: solo usuarios activos y SIN el hash de la contraseña
    defaultScope: {
      attributes: { exclude: ["contrasena_hash"] },
      where: { eliminado: false },
    },
    scopes: {
      // Scope para el login: trae el hash (solo usuarios activos)
      conClave: { where: { eliminado: false } },
    },
  }
);
