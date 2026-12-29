# Ohana · Admin

Panel de administración del gimnasio (móvil): gestión de las TVs y contabilidad.
Se publica con GitHub Pages desde la rama `main`, carpeta raíz.

- El backend (Google Apps Script) está en el repositorio `ohana-tv`, carpeta `apps-script/`.
- `config.js` indica a qué backend se conecta. Ahora apunta al proyecto de **PRUEBA**
  (la etiqueta «PRUEBA» aparece junto al logo). En el cambio definitivo se pondrá la URL
  de producción y se quitará `ENTORNO`.
- Las TVs siguen en `https://tv.ohanabearbox.es` (repositorio `ohana-tv`).

```
index.html        estructura del panel (pestañas TVs y Contabilidad)
app.css           estilos
common.js         sesión de Google, llamadas al backend, pestañas
tvs.js            pestaña TVs
contabilidad.js   pestaña Contabilidad
config.js         URL del backend y Client ID
```
