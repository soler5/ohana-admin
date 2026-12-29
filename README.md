# Ohana · Admin

Panel de administración del gimnasio (móvil): gestión de las TVs, tarifas de atletas y administración.
Se publica con GitHub Pages desde la rama `main`, carpeta raíz.

- El backend (Google Apps Script) está en el repositorio `ohana-tv`, carpeta `apps-script/`.
- Dirección: `https://admin.ohanabearbox.es` (archivo `CNAME`; en IONOS, CNAME `admin` → `soler5.github.io`).
- `config.js` indica a qué backend se conecta: el de producción. Para probar contra el proyecto
  de prueba, cambia `API_URL` por la URL `/exec` de «Ohana PRUEBA» y pon `ENTORNO: 'PRUEBA'`.
- Las TVs siguen en `https://tv.ohanabearbox.es` (repositorio `ohana-tv`).

```
index.html        estructura del panel (pestañas TVs, Tarifas de atletas y Administración)
app.css           estilos
common.js         sesión de Google, llamadas al backend, pestañas
tvs.js            pestaña TVs
contabilidad.js   pestañas Tarifas de atletas y Administración
config.js         URL del backend y Client ID
```
