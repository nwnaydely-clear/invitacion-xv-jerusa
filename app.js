const FIESTA = new Date('2026-12-22T20:00:00-05:00');
const ver = (el, si=true) => el.classList.toggle('oculto', !si);
const video = $('#video');
const musica = CONFIG.MUSICA ? new Audio(CONFIG.MUSICA) : null;
if (musica) musica.loop = true;
let silencio = false;
function sonar() {
  if (!musica) return;
  ver($('#son'));
  $('#son').classList.toggle('mudo', silencio);
  if (!silencio) musica.play().catch(()=>{});
}
$('#son').onclick = () => {
  if (musica.paused) { silencio = false; sonar(); }
  else { silencio = true; musica.pause(); $('#son').classList.add('mudo'); }
};
document.addEventListener('visibilitychange', () => { if (musica && abierta) document.hidden ? musica.pause() : sonar(); });

// Carta → video → destello → invitación
let abierta = false;
let tocado = false;
$('#carta').onclick = () => {
  if (tocado) return; tocado = true;
  // activa el sonido del video dentro del toque (lo exige el celular)
  video.play().catch(()=>{}); video.pause();
  if (musica) { musica.play().catch(()=>{}); musica.pause(); }
  $('#carta').classList.add('roto');
  setTimeout(() => {
    ver($('#cine'));
    video.play().catch(() => { video.muted = true; video.play().catch(revelar); });
    ver($('#carta'), false);
  }, 2900);
};
function revelar() {
  if (abierta) return; abierta = true;
  $('#destello').style.opacity = 1;
  setTimeout(() => {
    video.pause(); ver($('#cine'), false); ver($('#carta'), false); ver($('#marco'));
    scrollTo(0,0); $('#destello').style.opacity = 0; petalos();
    sonar();
  }, 750);
}
video.addEventListener('timeupdate', () => { if (video.duration && video.duration - video.currentTime < .7) revelar(); });
video.onended = video.onerror = revelar;
$('#saltar').onclick = revelar;

function petalos() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  for (let i=0;i<14;i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${Math.random()*100}vw;animation-duration:${7+Math.random()*8}s;animation-delay:${-Math.random()*12}s`;
    $('#petalos').append(p);
  }
}

// Contador
function contar() {
  const s = Math.max(0, Math.floor((FIESTA - Date.now())/1000));
  $('#contador').innerHTML = s ? [['días',s/86400],['horas',s/3600%24],['min',s/60%60],['seg',s%60]]
    .map(([t,v]) => `<div><b>${Math.floor(v)}</b>${t}</div>`).join('') : '<p>¡Hoy es la gran noche!</p>';
}
contar(); setInterval(contar, 1000);

// Agendar
$('#agendar').onclick = () => {
  const titulo = 'XV años de Jerusa', lugar = 'Casona Valdelirios, Jr. 28 de Julio 720';
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) {
    const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//XV Jerusa//ES','BEGIN:VEVENT','UID:xv-jerusa-2026','DTSTAMP:20261212T000000Z',
      'DTSTART:20261222T230000Z','DTEND:20261223T060000Z','SUMMARY:'+titulo,'LOCATION:'+lugar.replace(/,/g,'\\,'),'END:VEVENT','END:VCALENDAR'].join('\r\n');
    location.href = URL.createObjectURL(new Blob([ics], {type:'text/calendar'}));
  } else {
    open('https://calendar.google.com/calendar/render?' + new URLSearchParams({action:'TEMPLATE', text:titulo, location:lugar,
      dates:'20261222T230000Z/20261223T060000Z', details:'Recepción desde las 6:00 p. m.'}), '_blank');
  }
};

// Formularios
function formulario(f, accion, ok, despues) {
  f.onsubmit = async e => {
    e.preventDefault();
    const b = f.querySelector('button'), av = f.querySelector('.aviso');
    const datos = Object.fromEntries(new FormData(f));
    b.disabled = true; av.textContent = 'Enviando…';
    try { await api(accion, datos); f.reset(); av.textContent = ok; despues && despues(); }
    catch { av.textContent = 'No se pudo enviar. Revisa tu internet e intenta otra vez.'; }
    b.disabled = false;
  };
}
const libro = crearLibro($('#libro'), $('#pagina'), $('#num'));
const cargarFirmas = ultima => api('firmas').then(r => libro.cargar(r.firmas, ultima)).catch(()=>{});
$('#antes').onclick = () => libro.pasar(-1);
$('#despues').onclick = () => libro.pasar(1);
formulario($('#fConfirma'), 'confirmar', '¡Gracias! Abriendo el álbum…', () => setTimeout(() => enAlbum(true), 1500));
formulario($('#fFirma'), 'firmar', 'Tu firma ya está en el libro.', () => cargarFirmas(true));
cargarFirmas();

// Álbum
const enAlbum = si => {
  document.querySelectorAll('#marco>section,#marco>.cenefa').forEach(s => ver(s, si ? s.id==='album' : s.id!=='album'));
  scrollTo(0,0); if (si) { pag = 0; cargarAlbum(); }
};
$('#cerrar').onclick = () => enAlbum(true);
$('#volver').onclick = () => { history.replaceState(null,'',location.pathname); enAlbum(false); };
$('#actualizar').onclick = () => cargarAlbum(false);

// Recuadros como la plantilla: [izquierda, arriba, ancho, alto] sobre 861 x 2562
const RECUADROS = [[0,0,861,620],[0,634,424,640],[437,634,424,640],[0,1288,861,620],[0,1922,424,640],[437,1922,424,640]];
// dónde va la foto (y el moño) dentro de cada tarjeta, en %
const CELDAS = [{"caja":[10.22,7.9,80.02,83.55],"mono":[0.95,1.32,16.1]},{"caja":[11.32,17.66,79.01,71.25],"mono":null},{"caja":[11.32,17.66,79.01,71.25],"mono":null},{"caja":[10.22,7.9,80.02,83.55],"mono":[0.95,1.32,16.1]},{"caja":[11.32,17.66,79.01,71.25],"mono":null},{"caja":[11.32,17.66,79.01,71.25],"mono":null}];
function recuadro(a, k) {
  const b = document.createElement('button'), [x,y,w,h] = RECUADROS[k], {caja, mono} = CELDAS[k];
  b.style.cssText = `left:${x/8.61}%;top:${y/25.62}%;width:${w/8.61}%;height:${h/25.62}%;background-image:url(img/celda${k}.webp)`;
  const f = document.createElement('span'); f.className = 'foto';
  f.style.cssText = `left:${caja[0]}%;top:${caja[1]}%;width:${caja[2]}%;height:${caja[3]}%`;
  b.append(f);
  if (mono) b.insertAdjacentHTML('beforeend', `<img class="lazito mece" src="img/monio_solo.webp" alt="" style="left:${mono[0]}%;top:${mono[1]}%;width:${mono[2]}%">`);
  if (!a) { f.textContent = '+'; b.ariaLabel = 'Subir foto o video'; b.onclick = () => $('#archivos').click(); return b; }
  const esVideo = a.tipo.startsWith('video'), m = document.createElement(demo && esVideo ? 'video' : 'img');
  m.src = demo ? a.url : `https://drive.google.com/thumbnail?id=${a.id}&sz=w800`;
  m.loading = 'lazy'; f.append(m);
  if (esVideo) f.insertAdjacentHTML('beforeend','<span>▶</span>');
  b.onclick = () => abrir(a, esVideo);
  return b;
}
// Cada página es una plantilla de 6; se crean tantas como hagan falta
let fotos = [], pag = 0, girando = false;
const totalPaginas = () => Math.floor(fotos.length / 6) + 1;
function hoja() {
  const d = document.createElement('div'); d.className = 'mosaico';
  d.append(...RECUADROS.map((_, k) => recuadro(fotos[pag*6+k], k)));
  return d;
}
function pintarAlbum() {
  pag = Math.min(pag, totalPaginas() - 1);
  $('#galeria').replaceChildren(hoja());
  $('#pNum').textContent = `Página ${pag+1} de ${totalPaginas()}`;
  $('#pAntes').disabled = pag === 0;
  $('#pDespues').disabled = pag === totalPaginas() - 1;
}
function pasarHoja(d) {
  const n = pag + d;
  if (girando || n < 0 || n >= totalPaginas()) return;
  girando = true; $('#galeria').firstChild.classList.add('sale');
  setTimeout(() => {
    pag = n; pintarAlbum(); $('#galeria').firstChild.classList.add('entra');
    setTimeout(() => { $('#galeria').firstChild.classList.remove('entra'); girando = false; }, 350);
  }, 350);
}
$('#pAntes').onclick = () => pasarHoja(-1);
$('#pDespues').onclick = () => pasarHoja(1);
$('#subirMas').onclick = () => $('#archivos').click();
let toqueX = null, toqueY = null;
$('#galeria').addEventListener('touchstart', e => { toqueX = e.touches[0].clientX; toqueY = e.touches[0].clientY; }, {passive:true});
$('#galeria').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - toqueX, dy = e.changedTouches[0].clientY - toqueY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) pasarHoja(dx < 0 ? 1 : -1);
});
async function cargarAlbum(irAlFinal) {
  try {
    // de la más antigua a la más nueva, como se llena un álbum
    fotos = (await api('album')).archivos.slice().reverse();
    if (irAlFinal) pag = Math.floor(Math.max(0, fotos.length - 1) / 6);
    pintarAlbum();
  } catch { pintarAlbum(); $('#estado').textContent = 'No se pudo cargar el álbum.'; }
}
function abrir(a, esVideo) {
  const e = document.createElement(!esVideo ? 'img' : demo ? 'video' : 'iframe');
  e.src = demo ? a.url : esVideo ? `https://drive.google.com/file/d/${a.id}/preview` : `https://drive.google.com/thumbnail?id=${a.id}&sz=w1600`;
  e.controls = true; e.allow = 'autoplay; fullscreen';
  $('#vcont').replaceChildren(e); ver($('#visor'));
  viendo = a; ver($('#vborrar'), puedeBorrar(a));
  bajar.href = demo ? a.url : `https://drive.google.com/uc?export=download&id=${a.id}`;
  bajar.download = esVideo ? 'video-xv-jerusa' : 'foto-xv-jerusa';
  if (musica && esVideo) musica.pause();
}
$('#vcerrar').onclick = () => { $('#vcont').replaceChildren(); ver($('#visor'), false); sonar(); };

// Cada celular recuerda lo que subió, para poder eliminarlo
const leer = () => { try { return JSON.parse(localStorage.getItem('mias')) || {}; } catch { return {}; } };
const mias = leer();
const guardarMias = () => { try { localStorage.setItem('mias', JSON.stringify(mias)); } catch {} };
const claveDuena = () => { try { return sessionStorage.getItem('clave') || ''; } catch { return ''; } };
const puedeBorrar = a => demo || !!mias[a.id] || !!claveDuena();
let viendo = null;
const bajar = document.createElement('a');
bajar.className = 'btn'; bajar.textContent = 'Descargar'; bajar.target = '_blank'; bajar.rel = 'noopener';
$('#vborrar').before(bajar);
$('#vborrar').onclick = async () => {
  const a = viendo, b = $('#vborrar');
  if (!a || !confirm('¿Eliminar este archivo del álbum?')) return;
  b.disabled = true;
  try {
    if (demo) memoria.foto.splice(memoria.foto.findIndex(x => x.url === a.url), 1);
    else await api('borrar', {id: a.id, token: mias[a.id] || '', clave: claveDuena()});
    delete mias[a.id]; guardarMias(); $('#vcerrar').click(); cargarAlbum(false);
  } catch { alert('No se pudo eliminar. Intenta otra vez.'); }
  b.disabled = false;
};

// Subida por partes (permite videos grandes)
const TROZO = 4 * 1024 * 1024, MAXIMO = 200 * 1024 * 1024;
const base64 = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = mal; r.readAsDataURL(blob); });
async function subir(f, avance) {
  if (demo) { memoria.foto.unshift({url: URL.createObjectURL(f), tipo: f.type}); return; }
  const {subida} = await api('iniciar', {nombre: f.name, tipo: f.type, tam: f.size});
  for (let ini = 0; ini < f.size; ini += TROZO) {
    const datos = await base64(f.slice(ini, ini + TROZO));
    for (let intento = 1; ; intento++) {
      try {
        const r = await api('trozo', {subida, inicio: ini, datos});
        if (r.id) { mias[r.id] = r.token; guardarMias(); }
        break;
      }
      catch (e) { if (intento === 3) throw e; await new Promise(r => setTimeout(r, 2000)); }
    }
    avance(Math.min(100, Math.round((ini + TROZO) / f.size * 100)));
  }
}
$('#archivos').onchange = async e => {
  const lista = [...e.target.files], st = $('#estado'); let fallos = 0;
  e.target.value = ''; e.target.disabled = true;
  for (const [n, f] of lista.entries()) {
    if (f.size > MAXIMO || !/^(image|video)\//.test(f.type)) { fallos++; continue; }
    st.textContent = `Subiendo ${n+1} de ${lista.length}… no cierres la página`;
    try { await subir(f, p => st.textContent = `Subiendo ${n+1} de ${lista.length}: ${p}%`); } catch { fallos++; }
  }
  st.textContent = fallos ? `${fallos} archivo(s) no se pudieron subir (máximo 200 MB).` : '¡Listo! Gracias por compartir.';
  e.target.disabled = false; cargarAlbum(true);
};

if (CONFIG.GOOGLE_FOTOS) { $('#gfotos').href = CONFIG.GOOGLE_FOTOS; ver($('#gfotos')); }

// Entrada directa al álbum (para el QR)
if (location.hash === '#album') { abierta = true; ver($('#carta'), false); ver($('#marco')); enAlbum(true); ver($('#son'), !!musica);
  // el celular solo deja sonar después de un toque
  addEventListener('click', () => sonar(), {once:true}); }
