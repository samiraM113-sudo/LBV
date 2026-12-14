// =====================================================================
// ESPECIFICACIÓN OpenAPI 3 DE LA API (documentar con Swagger/Scalar)
// =====================================================================

const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const resp = (descripcion, esquema) => ({ description: descripcion, content: { "application/json": { schema: esquema } } });
const e = (d) => ({ description: d, content: { "application/json": { schema: ref("Error") } } });
const idParam = { name: "id", in: "path", required: true, schema: { type: "integer", minimum: 1 } };
const fechaParam = (n) => ({ name: n, in: "path", required: true, schema: { type: "string", format: "date" }, example: n === "inicio" ? "2026-12-01" : "2026-12-31" });
const obj = (propiedades, requeridos = []) => ({ type: "object", properties: propiedades, required: requeridos });
const s = (ejemplo, extra = {}) => ({ type: "string", example: ejemplo, ...extra });
const n = (ejemplo) => ({ type: "number", example: ejemplo });
const i = (ejemplo) => ({ type: "integer", example: ejemplo });

// ---------- Esquemas de entrada de cada módulo ----------
const esquemas = {
  Error: obj({ ok: { type: "boolean", example: false }, mensaje: s("Error de validación: revisa los datos enviados"), errores: { type: "array", items: obj({ campo: s("correo"), mensaje: s("El formato del correo no es válido") }) } }),
  Respuesta: obj({ ok: { type: "boolean", example: true }, mensaje: s("Operación exitosa"), datos: {} }),
  Login: obj({ usuario: s("admin"), contrasena: s("Admin123!"), captchaId: s("(devuelto por GET /auth/captcha)"), captchaRespuesta: s("7") }, ["usuario", "contrasena", "captchaId", "captchaRespuesta"]),
  SolicitarCodigo: obj({ correo: s("voluntario@lbv.org") }, ["correo"]),
  ConfirmarCodigo: obj({ correo: s("voluntario@lbv.org"), codigo: s("4821"), nuevaContrasena: s("NuevaClave9") }, ["correo", "codigo", "nuevaContrasena"]),
  Usuario: obj({ usuario: s("maria.lopez"), correo: s("maria@lbv.org"), contrasena: s("Segura123", { description: "Mínimo 8 caracteres con mayúscula, minúscula y número. Se guarda hasheada." }), perfil: { type: "string", enum: ["Administrador", "Coordinador", "Voluntario"] } }, ["usuario", "correo", "contrasena", "perfil"]),
  Voluntario: obj({ nombre: s("María López"), documento: s("1234567"), correo: s("maria@ejemplo.com"), telefono: s("70000001"), disponibilidad: s("Fines de semana"), estado: { type: "string", enum: ["Activo", "Inactivo", "En evaluación"] } }, ["nombre", "documento", "correo", "telefono", "disponibilidad", "estado"]),
  Proyecto: obj({ nombre: s("Campaña Solidaria de Invierno"), responsable: s("María López"), fecha: s("2026-12-01", { format: "date" }), estado: { type: "string", enum: ["Planificado", "En ejecución", "Finalizado"] } }, ["nombre", "responsable", "fecha", "estado"]),
  Asignacion: obj({ voluntario_id: i(1), proyecto_id: { type: "integer", nullable: true, example: 1 }, tarea: s("Clasificación de Donaciones"), fecha: s("2026-12-15", { format: "date" }), horario: s("09:00 - 12:00"), sede: s("Sede Central"), estado: { type: "string", enum: ["Pendiente", "Cumplido", "Cancelado"] } }, ["voluntario_id", "tarea", "fecha", "horario", "sede"]),
  Asistencia: obj({ voluntario_id: i(1), fecha: s("2026-12-10", { format: "date" }), entrada: s("09:00"), salida: s("12:00"), estado: { type: "string", enum: ["Presente", "Ausente", "Justificado"] } }, ["voluntario_id", "fecha", "entrada", "salida", "estado"]),
  Capacitacion: obj({ nombre: s("Formación de Nuevos Voluntarios"), fecha: s("2026-12-16", { format: "date" }), responsable: s("Coordinación General"), estado: { type: "string", enum: ["Programada", "En curso", "Finalizada"] } }, ["nombre", "fecha", "responsable", "estado"]),
  Donacion: obj({ donante: s("Asociación Amigos por Bolivia"), tipo: { type: "string", enum: ["Alimentos no perecederos", "Ropa y Abrigo", "Materiales escolares", "Monetario", "Otro"] }, cantidad: n(50), unidad: s("paquetes"), fecha: s("2026-10-08", { format: "date" }) }, ["donante", "tipo", "cantidad", "fecha"]),
};

const paths = {};
const agregar = (ruta, metodo, tag, resumen, { params = [], body, roles, publico = false, respuesta = ref("Respuesta"), codigo = "200", errores = [] } = {}) => {
  const rutaOpenApi = ruta.replace(/:(\w+)/g, "{$1}");
  const todos = [...params, ...(rutaOpenApi.includes("{id}") && !params.some((p) => p.name === "id") ? [idParam] : [])];
  const op = {
    tags: [tag], summary: resumen,
    description: roles ? `**Roles permitidos:** ${roles}` : undefined,
    parameters: todos.length ? todos : undefined,
    security: publico ? [] : [{ bearerAuth: [] }],
    requestBody: body ? { required: true, content: { "application/json": { schema: ref(body) } } } : undefined,
    responses: {
      [codigo]: resp("Operación exitosa", respuesta),
      ...(body || errores.includes("400") ? { 400: e("Error de validación") } : {}),
      ...(publico ? {} : { 401: e("Sin sesión o token inválido") }),
      ...(roles && roles !== "todos" ? { 403: e("El rol no tiene permiso") } : {}),
      ...(rutaOpenApi.includes("{id}") ? { 404: e("El registro no existe") } : {}),
      ...(errores.includes("409") ? { 409: e("Conflicto: la operación no está permitida") } : {}),
      ...(errores.includes("429") ? { 429: e("Acceso bloqueado temporalmente") } : {}),
    },
  };
  Object.keys(op).forEach((k) => op[k] === undefined && delete op[k]);
  (paths[rutaOpenApi] ||= {})[metodo] = op;
};

// ---------- CRUD genérico ----------
const crud = (base, tag, esquema, singular, { lectura, escritura, crear = escritura, borrar = true }) => {
  agregar(base, "get", tag, `Listar ${singular}s (añade ?eliminados=true para ver la papelera)`, { roles: lectura, params: [{ name: "eliminados", in: "query", schema: { type: "boolean" }, description: "true = solo registros con eliminación lógica" }] });
  agregar(base, "post", tag, `Registrar ${singular}`, { roles: crear, body: esquema, codigo: "201" });
  agregar(`${base}/:id`, "get", tag, `Obtener ${singular} por id`, { roles: lectura });
  agregar(`${base}/:id`, "patch", tag, `Actualizar ${singular} (parcial: solo los campos enviados)`, { roles: escritura, body: esquema, errores: ["409"] });
  if (borrar) agregar(`${base}/:id`, "delete", tag, `Eliminar ${singular} (eliminación lógica)`, { roles: escritura, errores: ["409"] });
  agregar(`${base}/:id/restaurar`, "patch", tag, `Restaurar ${singular} eliminado`, { roles: escritura, errores: ["409"] });
};

const AC = "Administrador, Coordinador";
const A = "Administrador";

// ---------- Auth ----------
agregar("/auth/captcha", "get", "Autenticación", "Obtener un CAPTCHA (suma generada por el servidor)", { publico: true });
agregar("/auth/login", "post", "Autenticación", "Iniciar sesión (CAPTCHA, 3 intentos, bloqueo de 30 s)", { publico: true, body: "Login", errores: ["429"] });
agregar("/auth/logout", "post", "Autenticación", "Cerrar sesión (revoca el token y registra la salida)", {});
agregar("/auth/perfil", "get", "Autenticación", "Datos del usuario de la sesión", {});
agregar("/auth/recuperar/solicitar", "post", "Autenticación", "Recuperar contraseña, paso 1: pedir código por correo", { publico: true, body: "SolicitarCodigo" });
agregar("/auth/recuperar/confirmar", "post", "Autenticación", "Recuperar contraseña, paso 2: confirmar código y nueva contraseña", { publico: true, body: "ConfirmarCodigo", errores: ["429"] });

// ---------- Módulos ----------
crud("/usuarios", "Usuarios", "Usuario", "usuario", { lectura: A, escritura: A });
agregar("/accesos", "get", "Usuarios", "Registro de auditoría de accesos (usuario, IP, evento, navegador, fecha)", { roles: A, params: ["usuario", "evento", "desde", "hasta", "limite"].map((x) => ({ name: x, in: "query", schema: { type: x === "limite" ? "integer" : "string" } })) });

crud("/voluntarios", "Voluntarios", "Voluntario", "voluntario", { lectura: AC, escritura: AC });
agregar("/voluntarios/buscar", "get", "Voluntarios", "Buscar voluntarios cuyo nombre contenga un texto", { roles: AC, params: [{ name: "nombre", in: "query", required: true, schema: { type: "string" }, example: "lopez" }], errores: ["400"] });
agregar("/voluntarios/reportes/resumen", "get", "Voluntarios", "Total de voluntarios, por estado y nuevos del mes", { roles: AC });
agregar("/voluntarios/:id/asignaciones", "get", "Voluntarios", "Asignaciones de un voluntario (relación 1 a N)", { roles: AC });
agregar("/voluntarios/:id/asistencias", "get", "Voluntarios", "Asistencias y horas totales de un voluntario", { roles: AC });

crud("/proyectos", "Proyectos", "Proyecto", "proyecto", { lectura: AC, escritura: AC });
agregar("/proyectos/reportes/por-estado", "get", "Proyectos", "Cantidad de proyectos por estado", { roles: AC });
agregar("/proyectos/:id/asignaciones", "get", "Proyectos", "Asignaciones de un proyecto", { roles: AC });

crud("/asignaciones", "Asignaciones", "Asignacion", "asignación", { lectura: AC, escritura: AC });
agregar("/asignaciones/fechas/:inicio/:fin", "get", "Asignaciones", "Asignaciones entre dos fechas", { roles: AC, params: [fechaParam("inicio"), fechaParam("fin")], errores: ["400"] });
agregar("/asignaciones/reportes/por-estado", "get", "Asignaciones", "Cantidad de asignaciones por estado", { roles: AC });
agregar("/asignaciones/reportes/proximas", "get", "Asignaciones", "Próximos turnos pendientes", { roles: AC });

crud("/asistencias", "Asistencias", "Asistencia", "asistencia", { lectura: "todos", escritura: AC, crear: "todos" });
agregar("/asistencias/reportes/horas-totales", "get", "Asistencias", "Horas acumuladas de voluntariado", { roles: "todos" });
agregar("/asistencias/reportes/horas-por-voluntario", "get", "Asistencias", "Horas acumuladas por voluntario", { roles: AC });
agregar("/asistencias/fechas/:inicio/:fin", "get", "Asistencias", "Asistencias entre dos fechas", { roles: "todos", params: [fechaParam("inicio"), fechaParam("fin")], errores: ["400"] });

crud("/capacitaciones", "Capacitaciones", "Capacitacion", "capacitación", { lectura: "todos", escritura: AC });
agregar("/capacitaciones/reportes/por-estado", "get", "Capacitaciones", "Cantidad de capacitaciones por estado", { roles: "todos" });

crud("/donaciones", "Donaciones", "Donacion", "donación", { lectura: "todos", escritura: AC, crear: "todos" });
agregar("/donaciones/reportes/por-tipo", "get", "Donaciones", "Aportes y total por tipo de donación", { roles: "todos" });
agregar("/donaciones/fechas/:inicio/:fin", "get", "Donaciones", "Donaciones entre dos fechas", { roles: "todos", params: [fechaParam("inicio"), fechaParam("fin")], errores: ["400"] });

agregar("/panel/resumen", "get", "Panel y reportes", "Indicadores del panel principal y horas de los últimos 6 meses", { roles: "todos" });
agregar("/reportes/impacto", "get", "Panel y reportes", "Datos del reporte de impacto institucional (base del PDF y los gráficos)", { roles: AC });
agregar("/catalogos/voluntarios", "get", "Catálogos", "Voluntarios activos (id y nombre) para listas desplegables", { roles: "todos" });
agregar("/catalogos/proyectos", "get", "Catálogos", "Proyectos (id y nombre) para listas desplegables", { roles: "todos" });

export const especificacion = {
  openapi: "3.0.3",
  info: {
    title: "API LBV — Gestión de Voluntariado",
    version: "1.0.0",
    description: [
      "API REST de la Legión de la Buena Voluntad (Node.js + Express + Sequelize + MySQL).",
      "",
      "**Cómo probar:** 1) `GET /auth/captcha` y resuelve la suma; 2) `POST /auth/login`; 3) pulsa **Authorize** y pega el `token` recibido.",
      "",
      "Todas las respuestas son JSON: éxito `{ ok: true, mensaje, datos }`, error `{ ok: false, mensaje, errores? }`.",
      "La eliminación es **lógica** (campo `eliminado`): los registros se pueden restaurar.",
    ].join("\n"),
  },
  servers: [{ url: "/", description: "Servidor actual" }],
  tags: ["Autenticación", "Usuarios", "Voluntarios", "Proyectos", "Asignaciones", "Asistencias", "Capacitaciones", "Donaciones", "Panel y reportes", "Catálogos"].map((name) => ({ name })),
  paths,
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", description: "Token recibido en POST /auth/login" } },
    schemas: esquemas,
  },
};
