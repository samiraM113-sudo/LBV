import { useEffect, useState } from "react";
import { api } from "./api";

// Hook para cargar datos de la API al abrir una pantalla.
// Se vuelve a cargar solo cuando cambia "ruta" 
export function useApi(ruta) {
  const [estado, setEstado] = useState({ ruta: null, datos: null, error: "" });

  useEffect(() => {
    let activo = true;
    api(ruta)
      .then((r) => activo && setEstado({ ruta, datos: r.datos, error: "" }))
      .catch((e) => activo && setEstado({ ruta, datos: null, error: e.message }));
    return () => { activo = false; };
  }, [ruta]);

  return { datos: estado.datos, error: estado.error, cargando: estado.ruta !== ruta };
}
