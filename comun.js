const $ = s => document.querySelector(s);
const demo = !CONFIG.API_URL;
const memoria = {firma:[], foto:[], confirma:[]};

async function api(accion, datos = {}) {
  if (demo) {
    if (accion === 'firmas') return {firmas: memoria.firma};
    if (accion === 'album') return {archivos: memoria.foto};
    if (accion === 'firmar') memoria.firma.push(datos);
    if (accion === 'confirmar') memoria.confirma.push(datos);
    return {ok: true};
  }
  const r = await fetch(CONFIG.API_URL, {method:'POST', body: JSON.stringify({accion, ...datos})});
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j;
}

// Libro que pasa páginas
function crearLibro(caja, pagina, num) {
  let hojas = [], i = 0, ocupado = false;
  const pintar = () => {
    const h = hojas[i];
    pagina.replaceChildren();
    const p = document.createElement('p'), b = document.createElement('b');
    p.textContent = h ? h.mensaje : 'Las páginas esperan la primera firma…';
    b.textContent = h ? h.nombre : '';
    pagina.append(p, b);
    num.textContent = hojas.length ? `${i+1} de ${hojas.length}` : '';
  };
  const pasar = d => {
    const n = i + d;
    if (ocupado || n < 0 || n >= hojas.length) return;
    ocupado = true; pagina.className = 'pagina sale';
    setTimeout(() => { i = n; pintar(); pagina.className = 'pagina entra';
      setTimeout(() => { pagina.className = 'pagina'; ocupado = false; }, 350); }, 350);
  };
  let x0 = null;
  caja.addEventListener('touchstart', e => x0 = e.touches[0].clientX, {passive:true});
  caja.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) pasar(d < 0 ? 1 : -1); });
  pintar();
  return { pasar, cargar(l, ultima) { hojas = l; i = ultima ? Math.max(0, l.length-1) : Math.min(i, Math.max(0, l.length-1)); pintar(); } };
}
