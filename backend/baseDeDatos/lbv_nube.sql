-- =====================================================================
--  LBV - Script SQL para BASE DE DATOS EN LA NUBE (TiDB Cloud / MySQL remoto)
-- =====================================================================
--  PARTE 1: SEGURIDAD Y ACCESO
-- =====================================================================

-- Usuarios del sistema. La contraseña se guarda HASHEADA (scrypt + sal), nunca en texto plano.
-- "eliminado" = eliminación lógica (se puede restaurar).
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(50) NOT NULL UNIQUE,
  correo VARCHAR(100) NOT NULL UNIQUE,
  contrasena_hash VARCHAR(255) NOT NULL,
  perfil ENUM('Administrador', 'Coordinador', 'Voluntario') NOT NULL,
  eliminado TINYINT(1) NOT NULL DEFAULT 0,
  fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sesiones abiertas (se guarda la huella SHA-256 del token, no el token)
CREATE TABLE sesiones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  ip VARCHAR(60) NOT NULL,
  navegador VARCHAR(100) NOT NULL,
  creada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expira DATETIME NOT NULL,
  revocada TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_sesiones_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Registro de auditoría: usuario, IP, navegador, evento y fecha/hora
CREATE TABLE accesos_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(50) NOT NULL,
  ip VARCHAR(60) NOT NULL,
  evento VARCHAR(40) NOT NULL,
  navegador VARCHAR(100) NOT NULL,
  fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_accesos_fecha (fecha),
  INDEX idx_accesos_usuario (usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bloqueo por 3 intentos fallidos (30 segundos), controlado por usuario e IP
CREATE TABLE bloqueos_acceso (
  id INT AUTO_INCREMENT PRIMARY KEY,
  clave VARCHAR(120) NOT NULL UNIQUE,
  intentos INT NOT NULL DEFAULT 0,
  bloqueado_hasta DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Códigos de recuperación de contraseña (vencen y tienen intentos limitados)
CREATE TABLE recuperaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  codigo_hash CHAR(64) NOT NULL,
  intentos INT NOT NULL DEFAULT 0,
  expira DATETIME NOT NULL,
  usado TINYINT(1) NOT NULL DEFAULT 0,
  creado DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recuperaciones_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
--  PARTE 2: MÓDULOS DEL SISTEMA
-- =====================================================================

CREATE TABLE voluntarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  documento VARCHAR(20) NOT NULL UNIQUE,
  correo VARCHAR(100) NOT NULL UNIQUE,
  telefono VARCHAR(20) NOT NULL,
  disponibilidad VARCHAR(100) NOT NULL,
  estado ENUM('Activo', 'Inactivo', 'En evaluación') NOT NULL DEFAULT 'En evaluación',
  fecha_registro DATE NOT NULL,
  eliminado TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE proyectos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  responsable VARCHAR(100) NOT NULL,
  fecha DATE NOT NULL,
  estado ENUM('Planificado', 'En ejecución', 'Finalizado') NOT NULL DEFAULT 'Planificado',
  eliminado TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Relaciones 1 a N:
--   un voluntario tiene muchas asignaciones y cada asignación pertenece a UN voluntario
--   un proyecto tiene muchas asignaciones (el proyecto es opcional en la asignación)
-- Decisión: no se puede borrar físicamente un voluntario con asignaciones (RESTRICT);
-- si se borra un proyecto, sus asignaciones se conservan sin proyecto (SET NULL).
CREATE TABLE asignaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voluntario_id INT NOT NULL,
  proyecto_id INT NULL,
  tarea VARCHAR(150) NOT NULL,
  fecha DATE NOT NULL,
  horario VARCHAR(50) NOT NULL,
  sede VARCHAR(100) NOT NULL,
  estado ENUM('Pendiente', 'Cumplido', 'Cancelado') NOT NULL DEFAULT 'Pendiente',
  eliminado TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_asignaciones_fecha (fecha),
  CONSTRAINT fk_asignaciones_voluntario
    FOREIGN KEY (voluntario_id) REFERENCES voluntarios(id) ON DELETE RESTRICT,
  CONSTRAINT fk_asignaciones_proyecto
    FOREIGN KEY (proyecto_id) REFERENCES proyectos(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Relación: un voluntario tiene muchas asistencias. "horas" la calcula el servidor (salida - entrada).
CREATE TABLE asistencias (
  id INT AUTO_INCREMENT PRIMARY KEY,
  voluntario_id INT NOT NULL,
  fecha DATE NOT NULL,
  entrada TIME NOT NULL,
  salida TIME NOT NULL,
  estado ENUM('Presente', 'Ausente', 'Justificado') NOT NULL DEFAULT 'Presente',
  horas DECIMAL(5, 2) NOT NULL DEFAULT 0,
  eliminado TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_asistencias_fecha (fecha),
  CONSTRAINT fk_asistencias_voluntario
    FOREIGN KEY (voluntario_id) REFERENCES voluntarios(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE capacitaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  fecha DATE NOT NULL,
  responsable VARCHAR(100) NOT NULL,
  estado ENUM('Programada', 'En curso', 'Finalizada') NOT NULL DEFAULT 'Programada',
  eliminado TINYINT(1) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE donaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donante VARCHAR(150) NOT NULL,
  tipo ENUM('Alimentos no perecederos', 'Ropa y Abrigo', 'Materiales escolares', 'Monetario', 'Otro') NOT NULL,
  cantidad DECIMAL(12, 2) NOT NULL,
  unidad VARCHAR(50) NULL,
  fecha DATE NOT NULL,
  eliminado TINYINT(1) NOT NULL DEFAULT 0,
  INDEX idx_donaciones_fecha (fecha)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
--  PARTE 3: DATOS DE PRUEBA
-- =====================================================================

-- 3 usuarios (uno por rol). Contraseñas de prueba:
--   admin / Admin123!      coordinador / Coord123!      voluntario / Volunt123!
INSERT INTO usuarios(usuario, correo, contrasena_hash, perfil) VALUES
  ('admin', 'admin@lbv.org', 'scrypt$48a87e77b76d3b53318a4b6a090a5aca$0c85e98f2500ab1093360dd401c76cdf9592b2a2b8719f0204cb2a4a2bcdc438f20326451afb8173e26edfbb84fd8ead2d24f201e07581dd29ee2629d738395b', 'Administrador'),
  ('coordinador', 'coord@lbv.org', 'scrypt$5310916d463f66d441730a2a575a598d$204d467413058e1294f0eb32bec0e4697d5db884e6b7f78a2c3d540be0c405af254b8a085e2eefc97f55b95e25520acc53cf4d59524fa733883b84011aa03cab', 'Coordinador'),
  ('voluntario', 'voluntario@lbv.org', 'scrypt$5749f4a6c00edf81ae132ad13a7b3fe1$182908f27027616ab045986026b96fbb5da480e1558b030c894374324fb4f7578a0fbac3e7d84a0a544add347a23ad2bfc94a1e3cd5e36ff662207929964a725', 'Voluntario');

INSERT INTO voluntarios(nombre, documento, correo, telefono, disponibilidad, estado, fecha_registro) VALUES
  ('María López', '1234567', 'maria@ejemplo.com', '70000001', 'Fines de semana', 'Activo', '2026-09-12'),
  ('Carlos Rojas', '2345678', 'carlos@ejemplo.com', '70000002', 'Turno mañana', 'Activo', '2026-09-20'),
  ('Lucía Fernández', '3456789', 'lucia@ejemplo.com', '70000003', 'Tardes de lunes a viernes', 'Activo', '2026-12-03'),
  ('Jorge Mamani', '4567890', 'jorge@ejemplo.com', '70000004', 'Sábados', 'En evaluación', '2026-12-05'),
  ('Elena Quispe', '5678901', 'elena@ejemplo.com', '70000005', 'Turno noche', 'Inactivo', '2026-08-30');

INSERT INTO proyectos(nombre, responsable, fecha, estado) VALUES
  ('Campaña Solidaria de Invierno', 'María López', '2026-12-01', 'En ejecución'),
  ('Apoyo Comunitario Escolar', 'Carlos Rojas', '2026-10-18', 'En ejecución'),
  ('Entrega de Donaciones y Abrigo', 'Lucía Fernández', '2027-01-10', 'Planificado');

INSERT INTO asignaciones(voluntario_id, proyecto_id, tarea, fecha, horario, sede, estado) VALUES
  (1, 1, 'Clasificación de Donaciones', '2026-12-15', '09:00 - 12:00', 'Sede Central', 'Pendiente'),
  (2, 2, 'Apoyo Comunitario', '2026-12-18', '10:30 - 13:00', 'Centro Comunitario', 'Pendiente'),
  (3, 1, 'Reparto de abrigo', '2026-12-21', '08:30 - 12:30', 'Distrito 7', 'Pendiente'),
  (1, 2, 'Apoyo escolar', '2026-11-20', '14:00 - 17:00', 'Escuela Comunal', 'Cumplido'),
  (2, NULL, 'Inventario de bodega', '2026-11-25', '09:00 - 11:00', 'Sede Central', 'Cancelado');

INSERT INTO asistencias(voluntario_id, fecha, entrada, salida, estado, horas) VALUES
  (1, '2026-10-10', '09:00:00', '12:00:00', 'Presente', 3.00),
  (2, '2026-10-10', '10:00:00', '13:00:00', 'Presente', 3.00),
  (1, '2026-11-20', '14:00:00', '17:00:00', 'Presente', 3.00),
  (3, '2026-11-21', '14:00:00', '17:30:00', 'Presente', 3.50),
  (4, '2026-11-28', '08:00:00', '08:00:00', 'Justificado', 0.00);

INSERT INTO capacitaciones(nombre, fecha, responsable, estado) VALUES
  ('Formación de Nuevos Voluntarios', '2026-12-16', 'Coordinación General', 'Programada'),
  ('Primeros Auxilios y Logística Solidaria', '2026-12-19', 'Dra. Carmen Mendoza', 'Programada'),
  ('Taller de Inducción Institucional', '2026-11-05', 'Coordinación General', 'Finalizada');

INSERT INTO donaciones(donante, tipo, cantidad, unidad, fecha) VALUES
  ('Asociación Amigos por Bolivia', 'Alimentos no perecederos', 50, 'paquetes', '2026-10-08'),
  ('Distribuidora Central', 'Ropa y Abrigo', 120, 'prendas', '2026-10-10'),
  ('Colegio San Andrés', 'Materiales escolares', 200, 'unidades', '2026-11-12'),
  ('Aporte anónimo', 'Monetario', 500.00, 'Bs', '2026-12-01');
