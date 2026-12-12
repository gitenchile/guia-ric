{
const K = 'ricguia.v1';
const DEF = {V1:220,V3:380,rho:0.018,carga:90,wLuz:100,wEnch:250,dvA:3,dvT:5,ulS:50,ulM:24};
const D = JSON.parse(document.getElementById('data').textContent);
const CH = D.chapters;
let S = {};
try { S = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { S = {}; }
const hd = window.claude?.hot?.data;
if (hd && typeof hd.xp === 'number') S = hd;
S.xp = S.xp || 0; S.read = S.read || {}; S.quiz = S.quiz || {}; S.paid = S.paid || {};
S.inp = S.inp || {}; S.sim = S.sim || {}; S.prac = S.prac || {n:0, ok:0}; S.name = S.name || '';
S.set = Object.assign({}, DEF, S.set || {});
function save() { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} }
window.claude?.hot?.snapshot?.(() => S);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pn = s => {
  if (typeof s === 'number') return s;
  s = String(s ?? '').trim().replace(/\s/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  return Number(s);
};
const f = (x, d = 2) => (isFinite(x) ? Number(x).toLocaleString('es-CL', {maximumFractionDigits: d}) : '—');
const fs = x => f(x, 4);
const cap = (x) => Math.floor(x + 1e-9);
const R3 = Math.sqrt(3);

/* ---------------- XP, levels, toast ---------------- */
const LV = [[0,'Aprendiz'],[120,'Ayudante'],[300,'Técnico'],[520,'Maestro'],[760,'Experto RIC']];
function lvl(x) { let i = 0; LV.forEach((l, k) => { if (x >= l[0]) i = k; }); return i; }
let tT;
function toast(h) { const t = $('#toast'); t.innerHTML = h; t.classList.add('show'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('show'), 2200); }
function addXP(n, key, msg) {
  if (key) { if (S.paid[key]) return false; S.paid[key] = 1; }
  const before = lvl(S.xp); S.xp += n; save(); paintRank();
  const after = lvl(S.xp);
  toast(after > before ? `Subiste a <b>${LV[after][1]}</b> · +${n} XP` : `<b>+${n} XP</b> ${msg || ''}`);
  return true;
}
function paintRank() {
  const i = lvl(S.xp), lo = LV[i][0], hi = LV[i + 1] ? LV[i + 1][0] : lo;
  $('#lvl').textContent = LV[i][1];
  $('#xpn').textContent = f(S.xp, 0) + ' XP';
  $('#xpb').style.width = (LV[i + 1] ? Math.min(100, (S.xp - lo) / (hi - lo) * 100) : 100) + '%';
}

/* ---------------- chapter status & board ---------------- */
const NQ = {};
$$('.q').forEach(q => { const c = q.dataset.q.split(':')[0]; NQ[c] = (NQ[c] || 0) + 1; });
function qStat(cid) {
  let n = 0, ok = 0;
  for (let i = 0; i < (NQ[cid] || 0); i++) { const a = S.quiz[cid + ':' + i]; if (a) { n++; if (a.ok) ok++; } }
  return {n, ok, t: NQ[cid] || 0};
}
function status(cid) {
  const q = qStat(cid), r = !!S.read[cid];
  if (r && q.ok >= Math.ceil(q.t * 2 / 3)) return ['Dominado', 'ok'];
  if (r) return ['Estudiado', 'mid'];
  if (q.n) return ['En curso', 'mid'];
  return ['Pendiente', ''];
}
function simStat() { let n = 0, ok = 0; for (let i = 0; i < 15; i++) { const a = S.quiz['sim:' + i]; if (a) { n++; if (a.ok) ok++; } } return {n, ok}; }
function paintStatus() {
  let on = 0;
  CH.forEach(c => {
    const [t, cl] = status(c.id);
    $$(`[data-st="${c.id}"]`).forEach(el => { el.textContent = t; el.className = (el.classList.contains('cst') ? 'cst ' : 'st ') + cl; });
    const b = $(`[data-brk="${c.id}"]`); if (b) b.classList.toggle('on', cl === 'ok');
    const d = $(`[data-dot="${c.id}"]`); if (d) d.classList.toggle('ok', cl === 'ok');
    if (cl === 'ok') on++;
    const rb = $(`[data-read="${c.id}"]`);
    if (rb) { rb.textContent = S.read[c.id] ? '✓ Capítulo estudiado' : 'Marcar como estudiado · +20 XP'; rb.classList.toggle('alt', !!S.read[c.id]); }
  });
  const ss = simStat(), pass = ss.ok >= 12;
  $('[data-brk="sim"]').classList.toggle('on', pass);
  $('#oncount').textContent = `${on} de ${CH.length}`;
  const lit = on === CH.length && pass;
  $('#lamp').classList.toggle('lit', lit);
  $('#lamptx').textContent = lit ? '¡Tablero energizado! Dominas los 11 pliegos.' : (on === CH.length ? 'Falta cerrar el general: aprueba el simulacro' : 'Energiza todo para encender la luz');
  const next = CH.find(c => status(c.id)[1] !== 'ok');
  const cont = $('#cont');
  if (next) { cont.href = '#' + next.id; cont.textContent = (Object.keys(S.read).length || Object.keys(S.quiz).length ? 'Continuar: ' : 'Empezar por ') + next.n; }
  else { cont.href = '#simulacro'; cont.textContent = pass ? 'Repasar la hoja maestra' : 'Ir al simulacro'; if (pass) cont.href = '#repaso'; }
  $('#simn').textContent = `${ss.n} / 15`; $('#simok').textContent = ss.ok;
  $('#hello').textContent = S.name ? `Hola, ${S.name}. Vamos por el siguiente pliego.` : 'Pliegos RIC N°01 a N°11 · DS N°8/2019';
}

/* ---------------- router ---------------- */
const VIEWS = ['inicio', ...CH.map(c => c.id), 'simulacro', 'repaso', 'ajustes'];
function route() {
  let h = location.hash.slice(1);
  if (!VIEWS.includes(h)) h = 'inicio';
  $$('.view').forEach(v => v.hidden = v.id !== 'v-' + h);
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === h));
  const a = $(`[data-nav="${h}"]`); a?.scrollIntoView({block: 'nearest', inline: 'center'});
  const v = $('#v-' + h);
  $$('img[loading=lazy]', v).forEach(i => i.loading = 'eager');
  window.scrollTo(0, 0);
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]');
  if (g) location.hash = g.dataset.go;
});

/* ---------------- quizzes ---------------- */
function paintQ(q) {
  const a = S.quiz[q.dataset.q], c = +q.dataset.c;
  q.classList.toggle('done', !!a);
  $$('.opt', q).forEach((b, i) => {
    b.classList.remove('right', 'wrong');
    if (a) { if (i === c) b.classList.add('right'); else if (i === a.a) b.classList.add('wrong'); }
    b.setAttribute('aria-pressed', a && i === a.a ? 'true' : 'false');
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('.opt'); if (!b) return;
  const q = b.closest('.q'), id = q.dataset.q;
  if (S.quiz[id]) return;
  const i = +b.dataset.i, ok = i === +q.dataset.c;
  S.quiz[id] = {a: i, ok}; save(); paintQ(q);
  if (ok) addXP(10, 'q:' + id, '· ¡Correcto!'); else toast('Revisa la explicación y sigue');
  if (id.startsWith('sim:')) {
    const s = simStat();
    if (s.n === 15) { if (s.ok >= 12) { addXP(50, 'simpass', '· ¡Simulacro aprobado!') || toast(`Aprobado: ${s.ok} de 15`); } else toast(`Resultado: ${s.ok} de 15. Necesitas 12.`); }
  }
  paintStatus();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-read]'); if (!b) return;
  const id = b.dataset.read;
  if (S.read[id]) { delete S.read[id]; save(); paintStatus(); return; }
  S.read[id] = 1; save();
  addXP(20, 'r:' + id, '· Capítulo estudiado');
  paintStatus();
  if (status(id)[1] === 'ok') setTimeout(() => toast('Circuito energizado en tu tablero'), 2300);
});
document.addEventListener('click', e => {
  const j = e.target.closest('[data-jump]');
  if (j) j.closest('.view').querySelector(`[data-sec="${j.dataset.jump}"]`)?.scrollIntoView({behavior: 'smooth'});
  const r = e.target.closest('[data-requiz]');
  if (r) { for (let i = 0; i < (NQ[r.dataset.requiz] || 0); i++) delete S.quiz[r.dataset.requiz + ':' + i]; save(); $$(`[data-q^="${r.dataset.requiz}:"]`).forEach(paintQ); paintStatus(); toast('Preguntas reiniciadas'); }
});
$('#simreset').addEventListener('click', () => {
  for (let i = 0; i < 15; i++) delete S.quiz['sim:' + i];
  save(); $$('#v-simulacro .q').forEach(paintQ); paintStatus(); window.scrollTo(0, 0);
});

/* ---------------- labs ---------------- */
const T44 = {1.5:[14,16,19],2.5:[18,21,24],4:[24,28,31],6:[31,36,43],10:[42,50,60],16:[56,68,80],25:[73,89,101],35:[89,110,126],50:[108,134,153],70:[136,171,196],95:[164,207,238],120:[188,239,276],150:[216,262,319],185:[245,296,364],240:[286,346,430],300:[328,394,497]};
const SECS = Object.keys(T44).map(Number).sort((a, b) => a - b);
const MI = {A1:0, B1:1, E:2};
const METH = [['A1','A1 · tubo embutido en muro aislante'],['B1','B1 · tubo sobre o en muro'],['E','E · cable al aire']];
const PROT = [6,10,16,20,25,32,40,50,63,80,100,125,160,200,250,315,400];
const SECOPT = SECS.map(s => [String(s), f(s, 1) + ' mm²']);
const T417 = {1.5:[3,7,16,16,16,20,20],2.5:[3.7,11,16,16,20,20,20],4:[4.2,14,16,16,20,20,25],6:[4.7,18,16,16,20,25,25],10:[6.2,30,16,20,25,32,32],16:[7.3,41,20,25,32,40,40],25:[9,64,20,32,40,40,50],35:[10.1,80,25,32,40,50,50],50:[11.9,112,32,40,50,63,63],70:[13.9,151,32,50,63,63,75],95:[15.9,198,40,50,63,75,100],120:[17.6,243,40,63,75,100,100],150:[19.6,301,50,63,75,100,100],185:[22,380,50,75,100,100,125],240:[24.7,478,63,100,100,125,125]};
const T419 = {1.5:[5.7,26,16,16,16,20,25],2.5:[6.2,30,16,20,20,32,32],4:[6.6,35,16,25,25,32,40],6:[7.2,41,16,25,32,32,40],10:[8.2,53,20,32,32,40,50],16:[9.3,67,25,32,40,50,50],25:[10.9,94,25,40,50,50,63],35:[12,113,32,40,50,63,63],50:[13.6,145,32,50,63,63,75],70:[15.7,192,40,50,63,75,75],95:[17.4,238,40,63,75,100,100],120:[19.3,292,50,63,75,100,100],150:[21.4,360,50,75,100,100,125],185:[23.8,443,63,75,100,125,125],240:[26.4,545,63,100,125,125,150]};
const FT = [[10,1.22],[15,1.17],[20,1.12],[25,1.06],[30,1],[35,.94],[40,.87],[45,.79],[50,.71],[55,.61],[60,.5]];
const fnOf = n => n <= 3 ? 1 : n <= 6 ? .8 : n <= 24 ? .7 : n <= 42 ? .6 : .5;
const ftOf = t => { for (const [m, v] of FT) if (t <= m) return v; return NaN; };
const secFor = (I, m, min = 0) => SECS.find(s => s >= min && T44[s][MI[m]] >= I);
const FS32 = [1,1,1,1,.95,.92,.9,.89,.88,.87,.85,.84,.83,.82,.81,.79,.78,.77,.76,.75,.74,.73];
const fsim = n => n <= 21 ? FS32[Math.max(1, n)] : (15.3 + (n - 21) * .5) / n;

const kpi = (l, v, u = '', cl = '') => `<div class="kpi ${cl}"><span>${l}</span><b>${v}${u ? `<small>${u}</small>` : ''}</b></div>`;
const verd = (ok, t) => `<div class="verd ${ok === null ? 'info' : ok ? 'ok' : 'bad'}">${t}</div>`;
const steps = (arr, t = 'Cómo se calculó') => `<details class="steps"><summary>${t}</summary><ol>${arr.map(s => `<li>${s}</li>`).join('')}</ol></details>`;
const eq = s => `<span class="eq">${s}</span>`;
const bad = x => !isFinite(x);
const need = '<p class="muted">Completa los campos con números válidos.</p>';

const LABS = {
recintos: {f: [{k:'p', l:'Pisos del edificio', v:'14', u:'pisos'}],
  run(v) {
    const p = Math.round(v.p); if (bad(p) || p < 1) return need;
    const n = Math.ceil(p / 6), cols = ['#1a5bc9','#15181d','#c8261b','#8a929c','#16804a'];
    const fl = Array.from({length: p}, (_, i) => { const r = Math.floor(i / 6); return `<div style="background:${cols[r % 5]};width:${70 + (r % 2) * 10}%">Piso ${i + 1} · recinto ${r + 1}</div>`; }).join('');
    const rg = Array.from({length: n}, (_, r) => `Recinto ${r + 1}: pisos ${r * 6 + 1}–${Math.min(p, r * 6 + 6)}`).join(' · ');
    return `<div class="kpis">${kpi('Recintos mínimos', n)}${kpi('Pisos', p)}</div>${verd(null, rg)}<div class="floors">${fl}</div>${steps([`Un recinto alimenta hasta 6 pisos (Art. 7.7).`, `${eq(`${p} / 6 = ${f(p / 6)}`)} → se sube al entero siguiente: <b>${n}</b>.`])}`;
  }},
empalme: {f: [{k:'p', l:'Potencia instalada declarada', v:'5,5', u:'kW'}, {k:'a', l:'Empalme solicitado', v:'40', u:'A'}, {k:'fa', l:'Sistema', t:'sel', o:[['1','Monofásico'],['3','Trifásico']], v:'1'}, {k:'v', l:'Tensión', v:'$V1', u:'V', sw:'fa'}, {k:'d', l:'Distancia puerta–medidor', v:'12', u:'m'}],
  run(v) {
    if ([v.p, v.a, v.v, v.d].some(bad)) return need;
    const c = (v.fa === '3' ? R3 : 1) * v.v * v.a / 1000, ok = c <= v.p + 1e-9, okd = v.d <= 15;
    const amax = PROT.filter(x => (v.fa === '3' ? R3 : 1) * v.v * x / 1000 <= v.p + 1e-9).pop();
    return `<div class="kpis">${kpi('Capacidad del empalme', f(c), 'kW', ok ? 'ok' : 'bad')}${kpi('Potencia declarada', f(v.p), 'kW')}${kpi('Distancia al medidor', f(v.d, 1), 'm', okd ? 'ok' : 'bad')}</div>
    ${verd(ok, ok ? 'El empalme no supera la potencia instalada: cumple el Art. 5.3.' : `El empalme supera la potencia instalada. ${amax ? `El mayor que cabe es de ${amax} A.` : ''}`)}
    ${verd(okd, okd ? 'El medidor queda dentro del radio de 15 m (Art. 7.2).' : 'Fuera del radio de 15 m desde la puerta de acceso (Art. 7.2).')}
    ${steps([`Capacidad = ${v.fa === '3' ? '√3 × ' : ''}V × I = ${v.fa === '3' ? '1,732 × ' : ''}${f(v.v, 1)} × ${f(v.a, 1)} = ${eq(f(c * 1000, 0) + ' W')}.`, `Se compara con la potencia declarada: ${f(c)} kW ${ok ? '≤' : '>'} ${f(v.p)} kW.`])}`;
  }},
gabinete: {f: [{k:'ma', l:'Módulos de alumbrado', v:'8', u:'mód.'}, {k:'mf', l:'Módulos de fuerza', v:'0', u:'mód.'}, {k:'mc', l:'Módulos de climatización', v:'0', u:'mód.'}, {k:'c', l:'Circuitos en total', v:'6', u:'circ.'}, {k:'dom', l:'Tipo', t:'sel', o:[['1','Domiciliario'],['0','No domiciliario']], v:'1'}, {k:'d', l:'Distancia al medidor', v:'12', u:'m'}],
  run(v) {
    if ([v.ma, v.mf, v.mc, v.c, v.d].some(bad)) return need;
    const r = [v.ma, v.mf, v.mc].map(m => Math.ceil(Math.max(0, m) * 1.25 - 1e-9)), req = r.reduce((a, b) => a + b, 0);
    const com = [4,6,8,12,18,24,36,48,54,72,96].find(x => x >= req);
    const gen = !(v.dom === '1' && v.c <= 3), ng = Math.ceil(v.c / 25), tg = v.d > 30;
    return `<div class="kpis">${kpi('Módulos mínimos', req)}${kpi('Gabinete típico', com || '> 96', 'mód.')}${kpi('Protecciones generales', ng)}</div>
    ${verd(gen ? null : true, gen ? 'Lleva interruptor general de corte omnipolar (Art. 6.6.2).' : 'Domiciliario de hasta 3 circuitos: puede omitir el general.')}
    ${v.c > 25 ? verd(null, `Con ${f(v.c, 0)} circuitos necesitas ${ng} protecciones generales (máximo 25 circuitos cada una).`) : ''}
    ${verd(tg ? false : true, tg ? 'Está a más de 30 m del medidor: agrega un tablero general cerca del empalme (Art. 6.5.2).' : 'Distancia al medidor dentro de 30 m.')}
    ${steps([`Reserva del 25 % por servicio: ${[['alumbrado', v.ma, r[0]], ['fuerza', v.mf, r[1]], ['climatización', v.mc, r[2]]].filter(x => x[1] > 0).map(x => `${x[0]} ${f(x[1], 0)} × 1,25 → ${x[2]}`).join(' · ') || 'sin módulos'}.`, `Total ${req} módulos; el gabinete comercial siguiente es de ${com || 'más de 96'}.`])}`;
  }},
espacio: {f: [{k:'c', l:'Frente al operador hay', t:'sel', o:[['1','Muro no conductor'],['2','Muro conductor a tierra'],['3','Partes energizadas']], v:'2'}, {k:'m', l:'Pasillo medido', v:'1,10', u:'m'}],
  run(v) {
    if (bad(v.m)) return need;
    const req = {1:.9, 2:1.2, 3:1.5}[v.c], ok = v.m >= req;
    return `<div class="kpis">${kpi('Mínimo exigido', f(req), 'm')}${kpi('Medido', f(v.m), 'm', ok ? 'ok' : 'bad')}</div>${verd(ok, ok ? 'El pasillo cumple la tabla N°2.1.' : `Faltan ${f(req - v.m)} m para cumplir.`)}`;
  }},
alimentador: {pre: [{l:'Los Tambores · gabinete UV UltraAqua', v:{tipo:'otro', p:'72', nv:'1', fa:'3', v:'$V3', cos:'0,95', L:'30', m:'B1', n:'4', t:'30'}, n:'UV UltraAqua 4× MR18-1000: ~72 kW al 100 %, 3×400 V + N + PE, 30 m de cable. El cos φ 0,95 y el método B1 son supuestos: ajústalos a la instalación real.'},
  {l:'Rupanquito · 2 VSA de 30 m³/h', v:{tipo:'otro', p:'39', nv:'1', fa:'3', v:'$V3', cos:'0,85', L:'50', m:'B1', n:'4', t:'30'}, n:'2 VSA × 30 m³/h × 0,65 kW por m³ producido = 39 kW. El cos φ 0,85, el largo de 50 m y el método B1 son supuestos: cámbialos por los reales.'}],
 f: [{k:'tipo', l:'Consumidor', t:'sel', o:[['casa','Casa habitación'],['com','Local comercial u oficina'],['bod','Bodega'],['otro','Otro (factor 1)']], v:'casa'}, {k:'p', l:'Potencia instalada (por vivienda si son varias)', v:'11,4', u:'kW'}, {k:'nv', l:'Viviendas en el mismo empalme', v:'1', u:'viv.'},
   {k:'fa', l:'Sistema', t:'sel', o:[['1','Monofásico'],['3','Trifásico']], v:'1'}, {k:'v', l:'Tensión', v:'$V1', u:'V', sw:'fa'}, {k:'cos', l:'Factor de potencia', v:'0,95', u:'cos φ'}, {k:'L', l:'Largo del alimentador', v:'42', u:'m'},
   {k:'m', l:'Método de instalación', t:'sel', o:METH, v:'B1'}, {k:'n', l:'Conductores activos en el ducto', v:'4', u:'cond.'}, {k:'t', l:'Temperatura ambiente', v:'30', u:'°C'}, {k:'rho', l:'Resistividad', v:'$rho', u:'Ω·mm²/m'}, {k:'lim', l:'Caída máxima', v:'$dvA', u:'%'}],
  run(v) {
    if ([v.p, v.nv, v.v, v.cos, v.L, v.rho, v.lim, v.n, v.t].some(bad) || v.v <= 0 || v.cos <= 0) return need;
    const fn = fnOf(v.n), ft = ftOf(v.t);
    if (bad(ft)) return verd(false, 'Sobre 60 °C la tabla N°4.7 no da factor para cables de 70 °C: usa un cable de 90 °C.');
    const TR = {casa:[[3,1],[117,.35],[1e9,.25]], com:[[50,1],[1e9,.8]], bod:[[12.5,1],[1e9,.5]], otro:[[1e9,1]]}[v.tipo];
    let rest = v.p, pd = 0; const st = [];
    for (const [w, fc] of TR) { const x = Math.min(rest, w); if (x <= 0) break; pd += x * fc; st.push(`${f(x)} kW × ${f(fc)} = ${f(x * fc, 3)} kW`); rest -= x; }
    const n = Math.max(1, Math.round(v.nv)), fsv = v.tipo === 'casa' && n > 1 ? fsim(n) : 1, pt = pd * n * fsv;
    const k = v.fa === '3' ? R3 : 1, I = pt * 1000 / (k * v.v * v.cos), pr = PROT.find(x => x >= I - 1e-9);
    const kv = v.fa === '3' ? R3 : 2;
    const rows = SECS.map(s => { const It = T44[s][MI[v.m]], Ic = It * fn * ft, dv = kv * v.L * I * v.rho / s, pc = dv / v.v * 100; return {s, It, Ic, dv, pc, okI: Ic >= pr, okV: pc <= v.lim, okM: s >= 4}; });
    const best = rows.find(r => r.okI && r.okV && r.okM);
    const i0 = Math.max(0, rows.findIndex(r => r.s >= 4)), show = rows.slice(i0, Math.max(i0 + 4, rows.indexOf(best) + 2));
    const bars = show.map(r => { const ok = r.okI && r.okV; return `<div class="bar ${ok ? 'ok' : 'bad'}"><span>${f(r.s, 1)} mm²</span><div class="tr"><i style="width:${Math.min(100, r.pc / (v.lim * 2) * 100)}%"></i><span class="lim" style="left:50%"></span></div><span class="num small">${f(r.pc)} %${r.okV ? '' : ' ✕'} · ${f(r.Ic, 1)} A${r.okI ? '' : ' ✕'}</span></div>`; }).join('');
    return `<div class="kpis">${kpi('Demanda', f(pt), 'kW')}${kpi('Corriente', f(I, 1), 'A')}${kpi('Protección', pr || '—', 'A')}${kpi('Sección', best ? f(best.s, 1) : '—', 'mm²', best ? 'ok' : 'bad')}</div>
    ${best ? verd(true, `${f(best.s, 1)} mm² cumple: soporta ${f(best.Ic, 1)} A corregidos ≥ ${pr} A y cae ${f(best.pc)} % ≤ ${f(v.lim)} %.`) : verd(false, 'Ninguna sección de la tabla cumple. Revisa el largo o divide la carga.')}
    <div><p class="small muted" style="margin:0 0 6px">Caída de tensión por sección (la línea marca el ${f(v.lim)} %) y capacidad en ${v.m}. ✕ indica lo que no cumple:</p><div class="bars">${bars}</div></div>
    ${steps([`Demanda (tabla N°3.1): ${st.join(' + ')} = ${eq(f(pd, 3) + ' kW')}.`,
      ...(n > 1 ? [`${n} viviendas × factor de simultaneidad ${f(fsv, 3)} (tabla N°3.2) → ${eq(f(pt, 3) + ' kW')}.`] : []),
      `I = P / (${v.fa === '3' ? '√3 × ' : ''}V × cos φ) = ${f(pt * 1000, 0)} / (${v.fa === '3' ? '1,732 × ' : ''}${f(v.v, 1)} × ${f(v.cos)}) = ${eq(f(I, 2) + ' A')} → protección comercial de ${pr} A.`,
      `ΔV = ${v.fa === '3' ? '√3' : '2'} × L × I × ρ / S. Con ${best ? f(best.s, 1) : '—'} mm²: ${best ? eq(`${v.fa === '3' ? '1,732' : '2'} × ${f(v.L, 1)} × ${f(I, 2)} × ${fs(v.rho)} / ${f(best.s, 1)} = ${f(best.dv, 2)} V = ${f(best.pc)} %`) : '—'}.`,
      `Capacidad: Ic = It × fn × ft, con fn = ${f(fn)} para ${v.n} conductores (tabla N°4.6) y ft = ${f(ft)} a ${v.t} °C (tabla N°4.7). Sección mínima: 4 mm² (Art. 5.1.2).`,
      ...(v.tipo !== 'otro' ? ['Los factores de la tabla N°3.1 valen solo para alumbrado exclusivo (RIC 03, 6.3). Si el alimentador sirve fuerza o climatización, elige "Otro" (RIC 03, 6.2).'] : [])])}`;
  }},
capacidad: {pre: [{l:'Rupanquito · sala eléctrica UV en verano', v:{s:'16', m:'B1', n:'3', t:'40', i:'60'}, n:'Imenco advirtió alzas de temperatura en las salas eléctricas UV de Rupanquito y riesgo de fallas térmicas en los armarios. Valores de ejemplo: con 40 °C un cable de 70 °C pierde 13 % de capacidad. Cambia sección y corriente por las del tablero real.'}],
 f: [{k:'s', l:'Sección', t:'sel', o:SECOPT, v:'2.5'}, {k:'m', l:'Método', t:'sel', o:METH, v:'B1'}, {k:'n', l:'Conductores activos en el ducto', v:'6', u:'cond.'}, {k:'t', l:'Temperatura ambiente', v:'35', u:'°C'}, {k:'i', l:'Corriente que necesitas', v:'16', u:'A'}],
  run(v) {
    if ([v.n, v.t, v.i].some(bad)) return need;
    const s = +v.s, It = T44[s][MI[v.m]], fn = fnOf(v.n), ft = ftOf(v.t);
    if (bad(ft)) return verd(false, 'Sobre 60 °C la tabla N°4.7 no da factor para cables de 70 °C: usa un cable de 90 °C.');
    const Ic = It * fn * ft, ok = Ic >= v.i;
    const alt = SECS.find(x => T44[x][MI[v.m]] * fn * ft >= v.i);
    return `<div class="kpis">${kpi('Tabla N°4.4', It, 'A')}${kpi('fn × ft', f(fn) + ' × ' + f(ft))}${kpi('Capacidad corregida', f(Ic, 1), 'A', ok ? 'ok' : 'bad')}</div>
    ${verd(ok, ok ? `${f(s, 1)} mm² soporta ${f(Ic, 1)} A ≥ ${f(v.i, 1)} A.` : `No alcanza. ${alt ? `Con estas condiciones necesitas ${f(alt, 1)} mm².` : ''}`)}
    ${steps([`It = ${It} A (${f(s, 1)} mm², método ${v.m}, tabla N°4.4).`, `fn = ${f(fn)} por ${f(v.n, 0)} conductores activos (tabla N°4.6).`, `ft = ${f(ft)} a ${f(v.t, 0)} °C (tabla N°4.7, cables de 70 °C).`, `${eq(`Ic = ${It} × ${f(fn)} × ${f(ft)} = ${f(Ic, 2)} A`)}`])}`;
  }},
ducto: {f: [{k:'tc', l:'Tipo de cable', t:'sel', o:[['d','Domiciliario (H07V, H07Z1)'],['f','Fuerza (RV-K, RZ1-K)']], v:'d'}, {k:'s', l:'Sección', t:'sel', o:SECOPT.filter(o => T417[o[0]]), v:'2.5'}, {k:'n', l:'Cantidad de cables (con tierra)', v:'3', u:'cables'}, {k:'di', l:'Ø interior real de tu ducto', v:'16', u:'mm'}],
  run(v) {
    if ([v.n, v.di].some(bad) || v.n < 1) return need;
    const t = (v.tc === 'd' ? T417 : T419)[v.s], n = Math.round(v.n);
    const nom = n <= 5 ? t[1 + n] : null, ac = t[1] * n, ad = Math.PI * v.di * v.di / 4, pc = ac / ad * 100, lim = n === 1 ? 50 : 33, ok = pc <= lim;
    return `<div class="kpis">${kpi('Ducto nominal (tabla)', nom ?? '—', nom ? 'mm' : '')}${kpi('Ø de cada cable', f(t[0], 1), 'mm')}${kpi('Ocupación real', f(pc, 1), '%', ok ? 'ok' : 'bad')}</div>
    ${nom ? verd(null, `Según la tabla N°${v.tc === 'd' ? '4.17' : '4.19'}, ${n} cables de ${f(+v.s, 1)} mm² van en ducto nominal de ${nom} mm.`) : verd(null, 'Las tablas llegan a 5 cables; para más, usa el cálculo de ocupación.')}
    ${verd(ok, ok ? `Con Ø interior ${f(v.di, 1)} mm ocupan ${f(pc, 1)} % ≤ ${lim} % (tabla N°4.21).` : `Con Ø interior ${f(v.di, 1)} mm ocupan ${f(pc, 1)} %, más del ${lim} % permitido.`)}
    ${steps([`Área de cada cable con aislación: ${t[1]} mm² (tabla). Total: ${n} × ${t[1]} = ${ac} mm².`, `Área interior del ducto: π × ${f(v.di, 1)}² / 4 = ${f(ad, 1)} mm².`, `${eq(`${ac} / ${f(ad, 1)} = ${f(pc, 1)} %`)}. Límite: ${lim} % (${n === 1 ? '1 conductor' : '2 o más'}).`, 'El Ø interior real está en la ficha del fabricante: siempre es menor que el nominal.'])}`;
  }},
tt: {f: [{k:'amb', l:'Lugar', t:'sel', o:[['s','Seco'],['m','Húmedo o mojado']], v:'s'}, {k:'ul', l:'Tensión de seguridad U<sub>L</sub>', v:'$ulS', u:'V', sw:'amb'}, {k:'dev', l:'Protección', t:'sel', o:[['d','Diferencial'],['a','Solo automático']], v:'d'}, {k:'idn', l:'Sensibilidad del diferencial', v:'30', u:'mA'}, {k:'in', l:'Automático (si no hay diferencial)', v:'16', u:'A'}, {k:'cu', l:'Curva del automático', t:'sel', o:[['5','B (hasta 5 In)'],['10','C (hasta 10 In)'],['20','D (hasta 20 In)']], v:'10'}, {k:'ra', l:'R<sub>A</sub> medida', v:'60', u:'Ω'}],
  run(v) {
    if ([v.ul, v.idn, v.in, v.ra].some(bad)) return need;
    const Ia = v.dev === 'd' ? v.idn / 1000 : (+v.cu) * v.in, rmax = v.ul / Ia, uc = v.ra * Ia, ok = v.ra <= rmax;
    return `<div class="kpis">${kpi('R<sub>A</sub> máxima', f(rmax, rmax < 10 ? 2 : 0), 'Ω')}${kpi('Tensión de contacto', f(uc, 1), 'V', ok ? 'ok' : 'bad')}${kpi('I<sub>a</sub>', v.dev === 'd' ? f(v.idn, 0) : f(Ia, 0), v.dev === 'd' ? 'mA' : 'A')}</div>
    ${verd(ok, ok ? `Cumple: ${f(v.ra, 1)} Ω × ${f(Ia, 3)} A = ${f(uc, 1)} V ≤ ${f(v.ul, 0)} V.` : `No cumple: la carcasa quedaría a ${f(uc, 0)} V, sobre los ${f(v.ul, 0)} V de seguridad.${v.dev === 'a' ? ' Agrega un diferencial.' : ''}`)}
    ${steps([`I<sub>a</sub> = ${v.dev === 'd' ? `sensibilidad del diferencial = ${f(v.idn, 0)} mA = ${f(Ia, 3)} A` : `corriente de disparo instantáneo = ${v.cu} × ${f(v.in, 0)} A = ${f(Ia, 0)} A (límite superior de la curva según IEC 60898)`}.`, `${eq(`R<sub>A</sub> ≤ U<sub>L</sub> / I<sub>a</sub> = ${f(v.ul, 0)} / ${f(Ia, 3)} = ${f(rmax, 2)} Ω`)}`, 'Recuerda que, además, la tierra de servicio debe cumplir el RIC 06.', ...(v.dev === 'a' ? ['En esquema TT, RIC N°05 (8.7.7.4) exige diferencial de 30 mA. Los automáticos solo sirven con RA muy baja.'] : [])])}`;
  }},
electrodo: {f: [{k:'tp', l:'Electrodo', t:'sel', o:[['p','Pica vertical'],['h','Conductor horizontal'],['pl','Placa vertical']], v:'p'}, {k:'rho', l:'Resistividad del terreno ρ', v:'45', u:'Ω·m'}, {k:'L', l:'Largo L (o perímetro P si es placa)', v:'2,4', u:'m'}, {k:'lim', l:'Límite a cumplir', t:'sel', o:[['20','20 Ω (normal)'],['80','80 Ω (Art. 6.2)']], v:'20'}],
  run(v) {
    if ([v.rho, v.L].some(bad) || v.L <= 0) return need;
    const k = {p:1, h:2, pl:.8}[v.tp], R = k * v.rho / v.L, lim = +v.lim, ok = R <= lim, Ln = k * v.rho / lim;
    const fm = {p:'R = ρ / L', h:'R = 2ρ / L', pl:'R = 0,8ρ / P'}[v.tp];
    return `<div class="kpis">${kpi('Resistencia estimada', f(R, 1), 'Ω', ok ? 'ok' : 'bad')}${kpi(`${v.tp === 'pl' ? 'Perímetro' : 'Largo'} para ${lim} Ω`, f(Ln, 1), 'm')}</div>
    ${verd(ok, ok ? `Estimado ${f(R, 1)} Ω ≤ ${lim} Ω. Confírmalo midiendo.` : `Estimado ${f(R, 1)} Ω > ${lim} Ω: agrega electrodos, mejora el terreno${lim === 20 ? ' o revisa si aplica el Art. 6.2' : ''}.`)}
    ${steps([`Tabla N°6.4: ${eq(fm)}.`, `${eq(`R = ${f(k)} × ${f(v.rho, 1)} / ${f(v.L, 2)} = ${f(R, 2)} Ω`)}`, 'Es una estimación: el valor que vale es el medido con telurímetro.'])}`;
  }},
medicion62: {f: [{k:'dg', l:'Diagonal mayor de la puesta a tierra', v:'3', u:'m'}, {k:'D', l:'Distancia al electrodo de corriente Z', v:'20', u:'m'}, {k:'r1', l:'Lectura con Y al 52 %', v:'18,4', u:'Ω'}, {k:'r2', l:'Lectura con Y al 62 %', v:'18,7', u:'Ω'}, {k:'r3', l:'Lectura con Y al 72 %', v:'19,1', u:'Ω'}, {k:'tol', l:'Diferencia aceptada (criterio práctico)', v:'5', u:'%'}],
  run(v) {
    if ([v.dg, v.D, v.r1, v.r2, v.r3, v.tol].some(bad)) return need;
    const dm = 6 * v.dg, okD = v.D >= dm, rs = [v.r1, v.r2, v.r3], av = (rs[0] + rs[1] + rs[2]) / 3, dif = (Math.max(...rs) - Math.min(...rs)) / av * 100, okR = dif <= v.tol;
    return `<div class="kpis">${kpi('D mínima', f(dm, 1), 'm', okD ? 'ok' : 'bad')}${kpi('Y al 62 %', f(v.D * .62, 2), 'm')}${kpi('Y al 52 / 72 %', f(v.D * .52, 1) + ' / ' + f(v.D * .72, 1), 'm')}${kpi('Resistencia', f(v.r2, 2), 'Ω', okR && okD ? 'ok' : 'bad')}</div>
    ${verd(okD, okD ? `Z a ${f(v.D, 1)} m cumple D ≥ 6 × ${f(v.dg, 1)} m.` : `Aleja Z: necesitas al menos ${f(dm, 1)} m.`)}
    ${verd(okR, okR ? `Las tres lecturas varían ${f(dif, 1)} %: estás en la meseta de potencial y la medición es válida.` : `Las lecturas varían ${f(dif, 1)} %: no hay meseta. Aleja Z y repite.`)}
    ${steps(['Desconecta el puente de tierra antes de medir.', `Clava Z a ${f(v.D, 1)} m y Y a ${f(v.D * .62, 2)} m (62 %). Repite con Y a ${f(v.D * .52, 2)} m y ${f(v.D * .72, 2)} m.`, `Variación = (máx − mín) / promedio = ${f(dif, 2)} %.`, 'Respalda con informe, certificado de calibración y fotos.'])}`;
  }},
motores: {pre: [{l:'Los Tambores · 4 bombas de ozono', v:{rows:[1,2,3,4].map(i => ({nm:'Bomba ozono ' + i, in:'32,5', hp:'24,8', fs:'1'})), m:'B1'}, n:'Motores Grundfos MMG160L de 18,5 kW (24,8 HP), 32,5 A en 400 V Δ, cos φ 0,89. El FS 1,0 es supuesto: confírmalo en la placa.'},
  {l:'Rupanquito · 8 bombas de bocatoma', v:{rows:[1,2,3,4].map(i => ({nm:'KSB ETA 250/29 n°' + i, in:'58', hp:'40', fs:'1'})).concat([1,2,3,4].map(i => ({nm:'Vogt NF 690 n°' + i, in:'58', hp:'40', fs:'1'}))), m:'E'}, n:'Rupanquito tiene 21 bombas de 40 HP (30 kW): 12 KSB ETA 250/29 y 9 Vogt NF 690 FRS. En temporada baja operan unas 8. In ≈ 58 A es una estimación para 30 kW a 380 V (η 0,93, cos φ 0,85): reemplázala por la corriente de placa. Supone que las 8 cuelgan del mismo alimentador.'}],
 f: [{k:'rows', t:'rows', v:[{nm:'Bomba principal', in:'12', hp:'7,5', fs:'1,15'}, {nm:'Bomba auxiliar 1', in:'8,5', hp:'5', fs:'1'}, {nm:'Bomba auxiliar 2', in:'8,5', hp:'5', fs:'1'}]}, {k:'m', l:'Método de instalación', t:'sel', o:METH, v:'B1'}],
  run(v) {
    const ms = (v.rows || []).map(r => ({nm: r.nm || 'Motor', In: pn(r.in), hp: pn(r.hp), fs: pn(r.fs)})).filter(r => isFinite(r.In) && r.In > 0);
    if (!ms.length) return '<p class="muted">Agrega al menos un motor con su corriente nominal.</p>';
    const big = ms.reduce((a, b) => b.In > a.In ? b : a), Ig = 1.25 * big.In + ms.filter(m => m !== big).reduce((a, m) => a + m.In, 0);
    const any3 = ms.some(m => m.hp > 3), sg = secFor(Ig, v.m, any3 ? 2.5 : 0);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const tr = ms.map(m => { const ic = 1.25 * m.In, sc = secFor(ic, v.m, m.hp > 3 ? 2.5 : 0), rl = m.hp > 1 ? (m.fs >= 1.15 ? 1.25 : 1.15) * m.In : null;
      const pr = [m.In >= 3 ? 'Termomagnético + guardamotor' : 'Termomagnético', 'Diferencial', ...(m.hp >= 5 ? ['Asimetría'] : [])].join(' · ');
      return `<tr><td>${esc(m.nm)}</td><td>${f(ic, 2)} A → ${sc ? f(sc, 1) + ' mm²' : '—'}</td><td>${rl ? '≤ ' + f(rl, 2) + ' A' : 'ver 5.6.1'}</td><td>${pr}</td></tr>`; }).join('');
    return `<div class="kpis">${kpi('Alimentador del grupo', f(Ig, 2), 'A')}${kpi('Sección', sg ? f(sg, 1) : '—', 'mm²', sg ? 'ok' : 'bad')}${kpi('Motores', ms.length)}</div>
    ${sg ? '' : verd(false, `Ningún conductor único de la tabla N°4.4 soporta ${f(Ig, 0)} A en ${v.m}: reparte los motores en varios alimentadores o usa conductores en paralelo (RIC 03, anexo 3.1).`)}
    <div class="tw" style="margin:0"><table class="stack"><thead><tr><th>Motor</th><th>Conductor (1,25 In)</th><th>Relé térmico</th><th>Protecciones</th></tr></thead><tbody>${tr}</tbody></table></div>
    ${steps([`${eq(`I = 1,25 × ${f(big.In, 2)} + ${ms.filter(m => m !== big).map(m => f(m.In, 2)).join(' + ') || '0'} = ${f(Ig, 2)} A`)} (Art. 5.5.5).`, `Sección: la menor de la tabla N°4.4 (método ${v.m}) que soporta ${f(Ig, 1)} A${any3 ? ', con mínimo 2,5 mm² por haber motores de más de 3 HP' : ''}.`, 'Relé térmico: 1,25 In si FS ≥ 1,15 y 1,15 In en los demás (motores de más de 1 HP).', 'Guardamotor desde 3 A · asimetría desde 5 HP · diferencial en todo motor.'])}`;
  }},
grupos: {f: [{k:'t', l:'Corte máximo que tolera la carga', v:'15', u:''}, {k:'u', l:'Unidad', t:'sel', o:[['s','segundos'],['m','minutos']], v:'s'}, {k:'p', l:'Pisos del edificio', v:'8', u:'pisos'}, {k:'uso', l:'Uso', t:'sel', o:[['g','General'],['a','Asistencial'],['e','Educacional']], v:'g'}],
  run(v) {
    if ([v.t, v.p].some(bad)) return need;
    const s = v.t * (v.u === 'm' ? 60 : 1);
    const g = s >= 900 ? 0 : s >= 15 ? 1 : 2;
    const tx = ['Grupo 0: hasta 15 minutos de corte, transferencia manual o automática con enclavamiento.', 'Grupo 1: hasta 15 segundos, transferencia automática obligatoria.', 'Grupo 2: sin interrupción, transferencia automática sin corte (por ejemplo, UPS).'][g];
    const ev = v.p > 5 || v.uso !== 'g' ? 2 : 1, bat = v.p > 5 ? 120 : 60;
    return `<div class="kpis">${kpi('Grupo', g)}${kpi('Autonomía evacuación', ev, 'h')}${kpi('Baterías al 85 %', bat, 'min')}</div>${verd(null, tx)}
    ${steps([`La carga tolera ${f(s, 0)} s. Se elige el grupo cuyo corte máximo no lo supera (Art. 7.1).`, `Evacuación: 1 h; 2 h en edificios de más de 5 pisos, asistenciales y educacionales (tabla N°8.3).`, `Baterías: 85 % de la tensión durante 60 min, o 120 min en edificios de más de 5 pisos (Art. 8.7.1).`])}`;
  }},
respaldo: {pre: [{l:'Rupanquito · 8 bombas + 2 VSA', v:{k1:'500', n1:'2', k2:'215', n2:'2', fp:'0,8', nb:'8', pb:'30', eta:'93', ot:'39'}, n:'2 CAT de 500 kVA prime y 2 Mercedes de 215 kVA. 8 bombas de 30 kW en operación y 2 VSA (39 kW). El rendimiento de 93 % es supuesto.'},
  {l:'Rupanquito · 21 bombas + 2 VSA', v:{k1:'500', n1:'2', k2:'215', n2:'2', fp:'0,8', nb:'21', pb:'30', eta:'93', ot:'39'}, n:'Todas las bombas de bocatoma en operación.'}],
 f: [{k:'k1', l:'Generador tipo 1', v:'500', u:'kVA'}, {k:'n1', l:'Cantidad tipo 1', v:'2', u:'un.'}, {k:'k2', l:'Generador tipo 2', v:'215', u:'kVA'}, {k:'n2', l:'Cantidad tipo 2', v:'2', u:'un.'}, {k:'fp', l:'Factor de potencia de placa', v:'0,8', u:'fp'},
   {k:'nb', l:'Bombas en operación', v:'8', u:'bombas'}, {k:'pb', l:'Potencia de cada bomba', v:'30', u:'kW'}, {k:'eta', l:'Rendimiento de los motores', v:'93', u:'%'}, {k:'ot', l:'Otras cargas', v:'39', u:'kW'}],
  run(v) {
    if ([v.k1, v.n1, v.k2, v.n2, v.fp, v.nb, v.pb, v.eta, v.ot].some(bad) || v.eta <= 0) return need;
    const cap1 = v.k1 * v.fp, cap2 = v.k2 * v.fp, tot = cap1 * v.n1 + cap2 * v.n2;
    const big = v.n1 > 0 && (v.n2 <= 0 || cap1 >= cap2) ? cap1 : cap2, n1 = tot - big;
    const dem = v.nb * v.pb / (v.eta / 100) + v.ot, p = dem / tot * 100, pn1 = dem / n1 * 100;
    const ok = dem <= tot, ok1 = dem <= n1;
    const bar = (l, x) => `<div class="bar ${x <= 100 ? 'ok' : 'bad'}"><span>${l}</span><div class="tr"><i style="width:${Math.min(100, x / 1.5)}%"></i><span class="lim" style="left:66.7%"></span></div><span class="num small">${f(x, 0)} %</span></div>`;
    return `<div class="kpis">${kpi('Capacidad total', f(tot, 0), 'kW')}${kpi('Demanda estimada', f(dem, 0), 'kW')}${kpi('Carga', f(p, 0), '%', ok ? 'ok' : 'bad')}${kpi('Sin el mayor', f(pn1, 0), '%', ok1 ? 'ok' : 'bad')}</div>
    <div class="bars">${bar('Todos', p)}${bar('N − 1', pn1)}</div><p class="small muted" style="margin:0">La línea marca el 100 % de la capacidad.</p>
    ${verd(ok, ok ? 'La capacidad cubre la carga conectada (Art. 8.3).' : 'La carga supera la capacidad de los generadores: hay que botar carga o sumar respaldo (Art. 8.3).')}
    ${verd(ok1, ok1 ? 'Aun sin el generador más grande, el resto cubre la carga.' : 'Si sale de servicio el generador más grande, el resto no alcanza: define qué cargas se priorizan.')}
    ${ok1 && pn1 > 85 ? verd(null, `Sin el más grande quedan al ${f(pn1, 0)} %: con tan poco margen, la partida de una bomba puede sobrecargar al resto.`) : ''}
    ${steps([`Potencia activa = kVA × fp: ${f(v.n1, 0)} × ${f(v.k1, 0)} × ${f(v.fp)} + ${f(v.n2, 0)} × ${f(v.k2, 0)} × ${f(v.fp)} = ${eq(f(tot, 0) + ' kW')}.`, `Demanda: ${f(v.nb, 0)} × ${f(v.pb, 1)} kW / ${f(v.eta / 100)} + ${f(v.ot, 1)} kW = ${eq(f(dem, 1) + ' kW')}.`, 'N − 1: se quita el generador de mayor potencia, como si estuviera en mantención o falla.', 'Supone que todos alimentan la misma barra. Si cada generador respalda una subestación distinta, revisa cada una por separado.', 'No considera la corriente de partida: las bombas deben partir en forma escalonada. Es un cálculo práctico; el RIC 08 exige que la fuente tenga capacidad adecuada para todos los equipos conectados.'])}`;
  }},
autogen: {f: [{k:'a', l:'Empalme', v:'25', u:'A'}, {k:'fa', l:'Sistema', t:'sel', o:[['1','Monofásico'],['3','Trifásico']], v:'1'}, {k:'v', l:'Tensión', v:'$V1', u:'V', sw:'fa'}, {k:'pg', l:'Potencia del generador o inversor', v:'5', u:'kW'}, {k:'iny', l:'¿Inyecta excedentes a la red?', t:'sel', o:[['n','No'],['s','Sí']], v:'n'}],
  run(v) {
    if ([v.a, v.v, v.pg].some(bad)) return need;
    const c = (v.fa === '3' ? R3 : 1) * v.v * v.a / 1000, ok = v.pg <= c;
    return `<div class="kpis">${kpi('Capacidad del empalme', f(c), 'kW')}${kpi('Autogeneración', f(v.pg), 'kW', ok ? 'ok' : 'bad')}</div>
    ${verd(ok, ok ? 'La potencia no supera la capacidad del empalme (Art. 5.2).' : 'Supera la capacidad del empalme: reduce la potencia o aumenta el empalme.')}
    ${v.iny === 's' ? verd(false, 'Si inyecta excedentes ya no es autogeneración del RIC 09: corresponde a generación distribuida, con otro trámite.') : verd(null, 'Recuerda la protección anti-isla y la placa de advertencia de 70 × 40 mm.')}`;
  }},
centros: {f: [{k:'in', l:'Protección del circuito', v:'10', u:'A'}, {k:'v', l:'Tensión', v:'$V1', u:'V'}, {k:'c', l:'Carga máxima', v:'$carga', u:'%'}, {k:'wl', l:'Potencia por centro de luz', v:'$wLuz', u:'W'}, {k:'we', l:'Potencia por enchufe', v:'$wEnch', u:'W'}, {k:'tp', l:'Tu circuito es de', t:'sel', o:[['l','Iluminación'],['e','Enchufes']], v:'l'}, {k:'n', l:'Centros que proyectas', v:'12', u:'centros'}],
  run(v) {
    if ([v.in, v.v, v.c, v.wl, v.we, v.n].some(bad) || v.wl <= 0 || v.we <= 0) return need;
    const P = v.c / 100 * v.in * v.v, ml = cap(P / v.wl), me = cap(P / v.we), mx = v.tp === 'l' ? ml : me, ok = v.n <= mx;
    return `<div class="kpis">${kpi('Potencia útil', f(P, 0), 'W')}${kpi('Máx. centros de luz', ml, '', v.tp === 'l' ? (ok ? 'ok' : 'bad') : '')}${kpi('Máx. enchufes', me, '', v.tp === 'e' ? (ok ? 'ok' : 'bad') : '')}</div>
    ${verd(ok, ok ? `${f(v.n, 0)} ${v.tp === 'l' ? 'centros' : 'enchufes'} caben (máximo ${mx}).` : `${f(v.n, 0)} no caben: el máximo es ${mx}. Divide en otro circuito.`)}
    ${steps([`${eq(`${f(v.c, 0)} % × ${f(v.in, 0)} A × ${f(v.v, 0)} V = ${f(P, 1)} W`)} (Art. 5.1.4.4).`, `Luz: ${f(P, 1)} / ${f(v.wl, 0)} = ${f(P / v.wl, 2)} → ${ml}. Enchufes: ${f(P, 1)} / ${f(v.we, 0)} = ${f(P / v.we, 2)} → ${me}.`, 'Siempre se redondea hacia abajo: subir superaría el límite de carga.'])}`;
  }},
enchufes: {f: [{k:'tp', l:'Recinto', t:'sel', o:[['h','Dormitorio, living, comedor o estar'],['c','Cocina'],['l','Lavadero'],['o','Oficina'],['lc','Local comercial']], v:'h'}, {k:'a', l:'Largo', v:'6', u:'m'}, {k:'b', l:'Ancho', v:'4', u:'m'}, {k:'h', l:'Hornos o cocinas eléctricas', v:'0', u:'equipos'}],
  run(v) {
    if ([v.a, v.b, v.h].some(bad)) return need;
    const per = 2 * (v.a + v.b), ar = v.a * v.b; let n, why;
    if (v.tp === 'h') { n = Math.ceil(per / 8 - 1e-9); why = `1 enchufe doble o triple cada 8 m de perímetro o fracción: ${f(per, 1)} / 8 = ${f(per / 8, 2)} → ${n}.`; }
    else if (v.tp === 'c') { n = 3 + Math.max(0, Math.round(v.h)); why = `3 enchufes de 10/16 A${v.h > 0 ? ` + ${f(v.h, 0)} de ≥ 16 A por horno o cocina eléctrica (mín. 1.500 W cada uno)` : ''}.`; }
    else if (v.tp === 'l') { n = 1; why = '1 enchufe doble o triple de 10/16 A.'; }
    else if (v.tp === 'o') { n = ar <= 40 ? Math.ceil(per / 6 - 1e-9) : 5 + 3 * Math.ceil((ar - 40) / 40 - 1e-9); why = ar <= 40 ? `Oficina de ${f(ar, 1)} m²: 1 triple cada 6 m de perímetro → ${f(per, 1)} / 6 = ${f(per / 6, 2)} → ${n}.` : `Oficina de ${f(ar, 1)} m²: 5 triples por los primeros 40 m² + 3 por cada 40 m² adicionales o fracción → ${n}.`; }
    else { n = Math.max(3, Math.ceil(ar / 15 - 1e-9)); why = `1 triple cada 15 m² o fracción, mínimo 3: ${f(ar, 1)} / 15 = ${f(ar / 15, 2)} → ${n}.`; }
    const viv = ['h', 'c', 'l'].includes(v.tp), cl = ar > 10 ? 2 : 1;
    return `<div class="kpis">${kpi('Enchufes mínimos', n)}${kpi('Perímetro', f(per, 1), 'm')}${kpi('Superficie', f(ar, 1), 'm²')}${viv ? kpi('Centros de luz mínimos', cl) : ''}</div>${verd(null, why)}
    ${viv ? verd(null, `${ar > 10 ? 'Más' : 'Hasta'} de 10 m²: ${cl} centro${cl > 1 ? 's' : ''} de iluminación, cada uno con su interruptor (Art. 5.2.2).`) : verd(null, 'En locales y oficinas los circuitos de enchufes y de iluminación son exclusivos, con diferencial ≤ 30 mA.')}`;
  }},
diferencial: {f: [{k:'g', l:'Automático aguas arriba', v:'40', u:'A'}, {k:'id', l:'Corriente nominal del diferencial', v:'25', u:'A'}, {k:'c', l:'Automáticos bajo el diferencial', t:'list', v:'10, 16, 16', u:'A'}],
  run(v) {
    const cs = String(v.c).split(/\s*;\s*|,\s+|\s+/).map(pn).filter(x => isFinite(x) && x > 0);
    if ([v.g, v.id].some(bad) || !cs.length) return need;
    const sum = cs.reduce((a, b) => a + b, 0), okA = v.id >= v.g, okB = v.id >= sum, okN = cs.length <= 3, ok = (okA || okB) && okN;
    const fix = [25, 40, 63, 80, 100, 125].find(x => x >= Math.min(v.g, sum));
    return `<div class="kpis">${kpi('Suma aguas abajo', f(sum, 0), 'A', okB ? 'ok' : '')}${kpi('Aguas arriba', f(v.g, 0), 'A', okA ? 'ok' : '')}${kpi('Circuitos', cs.length, '', okN ? 'ok' : 'bad')}</div>
    ${verd(ok, ok ? `Aprobado: el diferencial queda protegido ${okA ? 'por el automático aguas arriba' : 'por la suma de los automáticos aguas abajo'}.` : 'Rechazado en la revisión.')}
    ${okA || okB ? '' : verd(false, `${f(v.id, 0)} A < ${f(v.g, 0)} A aguas arriba y < ${f(sum, 0)} A de la suma. Usa un diferencial de ${fix} A o antepón un automático de ${PROT.filter(x => x <= v.id).pop()} A.`)}
    ${okN ? '' : verd(false, `Cuelgan ${cs.length} circuitos: el máximo por diferencial es 3 (Art. 5.1.3.7).`)}
    ${steps(['Un diferencial no protege contra sobrecargas: necesita un automático que lo cuide.', `Opción A: In del diferencial ≥ automático aguas arriba → ${f(v.id, 0)} ${okA ? '≥' : '<'} ${f(v.g, 0)}.`, `Opción B: In del diferencial ≥ suma aguas abajo → ${f(v.id, 0)} ${okB ? '≥' : '<'} ${cs.map(x => f(x, 0)).join(' + ')} = ${f(sum, 0)}.`])}`;
  }},
circuitos: {f: [{k:'a', l:'Superficie de la vivienda', v:'68', u:'m²'}, {k:'h', l:'¿Horno o cocina eléctrica?', t:'sel', o:[['0','No'],['1','Sí']], v:'0'}],
  run(v) {
    if (bad(v.a)) return need;
    const base = v.a < 30 ? 2 : 3, n = base + (+v.h), dif = n >= 2 ? Math.max(2, Math.ceil(n / 3)) : 1;
    const ls = v.a < 30 ? ['Iluminación', 'Enchufes con cocina y lavadero (≥ 16 A)'] : ['Iluminación', 'Enchufes generales', 'Enchufes de cocina y lavadero (≥ 16 A)'];
    if (+v.h) ls.push('Horno o cocina eléctrica (≥ 16 A, según su potencia)');
    return `<div class="kpis">${kpi('Circuitos mínimos', n)}${kpi('Diferenciales mínimos', dif)}</div>${verd(null, ls.map((x, i) => `C${i + 1}: ${x}`).join(' · '))}
    ${steps([`${f(v.a, 1)} m² ${v.a < 30 ? '< 30 m² → 2 circuitos' : '≥ 30 m² → 3 circuitos'} (Art. 5.2.1 b).`, ...(+v.h ? ['Horno o cocina eléctrica: circuito adicional independiente (Art. 5.2.1 e).'] : []), `Diferenciales: máximo 3 circuitos cada uno y ninguno puede cubrir toda la instalación → ${dif}.`])}`;
  }},
bano: {special: true}
};

function resolveDef(v) { return typeof v === 'string' && v[0] === '$' ? String(S.set[v.slice(1)]).replace('.', ',') : v; }
function defaults(L) { const o = {}; L.f.forEach(x => o[x.k] = x.t === 'rows' ? JSON.parse(JSON.stringify(x.v)) : resolveDef(x.v)); return o; }
function fieldHTML(id, x, val) {
  const fid = `${id}-${x.k}`;
  if (x.t === 'sel') return `<div class="fld"><label for="${fid}">${x.l}</label><div class="iw"><select id="${fid}" data-k="${x.k}">${x.o.map(o => `<option value="${o[0]}"${String(val) === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div></div>`;
  if (x.t === 'rows') return `<div class="rows" style="grid-column:1/-1" data-rows="${x.k}"></div>`;
  return `<div class="fld"><label for="${fid}">${x.l}</label><div class="iw"><input id="${fid}" data-k="${x.k}" value="${String(val).replace(/"/g, '&quot;')}" inputmode="${x.t === 'list' ? 'text' : 'decimal'}" autocomplete="off">${x.u ? `<span class="u">${x.u}</span>` : ''}</div></div>`;
}
function rowsHTML(id, rows) {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  return rows.map((r, i) => `<div class="rowed" data-ri="${i}">
   <div class="fld nm"><label for="${id}-nm${i}">Motor ${i + 1}</label><div class="iw"><input id="${id}-nm${i}" data-rk="nm" value="${esc(r.nm)}"></div></div>
   <div class="fld"><label for="${id}-in${i}">In (A)</label><div class="iw"><input id="${id}-in${i}" data-rk="in" inputmode="decimal" value="${esc(r.in)}"></div></div>
   <div class="fld"><label for="${id}-hp${i}">HP</label><div class="iw"><input id="${id}-hp${i}" data-rk="hp" inputmode="decimal" value="${esc(r.hp)}"></div></div>
   <div class="fld"><label for="${id}-fs${i}">FS</label><div class="iw"><input id="${id}-fs${i}" data-rk="fs" inputmode="decimal" value="${esc(r.fs)}"></div></div>
   <button class="xbtn" type="button" data-del="${i}" aria-label="Quitar motor ${i + 1}">×</button></div>`).join('') + `<div><button class="btn sm alt" type="button" data-add>+ Agregar motor</button></div>`;
}
function mountLab(el) {
  const id = el.dataset.lab, L = LABS[id];
  if (!L) return;
  if (L.special) { mountBath(el); return; }
  const vals = Object.assign(defaults(L), S.inp[id] || {});
  const box = $('.fields', el), res = $('.res', el);
  if (L.pre) {
    const pc = document.createElement('div'); pc.className = 'cases';
    pc.innerHTML = `<span>Casos de nuestras pisciculturas:</span>${L.pre.map((p, i) => `<button class="pchip" type="button" data-pre-i="${i}">${p.l}</button>`).join('')}<p class="small muted" data-pnote hidden></p>`;
    el.insertBefore(pc, $('.g', el));
    pc.addEventListener('click', e => {
      const b = e.target.closest('[data-pre-i]'); if (!b) return;
      const p = L.pre[+b.dataset.preI];
      Object.assign(vals, defaults(L), JSON.parse(JSON.stringify(p.v)));
      Object.keys(p.v).forEach(k => vals[k] = resolveDef(vals[k]));
      const nt = $('[data-pnote]', pc); nt.textContent = p.n; nt.hidden = false;
      draw(); calc(); store();
    });
  }
  function draw() { box.innerHTML = L.f.map(x => fieldHTML(id, x, vals[x.k])).join(''); const rw = $('[data-rows]', box); if (rw) rw.innerHTML = rowsHTML(id, vals[rw.dataset.rows]); mark(); }
  function mark() { const d = defaults(L); L.f.forEach(x => { const i = $(`[data-k="${x.k}"]`, box); if (i && x.t !== 'sel') i.closest('.fld').classList.toggle('chg', String(vals[x.k]) !== String(d[x.k])); }); }
  function calc() {
    const pv = {}; L.f.forEach(x => pv[x.k] = x.t === 'sel' || x.t === 'list' || x.t === 'rows' ? vals[x.k] : pn(vals[x.k]));
    try { res.innerHTML = L.run(pv); } catch (err) { res.innerHTML = need; }
  }
  function store() { S.inp[id] = vals; save(); }
  box.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.k) { vals[t.dataset.k] = t.value; }
    else if (t.dataset.rk) { const ri = +t.closest('[data-ri]').dataset.ri; vals.rows[ri][t.dataset.rk] = t.value; }
    mark(); calc(); store();
  });
  box.addEventListener('change', e => {
    const t = e.target; if (t.tagName !== 'SELECT') return;
    const sw = L.f.find(x => x.sw === t.dataset.k);
    if (sw) {
      const pairs = {fa: ['V1', 'V3'], amb: ['ulS', 'ulM']}[t.dataset.k];
      const nv = String(S.set[pairs[(t.value === '3' || t.value === 'm') ? 1 : 0]]).replace('.', ',');
      const ov = pn(vals[sw.k]);
      if (pairs.some(p => S.set[p] === ov)) { vals[sw.k] = nv; const inp = $(`[data-k="${sw.k}"]`, box); if (inp) inp.value = nv; }
    }
    mark(); calc(); store();
  });
  box.addEventListener('click', e => {
    if (e.target.closest('[data-add]')) { vals.rows.push({nm: 'Motor ' + (vals.rows.length + 1), in: '', hp: '', fs: '1'}); draw(); calc(); store(); }
    const d = e.target.closest('[data-del]'); if (d) { vals.rows.splice(+d.dataset.del, 1); draw(); calc(); store(); }
  });
  $('[data-reset]', el).addEventListener('click', () => { Object.assign(vals, defaults(L)); delete S.inp[id]; save(); draw(); calc(); });
  el._refresh = (old) => { L.f.forEach(x => { if (typeof x.v === 'string' && x.v[0] === '$') { const k = x.v.slice(1); if (pn(vals[x.k]) === old[k]) vals[x.k] = String(S.set[k]).replace('.', ','); } }); draw(); calc(); };
  draw(); calc();
}

/* ---------------- bathroom simulator ---------------- */
function mountBath(el) {
  const st = Object.assign({x: 2.75, y: 0.62, h: 1.1, techo: '2,4', lav: '0,85'}, S.inp.bano || {});
  const W = 4, Hh = 3, sc = 100, ox = 20, oy = 20;
  const tub = [0, 0, 1.7, 0.75], lv = [2.45, 0, 3.05, 0.45];
  const box = $('.fields', el), res = $('.res', el);
  box.parentElement.parentElement.className = 'bathwrap';
  box.innerHTML = `<div style="grid-column:1/-1"><svg id="bathsvg" viewBox="0 0 ${W * sc + ox * 2} ${Hh * sc + oy * 2 + 26}" role="img" aria-label="Planta del baño con volúmenes"></svg>
   <div class="range"><label for="bano-h"><b>Altura del punto: <span id="bano-hv"></span> m</b></label><input type="range" id="bano-h" min="0" max="3" step="0.05" value="${st.h}"></div>
   <div class="fields" style="margin-top:10px"><div class="fld"><label for="bano-techo">Altura del cielo</label><div class="iw"><input id="bano-techo" inputmode="decimal" value="${st.techo}"><span class="u">m</span></div></div>
   <div class="fld"><label for="bano-lav">Altura del lavamanos</label><div class="iw"><input id="bano-lav" inputmode="decimal" value="${st.lav}"><span class="u">m</span></div></div></div>
   <div class="pchips" style="margin-top:12px">
    <button class="pchip" type="button" data-pre="2.75,0.62,1.1">Enchufe junto al lavamanos</button>
    <button class="pchip" type="button" data-pre="0.85,0.4,2">Sobre la tina</button>
    <button class="pchip" type="button" data-pre="2.1,0.5,1.2">A 40 cm de la tina</button>
    <button class="pchip" type="button" data-pre="3.8,2.7,1.2">Junto a la puerta</button>
    <button class="pchip" type="button" data-pre="0.85,0.4,2.35">Cerca del cielo, sobre la tina</button></div></div>`;
  const svg = $('#bathsvg', el);
  const X = m => ox + m * sc, Y = m => oy + m * sc;
  const rr = (r, e, fill, op = 1) => { const x0 = Math.max(0, r[0] - e), y0 = Math.max(0, r[1] - e), x1 = Math.min(W, r[2] + e), y1 = Math.min(Hh, r[3] + e); return `<rect x="${X(x0)}" y="${Y(y0)}" width="${(x1 - x0) * sc}" height="${(y1 - y0) * sc}" rx="${e ? 14 : 4}" fill="${fill}" opacity="${op}"/>`; };
  const base = `<rect x="${X(0)}" y="${Y(0)}" width="${W * sc}" height="${Hh * sc}" fill="#f4f5f7"/>` +
    rr(tub, 3.0, '#4f8fe0', .55) + rr(lv, 2.7, '#4f8fe0', .55) + rr(tub, .6, '#3fae5a', .85) + rr(lv, .3, '#3fae5a', .85) + rr(tub, 0, '#f0a63a') +
    `<rect x="${X(.08)}" y="${Y(.08)}" width="${1.54 * sc}" height="${.59 * sc}" rx="24" fill="#d9534f"/>` +
    `<rect x="${X(lv[0])}" y="${Y(0)}" width="${.6 * sc}" height="${.45 * sc}" rx="12" fill="#fff" stroke="#3e4a5c" stroke-width="2"/>` +
    `<text x="${X(.85)}" y="${Y(.42)}" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" font-family="Barlow">Tina · vol. 0 y 1</text>` +
    `<text x="${X(2.75)}" y="${Y(.28)}" fill="#3e4a5c" font-size="11" font-weight="700" text-anchor="middle" font-family="Barlow">Lavamanos</text>` +
    `<text x="${X(1)}" y="${Y(1.15)}" fill="#fff" font-size="13" font-weight="800" text-anchor="middle" font-family="Barlow">Vol. 2</text>` +
    `<text x="${X(2.6)}" y="${Y(2.3)}" fill="#14325f" font-size="15" font-weight="800" text-anchor="middle" font-family="Barlow">Vol. 3</text>` +
    `<rect x="${X(0)}" y="${Y(0)}" width="${W * sc}" height="${Hh * sc}" fill="none" stroke="#3e4a5c" stroke-width="4"/>` +
    `<rect x="${X(3.3)}" y="${Y(3) - 3}" width="${.6 * sc}" height="6" fill="#f4f5f7"/><text x="${X(3.6)}" y="${Y(3) + 20}" fill="#5a6270" font-size="12" text-anchor="middle" font-family="Barlow">Puerta</text>` +
    `<text x="${X(0)}" y="${Y(3) + 20}" fill="#5a6270" font-size="12" font-family="Barlow">Planta de ejemplo 4,0 × 3,0 m · tina 1,70 × 0,75 m</text>`;
  const dist = (p, r) => { const dx = Math.max(r[0] - p[0], 0, p[0] - r[2]), dy = Math.max(r[1] - p[1], 0, p[1] - r[3]); return Math.hypot(dx, dy); };
  const ALLOW = {
   0: [['n','Enchufes e interruptores'],['n','Luminarias de 220 V'],['c','Solo aparatos fijos aptos para el volumen 0 (IPX7), en muy baja tensión']],
   1: [['n','Enchufes de 220 V'],['c','Interruptores solo de muy baja tensión (12 V CA / 30 V CC)'],['c','Luminarias solo en muy baja tensión, con la fuente fuera de los volúmenes 0, 1 y 2'],['c','Calentadores, bombas de ducha e hidromasaje con diferencial ≤ 10 mA']],
   2: [['n','Enchufes de 220 V (salvo bloques para afeitadora certificados)'],['c','Interruptores solo de muy baja tensión'],['y','Luminarias, ventiladores y calefactores aptos, con diferencial ≤ 30 mA'],['c','Lo permitido en el volumen 1']],
   3: [['y','Enchufes e interruptores con diferencial ≤ 30 mA (o transformador de aislamiento o muy baja tensión)'],['y','Luminarias y demás equipos con diferencial ≤ 30 mA']],
   9: [['y','Instalación normal del RIC 10: enchufes e interruptores con diferencial ≤ 30 mA']]
  };
  const IPS = {0: 'IPX7', 1: 'IPX4', 2: 'IPX4', 3: 'Sin mínimo general (IPX5 en baños comunes)', 9: '—'};
  function classify() {
    const p = [st.x, st.y], h = +st.h, T = Math.min(3, pn(st.techo) || 2.4), lh = pn(st.lav) || .85;
    const dT = dist(p, tub), dL = dist(p, lv);
    if (h > T) return [9, 'Sobre el cielo'];
    if (dT === 0) { if (h <= .5) return [0, 'Dentro de la tina']; if (h <= 2.25) return [1, 'Sobre la tina, bajo 2,25 m']; return [2, 'Sobre 2,25 m encima de la tina']; }
    if (dT <= .6) return h <= 2.25 ? [2, `A ${f(dT)} m de la tina (≤ 0,6 m)`] : [3, 'Sobre 2,25 m encima del volumen 2'];
    if (dL <= .3 && h <= lh + .3) return [2, `A ${f(dL)} m del lavamanos (≤ 0,3 m) y bajo ${f(lh + .3)} m`];
    if ((dT <= 3 || dL <= 2.7) && h <= 2.25) return [3, `A ${f(dT)} m de la tina: dentro de 2,4 m del volumen 2`];
    return [9, 'Fuera de los volúmenes'];
  }
  function draw() {
    const [vol, why] = classify(), col = {0: '#d9534f', 1: '#f0a63a', 2: '#3fae5a', 3: '#4f8fe0', 9: '#8a929c'}[vol];
    svg.innerHTML = base + `<circle cx="${X(st.x)}" cy="${Y(st.y)}" r="16" fill="${col}" opacity=".3"/><circle cx="${X(st.x)}" cy="${Y(st.y)}" r="9" fill="#15181d" stroke="#fff" stroke-width="3"/>`;
    $('#bano-hv', el).textContent = f(+st.h);
    const nm = vol === 9 ? 'Fuera de volúmenes' : 'Volumen ' + vol;
    res.innerHTML = `<div class="kpis">${kpi('Clasificación', nm)}${kpi('IP mínimo', vol === 3 ? '—' : IPS[vol])}</div>${verd(null, why + ` · punto en x = ${f(st.x)} m, y = ${f(st.y)} m, h = ${f(+st.h)} m.`)}
     <ul class="allow">${ALLOW[vol].map(a => `<li><i class="${a[0]}">${a[0] === 'y' ? '✓' : a[0] === 'n' ? '✕' : '!'}</i><span>${a[1]}</span></li>`).join('')}</ul>
     ${vol === 3 ? '<p class="small muted" style="margin:0">IPX5 solo se exige en baños comunes donde se limpia con chorro de agua.</p>' : ''}
     <p class="small muted" style="margin:0">Recuerda la conexión equipotencial local de todas las partes metálicas (Art. 6.4.2.2). Las mamparas no separan volúmenes.</p>`;
    S.inp.bano = st; save();
  }
  function pt(e) { const b = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal; const x = (e.clientX - b.left) / b.width * vb.width, y = (e.clientY - b.top) / b.height * vb.height; st.x = Math.min(W, Math.max(0, (x - ox) / sc)); st.y = Math.min(Hh, Math.max(0, (y - oy) / sc)); draw(); }
  let drag = false;
  svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); pt(e); });
  svg.addEventListener('pointermove', e => { if (drag) pt(e); });
  svg.addEventListener('pointerup', () => drag = false);
  $('#bano-h', el).addEventListener('input', e => { st.h = +e.target.value; draw(); });
  $('#bano-techo', el).addEventListener('input', e => { st.techo = e.target.value; draw(); });
  $('#bano-lav', el).addEventListener('input', e => { st.lav = e.target.value; draw(); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-pre]'); if (!b) return; const [x, y, h] = b.dataset.pre.split(',').map(Number); Object.assign(st, {x, y, h}); $('#bano-h', el).value = h; draw(); });
  $('[data-reset]', el).addEventListener('click', () => { Object.assign(st, {x: 2.75, y: .62, h: 1.1, techo: '2,4', lav: '0,85'}); $('#bano-h', el).value = 1.1; $('#bano-techo', el).value = '2,4'; $('#bano-lav', el).value = '0,85'; draw(); });
  draw();
}

/* ---------------- practice generator ---------------- */
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const GEN = {
 demanda: ['Demanda', () => { const p = rnd(40, 300) / 10, a = p <= 3 ? p : 3 + (p - 3) * .35; return {t: `Una casa tiene <b>${f(p, 1)} kW</b> de alumbrado instalado. ¿Cuál es la demanda para dimensionar el alimentador?`, a, u: 'kW', tol: .02, s: `3 × 1 + (${f(p, 1)} − 3) × 0,35 = <b>${f(a, 2)} kW</b> (tabla N°3.1).`}; }],
 caida: ['Caída de tensión', () => { const L = rnd(10, 60), I = rnd(10, 40), s = pick([2.5, 4, 6, 10, 16]), V = S.set.V1, r = S.set.rho, a = 2 * L * I * r / s / V * 100; return {t: `Circuito monofásico de ${f(V, 0)} V, <b>${L} m</b>, <b>${I} A</b>, cobre de <b>${f(s, 1)} mm²</b> (ρ = ${fs(r)}). ¿Qué caída de tensión tiene, en %?`, a, u: '%', tol: .05, s: `2 × ${L} × ${I} × ${fs(r)} / ${f(s, 1)} = ${f(a * V / 100, 2)} V → ${f(a * V / 100, 2)} / ${f(V, 0)} × 100 = <b>${f(a, 2)} %</b>.`}; }],
 tt: ['Esquema TT', () => { const ia = pick([10, 30, 100, 300]), m = Math.random() < .5, ul = m ? S.set.ulM : S.set.ulS, a = ul / (ia / 1000); return {t: `Esquema TT en un lugar <b>${m ? 'mojado' : 'seco'}</b>, con diferencial de <b>${ia} mA</b>. ¿Cuál es la R<sub>A</sub> máxima?`, a, u: 'Ω', tol: a * .01, s: `R<sub>A</sub> ≤ U<sub>L</sub> / I<sub>a</sub> = ${f(ul, 0)} / ${f(ia / 1000, 3)} = <b>${f(a, 1)} Ω</b>.`}; }],
 centros: ['Centros por circuito', () => { const In = pick([10, 16, 20]), l = Math.random() < .5, w = l ? S.set.wLuz : S.set.wEnch, P = S.set.carga / 100 * In * S.set.V1, a = cap(P / w); return {t: `¿Cuántos <b>${l ? 'centros de iluminación' : 'enchufes'}</b> caben como máximo en un circuito de <b>${In} A</b>?`, a, u: l ? 'centros' : 'enchufes', tol: 0, s: `${f(S.set.carga, 0)} % × ${In} × ${f(S.set.V1, 0)} = ${f(P, 0)} W → ${f(P, 0)} / ${f(w, 0)} = ${f(P / w, 2)} → <b>${a}</b>.`}; }],
 enchufes: ['Enchufes por recinto', () => { const A = rnd(25, 70) / 10, B = rnd(25, 60) / 10, per = 2 * (A + B), a = Math.ceil(per / 8 - 1e-9); return {t: `Un dormitorio mide <b>${f(A, 1)} × ${f(B, 1)} m</b>. ¿Cuántos enchufes dobles o triples exige como mínimo?`, a, u: 'enchufes', tol: 0, s: `Perímetro ${f(per, 1)} m; 1 cada 8 m o fracción: ${f(per / 8, 2)} → <b>${a}</b>.`}; }],
 recintos: ['Recintos de empalmes', () => { const p = rnd(5, 30), a = Math.ceil(p / 6); return {t: `Un edificio tiene <b>${p} pisos</b>. ¿Cuántos recintos de empalmes concentrados necesita como mínimo?`, a, u: 'recintos', tol: 0, s: `Un recinto cada 6 pisos o fracción: ${p} / 6 = ${f(p / 6, 2)} → <b>${a}</b>.`}; }],
 motores: ['Grupo de motores', () => { const ms = [rnd(40, 250) / 10, rnd(30, 150) / 10, rnd(20, 120) / 10], mx = Math.max(...ms), a = 1.25 * mx + ms.reduce((x, y) => x + y, 0) - mx; return {t: `Tres motores en régimen permanente de <b>${ms.map(x => f(x, 1)).join(' A, ')} A</b>. ¿Qué corriente mínima debe soportar el alimentador del grupo?`, a, u: 'A', tol: .05, s: `1,25 × ${f(mx, 1)} + ${ms.filter((x, i) => i !== ms.indexOf(mx)).map(x => f(x, 1)).join(' + ')} = <b>${f(a, 2)} A</b>.`}; }],
 rele: ['Relé térmico', () => { const In = rnd(30, 300) / 10, fs1 = pick([1, 1.15]), k = fs1 >= 1.15 ? 1.25 : 1.15, a = k * In; return {t: `Motor de 4 HP, In = <b>${f(In, 1)} A</b>, factor de servicio <b>${f(fs1, 2)}</b>. ¿A cuánto se regula como máximo el relé de sobrecarga?`, a, u: 'A', tol: .05, s: `FS ${fs1 >= 1.15 ? '≥ 1,15 → 1,25' : '< 1,15 → 1,15'} × ${f(In, 1)} = <b>${f(a, 2)} A</b> (Art. 5.6.1.2).`}; }],
 pica: ['Puesta a tierra', () => { const r = rnd(20, 300), L = pick([1.5, 2.4, 3]), a = r / L; return {t: `Terreno de <b>${r} Ω·m</b> y pica vertical de <b>${f(L, 1)} m</b>. ¿Qué resistencia estimada da la tabla N°6.4?`, a, u: 'Ω', tol: a * .01, s: `R = ρ / L = ${r} / ${f(L, 1)} = <b>${f(a, 2)} Ω</b>.`}; }],
 gabinete: ['Reserva del tablero', () => { const n = rnd(4, 30), a = Math.ceil(n * 1.25 - 1e-9); return {t: `Un tablero nuevo ocupa <b>${n} módulos</b> de alumbrado. ¿Cuántos módulos mínimos debe tener con la reserva exigida?`, a, u: 'módulos', tol: 0, s: `${n} × 1,25 = ${f(n * 1.25, 2)} → <b>${a}</b> (Art. 6.1.16.3).`}; }],
};
function mountPractice(el) {
  let topic = '', cur = null;
  const home = !!el.dataset.home;
  el.innerHTML = (home ? '' : `<div class="pchips">${[['', 'Todos'], ...Object.entries(GEN).map(([k, g]) => [k, g[0]])].map(([k, l]) => `<button class="pchip${k === '' ? ' on' : ''}" type="button" data-t="${k}">${l}</button>`).join('')}</div>`) +
   `<div class="pq"><div class="pt"></div><div class="ans"><div class="iw"><input inputmode="decimal" aria-label="Tu respuesta" autocomplete="off"><span class="u"></span></div><button class="btn" type="button" data-chk>Comprobar</button><button class="btn alt" type="button" data-new>Otro ejercicio</button></div><div class="pfb"></div><p class="small muted" style="margin:12px 0 0" data-stat></p></div>`;
  const inp = $('input', el);
  function next() {
    const ks = topic ? [topic] : Object.keys(GEN);
    cur = GEN[pick(ks)][1]();
    $('.pt', el).innerHTML = cur.t; $('.ans .u', el).textContent = cur.u.replace(/s$/, '(s)'); inp.value = ''; $('.pfb', el).innerHTML = ''; cur.done = false;
    stat();
  }
  function stat() { $('[data-stat]', el).textContent = S.prac.n ? `Llevas ${S.prac.ok} de ${S.prac.n} correctos en la práctica.` : ''; }
  function check() {
    if (!cur) return;
    const x = pn(inp.value);
    if (!isFinite(x)) { $('.pfb', el).innerHTML = verd(null, 'Escribe un número (puedes usar coma decimal).'); return; }
    const ok = Math.abs(x - cur.a) <= Math.max(cur.tol, 1e-9);
    if (!cur.done) { S.prac.n++; if (ok) S.prac.ok++; save(); if (ok) addXP(5, null, '· ¡Correcto!'); cur.done = true; }
    $('.pfb', el).innerHTML = verd(ok, ok ? '¡Correcto!' : `La respuesta es ${f(cur.a, 2)} ${Math.abs(cur.a - 1) < 1e-9 ? cur.u.replace(/s$/, '') : cur.u}.`) + `<p style="margin:10px 0 0">${cur.s}</p>`;
    stat();
  }
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-t]');
    if (t) { topic = t.dataset.t; $$('[data-t]', el).forEach(b => b.classList.toggle('on', b === t)); next(); }
    if (e.target.closest('[data-chk]')) check();
    if (e.target.closest('[data-new]')) next();
  });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  next();
}

/* ---------------- review ---------------- */
let rf = '';
function filterVals() {
  const q = $('#rsearch').value.trim().toLowerCase();
  $$('#vals .vc').forEach(c => { c.hidden = (rf && c.dataset.r !== rf) || (q && !c.textContent.toLowerCase().includes(q)); });
}
$('#rsearch').addEventListener('input', filterVals);
$('#v-repaso').addEventListener('click', e => {
  const c = e.target.closest('[data-rf]');
  if (c) { rf = c.dataset.rf; $$('[data-rf]').forEach(b => b.classList.toggle('on', b === c)); filterVals(); }
  const v = e.target.closest('.vc'); if (v) v.classList.toggle('show');
});
$('#memo').addEventListener('change', e => { $('#vals').classList.toggle('memo', e.target.checked); $$('#vals .vc').forEach(c => c.classList.remove('show')); });

/* ---------------- settings ---------------- */
function paintSets() { $$('[data-set]').forEach(i => i.value = String(S.set[i.dataset.set]).replace('.', ',')); $('#set-name').value = S.name; }
$('#v-ajustes').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'set-name') { S.name = t.value.trim().slice(0, 40); save(); paintStatus(); return; }
  if (!t.dataset.set) return;
  const x = pn(t.value); if (!isFinite(x) || x <= 0) return;
  const old = Object.assign({}, S.set); S.set[t.dataset.set] = x; save();
  $$('.lab').forEach(l => l._refresh?.(old));
});
$('#setdef').addEventListener('click', () => { const old = Object.assign({}, S.set); S.set = Object.assign({}, DEF); save(); paintSets(); $$('.lab').forEach(l => l._refresh?.(old)); toast('Valores del reglamento restaurados'); });
$('#resetall').addEventListener('click', () => { const d = $('#dlg'); if (d.showModal) d.showModal(); });
$('#dlgno').addEventListener('click', () => $('#dlg').close());
$('#dlgok').addEventListener('click', () => { try { localStorage.removeItem(K); } catch (e) {} location.hash = 'inicio'; location.reload(); });

/* ---------------- boot ---------------- */
function start() {
  $$('.q').forEach(paintQ);
  $$('.lab').forEach(l => { try { mountLab(l); } catch (err) { $('.res', l).innerHTML = need; } });
  $$('.practice').forEach(mountPractice);
  paintSets(); paintRank(); paintStatus(); route();
}
start();
}
