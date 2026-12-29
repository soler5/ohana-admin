// Código común del panel: acceso (Google, o rol coach/boss con contraseña), llamadas al backend, avisos, pestañas e imágenes.

var session = localStorage.getItem('ohanaSession');  // acceso por rol: dura 30 días en este dispositivo
var googleToken = sessionStorage.getItem('ohanaToken'); // acceso con Google: dura 1 hora
var isBoss = false;
var ROL_NOMBRE = { coach: 'Coach', boss: 'Boss' };
var today = isoDate(new Date());
var $ = function (id) { return document.getElementById(id); };

function toast(text, bad) {
  var t = $('toast');
  t.textContent = text;
  t.className = bad ? 'bad' : '';
  t.style.display = 'block';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(function () { t.style.display = 'none'; }, bad ? 5000 : 2500);
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function pad(n) { return (n < 10 ? '0' : '') + n; }
function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parseDate(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function addDays(s, n) { var d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); }
function longDate(s) {
  var t = parseDate(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

async function api(action, extra) {
  var body = Object.assign({ action: action }, googleToken ? { idToken: googleToken } : { session: session }, extra || {});
  var res = await fetch(OHANA_CONFIG.API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // evita preflight CORS
    body: JSON.stringify(body)
  });
  var d = await res.json();
  if (!d.ok) {
    if (d.auth && action !== 'login') signOut(d.error);
    throw new Error(d.error || 'Error');
  }
  return d;
}

// Ejecuta una acción con el botón bloqueado y recarga los datos al terminar.
async function run(btn, label, fn, okMsg) {
  var old = btn.textContent;
  btn.disabled = true;
  btn.textContent = label;
  try {
    await fn();
    if (okMsg) toast(okMsg);
    await loadTvs();
    return true;
  } catch (e) {
    toast(e.message, true);
    return false;
  } finally {
    btn.disabled = false;
    btn.textContent = old;
  }
}

/* ---------- Sesión ---------- */

function initGoogle() {
  if (!OHANA_CONFIG.CLIENT_ID) return;
  if (!window.google || !google.accounts) { setTimeout(initGoogle, 200); return; }
  google.accounts.id.initialize({ client_id: OHANA_CONFIG.CLIENT_ID, callback: onCredential });
  google.accounts.id.renderButton($('gbtn'), { theme: 'filled_black', size: 'large', text: 'signin_with', locale: 'es' });
}

function onCredential(resp) {
  googleToken = resp.credential;
  sessionStorage.setItem('ohanaToken', googleToken);
  session = null;
  localStorage.removeItem('ohanaSession');
  start();
}

$('loginRol').value = localStorage.getItem('ohanaRol') || 'coach';

$('loginForm').onsubmit = async function (e) {
  e.preventDefault();
  var btn = this.querySelector('button[type=submit]');
  btn.disabled = true;
  btn.textContent = 'Entrando…';
  try {
    var r = await api('login', { rol: $('loginRol').value, password: $('loginPass').value });
    session = r.session;
    localStorage.setItem('ohanaSession', session);
    googleToken = null;
    sessionStorage.removeItem('ohanaToken');
    localStorage.setItem('ohanaRol', r.rol);
    $('loginPass').value = '';
    await start();
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Entrar';
  }
};

function signOut(reason) {
  session = null;
  googleToken = null;
  isBoss = false;
  localStorage.removeItem('ohanaSession');
  sessionStorage.removeItem('ohanaToken');
  if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
  $('app').classList.add('hidden');
  $('login').classList.remove('hidden');
  $('logout').classList.add('hidden');
  $('who').textContent = '';
  tabsLoaded = {};
  if (window.Contab) Contab.reset();
  if (reason) toast(reason, true);
}

async function start() {
  try {
    var me = await api('whoami');
    isBoss = me.rol === 'boss';
    $('who').textContent = (me.email ? me.email + ' · ' : '') + (ROL_NOMBRE[me.rol] || me.rol);
    document.querySelector('.tabs [data-tab=admin]').classList.toggle('hidden', !isBoss);
    $('login').classList.add('hidden');
    $('app').classList.remove('hidden');
    $('logout').classList.remove('hidden');
    showTab(localStorage.getItem('ohanaTab') || 'contab');
    if (isBoss) loadAdmins();
  } catch (e) {
    toast(e.message, true);
  }
}

$('logout').onclick = function () { signOut(); };

/* ---------- Pestañas ---------- */

var tabsLoaded = {};
function showTab(name) {
  if (['tvs', 'contab', 'admin'].indexOf(name) < 0 || (name === 'admin' && !isBoss)) name = 'contab';
  localStorage.setItem('ohanaTab', name);
  document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
  $('tabTvs').classList.toggle('hidden', name !== 'tvs');
  $('tabContab').classList.toggle('hidden', name !== 'contab');
  $('tabAdmin').classList.toggle('hidden', name !== 'admin');
  if (name === 'admin' && window.Contab) Contab.onShowAdmin();
  if (!tabsLoaded[name]) {
    tabsLoaded[name] = true;
    (name === 'tvs' ? loadTvs : Contab.init)().catch(function (e) { tabsLoaded[name] = false; toast(e.message, true); });
  }
}
document.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { showTab(b.dataset.tab); }; });

// Reduce la foto del móvil a 1920 px de lado máximo, en JPEG.
function resizeImage(file) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      var scale = Math.min(1, 1920 / Math.max(img.width, img.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = function () { reject(new Error('No se pudo leer la imagen')); };
    img.src = url;
  });
}

// Conecta un selector de archivo con su vista previa y su botón de guardar.
function imagePicker(inputId, previewId, key, saveBtnId) {
  $(inputId).onchange = async function () {
    var f = this.files[0];
    pending[key] = null;
    if (saveBtnId) $(saveBtnId).disabled = true;
    if (!f) return;
    try {
      pending[key] = await resizeImage(f);
      $(previewId).src = pending[key];
      $(previewId).style.display = 'block';
      if (saveBtnId) $(saveBtnId).disabled = false;
    } catch (e) { toast(e.message, true); }
  };
}

/* ---------- Cuentas ---------- */

async function loadAdmins() {
  try {
    var d = await api('listAdmins');
    var html = '<div class="admin-row"><span>' + esc(d.owner) + '</span><span class="muted">propietario</span></div>';
    d.admins.forEach(function (a) {
      html += '<div class="admin-row"><span>' + esc(a) + '</span>' +
        (isBoss ? '<button class="small danger" data-rm="' + esc(a) + '">Quitar</button>' : '') + '</div>';
    });
    $('admins').innerHTML = html;
    $('addAdminForm').classList.toggle('hidden', !isBoss);
  } catch (e) { $('admins').textContent = e.message; }
}

$('admins').onclick = async function (e) {
  var b = e.target.closest('button[data-rm]');
  if (!b || !confirm('¿Quitar acceso a ' + b.dataset.rm + '?')) return;
  try { await api('removeAdmin', { email: b.dataset.rm }); loadAdmins(); }
  catch (err) { toast(err.message, true); }
};

$('addAdminForm').onsubmit = async function (e) {
  e.preventDefault();
  try {
    await api('addAdmin', { email: $('newAdmin').value });
    $('newAdmin').value = '';
    toast('Acceso añadido');
    loadAdmins();
  } catch (err) { toast(err.message, true); }
};

/* ---------- Contraseñas de acceso (solo boss) ---------- */

$('rolePassForm').onsubmit = async function (e) {
  e.preventDefault();
  var rol = $('rpRol').value, a = $('rpPass1').value, b = $('rpPass2').value;
  if (a.length < 6) { toast('Mínimo 6 caracteres', true); return; }
  if (a !== b) { toast('Las contraseñas no coinciden', true); return; }
  if (!confirm('¿Cambiar la contraseña de ' + ROL_NOMBRE[rol] + '? Quien esté dentro como ' + ROL_NOMBRE[rol] + ' tendrá que volver a entrar.')) return;
  try {
    var r = await api('setRolePassword', { rol: rol, nueva: a });
    if (r.session) { session = r.session; localStorage.setItem('ohanaSession', session); }
    $('rpPass1').value = $('rpPass2').value = '';
    toast('Contraseña de ' + ROL_NOMBRE[rol] + ' cambiada');
  } catch (err) { toast(err.message, true); }
};

/* ---------- Arranque (se llama desde index.html cuando ya están cargados todos los scripts) ---------- */

function startApp() {
  if (OHANA_CONFIG.ENTORNO) {
    var tag = document.createElement('span');
    tag.className = 'envtag';
    tag.textContent = OHANA_CONFIG.ENTORNO;
    document.querySelector('header h1').appendChild(tag);
    document.title += ' · ' + OHANA_CONFIG.ENTORNO;
  }
  if (!OHANA_CONFIG.API_URL) {
    $('login').innerHTML = '<h2>Falta configuración</h2><p class="muted">Rellena API_URL en config.js.</p>';
    return;
  }
  initGoogle();
  if (session || googleToken) start();
}
