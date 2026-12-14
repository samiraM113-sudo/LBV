
//iconos 
const modulos = [
  {
    nombre: "Panel principal",
    icono: "🏠",
    roles: ["Administrador", "Coordinador", "Voluntario"],
  },
  {
    nombre: "Usuarios y acceso",
    icono: "👥",
    roles: ["Administrador"], // Solo el admin puede gestionar usuarios
  },
  {
    nombre: "Voluntarios y colaboradores",
    icono: "🤝",
    roles: ["Administrador", "Coordinador"],
  },
  {
    nombre: "Proyectos y programas",
    icono: "📋",
    roles: ["Administrador", "Coordinador"],
  },
  {
    nombre: "Asignaciones y turnos",
    icono: "⏰",
    roles: ["Administrador", "Coordinador"],
  },
  {
    nombre: "Asistencias y horas",
    icono: "✅",
    roles: ["Administrador", "Coordinador", "Voluntario"],
  },
  {
    nombre: "Capacitaciones y donaciones",
    icono: "🎁",
    roles: ["Administrador", "Coordinador", "Voluntario"],
  },
  {
    nombre: "Reportes e impacto",
    icono: "📊",
    roles: ["Administrador", "Coordinador"],
  },
];

function Sidebar({ moduloActivo, cambiarModulo, usuarioActual, menuAbierto, cerrarMenu }) {
  // Filtramos los módulos según los permisos del perfil actual
  const modulosPermitidos = modulos.filter((modulo) =>
    modulo.roles.includes(usuarioActual?.perfil || "Administrador")
  );

  return (
    <>
      {/* Fondo oscuro traslúcido para móvil cuando el menú está abierto */}
      {menuAbierto && (
        <div
          onClick={cerrarMenu}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-blue-900 text-white shadow-xl transition-transform duration-300 md:static md:translate-x-0 ${
          menuAbierto ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Cabecera del Sidebar con el logo oficial LBV */}
        <div className="flex items-center justify-between border-b border-blue-800/80 px-6 py-5">
          <div className="flex items-center gap-3">
            <img
              src="/logo_lbv.png"
              alt="Logo LBV"
              className="h-12 w-auto object-contain drop-shadow"
            />
            <div>
              <h1 className="text-xl font-black text-amber-400 tracking-wider">
                LBV
              </h1>
              <p className="text-xs text-blue-200 font-medium">
                Gestión de Voluntariado
              </p>
            </div>
          </div>

          {/* Botón para cerrar en móvil */}
          <button
            onClick={cerrarMenu}
            className="rounded-lg p-1 text-blue-200 hover:bg-blue-800 hover:text-white md:hidden"
            title="Cerrar menú"
          >
            ✕
          </button>
        </div>

        {/* Lista de navegación con control de permisos */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5">
          <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-widest text-amber-300/80">
            Módulos del Sistema
          </p>

          {modulosPermitidos.map((modulo) => {
            const activo = moduloActivo === modulo.nombre;
            return (
              <button
                key={modulo.nombre}
                onClick={() => {
                  cambiarModulo(modulo.nombre);
                  cerrarMenu();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition-all duration-150 ${
                  activo
                    ? "bg-amber-400 text-blue-950 shadow-md font-bold"
                    : "text-blue-100 hover:bg-blue-800 hover:text-white"
                }`}
              >
                <span className="text-lg">{modulo.icono}</span>
                <span>{modulo.nombre}</span>
              </button>
            );
          })}
        </nav>

        {/* Tarjeta de usuario activo en la parte inferior */}
        <div className="border-t border-blue-800/80 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-blue-950/60 p-3 border border-blue-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 font-black text-blue-950 text-sm">
              {usuarioActual?.usuario?.slice(0, 2).toUpperCase() || "US"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">
                {usuarioActual?.usuario || "Usuario"}
              </p>
              <span className="inline-block rounded-md bg-blue-800 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                {usuarioActual?.perfil || "Administrador"}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
