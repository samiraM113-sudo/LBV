import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: voluntarios
export const Voluntario = sequelize.define(
  "voluntarios",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(100), allowNull: false },
    documento: { type: DataTypes.STRING(20), allowNull: false, unique: true }, // C.I.
    correo: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    telefono: { type: DataTypes.STRING(20), allowNull: false },
    disponibilidad: { type: DataTypes.STRING(100), allowNull: false },
    estado: { type: DataTypes.ENUM("Activo", "Inactivo", "En evaluación"), allowNull: false, defaultValue: "En evaluación" },
    fecha_registro: { type: DataTypes.DATEONLY, allowNull: false, defaultValue: DataTypes.NOW },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { defaultScope: { where: { eliminado: false } } } // eliminacion: no se listan los "eliminados"
);
