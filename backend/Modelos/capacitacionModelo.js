import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: capacitaciones (cursos y talleres)
export const Capacitacion = sequelize.define(
  "capacitaciones",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    fecha: { type: DataTypes.DATEONLY, allowNull: false },
    responsable: { type: DataTypes.STRING(100), allowNull: false }, // instructor
    estado: { type: DataTypes.ENUM("Programada", "En curso", "Finalizada"), allowNull: false, defaultValue: "Programada" },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { defaultScope: { where: { eliminado: false } } }
);
