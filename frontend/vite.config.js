import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host: true -> el servidor de desarrollo también se abre en la red local,
  // así puedes probar la aplicación desde el celular (http://IP-de-tu-PC:5173)
  server: { host: true },
})
