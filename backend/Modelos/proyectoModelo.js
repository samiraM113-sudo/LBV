import { DataTypes } from "sequelize";
import { sequelize } from "../config/bd.js";

// MODELO: proyectos (módulo "Proyectos y programas")
export const Proyecto = sequelize.define(
  "proyectos",
  {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    responsable: { type: DataTypes.STRING(100), allowNull: false },
    fecha: { type: DataTypes.DATEONLY, allowNull: false }, // fecha de inicio
    estado: { type: DataTypes.ENUM("Planificado", "En ejecución", "Finalizado"), allowNull: false, defaultValue: "Planificado" },
    eliminado: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { defaultScope: { where: { eliminado: false } } }
);
