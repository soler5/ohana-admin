# Ohana · Admin

Panel de administración del gimnasio (móvil): gestión de las TVs, tarifas de atletas y administración.
Se publica con GitHub Pages desde la rama `main`, carpeta raíz.

- El backend (Google Apps Script) está en el repositorio `ohana-tv`, carpeta `apps-script/`.
- `config.js` indica a qué backend se conecta. Ahora apunta al proyecto de **PRUEBA**
  (la etiqueta «PRUEBA» aparece junto al logo). En el cambio definitivo se pondrá la URL
  de producción y se quitará `ENTORNO`.
- Las TVs siguen en `https://tv.ohanabearbox.es` (repositorio `ohana-tv`).

```
index.html        estructura del panel (pestañas TVs, Tarifas de atletas y Administración)
app.css           estilos
common.js         sesión de Google, llamadas al backend, pestañas
tvs.js            pestaña TVs
contabilidad.js   pestañas Tarifas de atletas y Administración
config.js         URL del backend y Client ID
```
