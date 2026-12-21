# Publicación web

Aplicación estática, sin variables, credenciales ni API para jugar en local. Los modos online no están habilitados.

Cloudflare Pages o un equivalente compatible con Vite:
- Rama fuente: `main`.
- Directorio raíz: `age-of-artillery-astral-wars`.
- Comando: `npm ci && npm run build`.
- Directorio de salida: `dist`.
- Node: versión 24.

Validación previa: `npm test`, `npm run build`, después servir `dist` por HTTP y probar el lobby, un duelo, Academia y Laboratorio. No publicar `node_modules`, secretos ni el directorio del prototipo de servidor. Verificar el enlace en navegador en lugar de inferir disponibilidad de una compilación verde.
