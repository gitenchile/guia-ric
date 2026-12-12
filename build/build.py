# -*- coding: utf-8 -*-
import json, html, re, os
BASE = os.path.dirname(os.path.abspath(__file__))
import sys
sys.path.insert(0, BASE)
from content import CHAPTERS, SIM, REVIEW

FIGS = json.load(open(os.path.join(BASE, "figs.json")))
CSS = open(os.path.join(BASE, "style.css")).read()
JS = open(os.path.join(BASE, "app.js")).read()

ORDER = {
 "ric-01": "intro fig rules h2b fig2 table why trap",
 "ric-02": "intro fig rules h2b table h2c fig2 extra why trap",
 "ric-03": "intro fig rules h2b extra table extra2 why trap",
 "ric-04": "intro fig rules h2b extra table extra2 h2c fig2 extra3 why trap",
 "ric-05": "intro fig table rules fig2 h2b extra why trap",
 "ric-06": "intro fig rules h2b table extra h2c fig2 extra2 why trap",
 "ric-07": "intro fig rules h2b table why trap",
 "ric-08": "intro fig table rules h2b table2 why trap",
 "ric-09": "intro fig rules why trap note",
 "ric-10": "intro fig rules h2b table why trap",
 "ric-11": "intro table rules why trap",
}
H2C = {"ric-02": "Espacios de trabajo frente al tablero", "ric-04": "Canalización subterránea", "ric-06": "Medir en terreno"}

LABINFO = {
 "recintos": ("¿Cuántos recintos de empalmes necesita el edificio?", "Escribe la cantidad de pisos y mira cómo se reparten los recintos (un recinto cada 6 pisos o fracción)."),
 "empalme": ("¿El empalme que pides es válido?", "Compara la capacidad del empalme con la potencia instalada declarada y revisa la distancia del medidor."),
 "gabinete": ("Dimensiona tu tablero", "Ingresa los módulos que vas a ocupar por servicio y los circuitos. Te dice el gabinete mínimo con 25 % de reserva y si necesitas general o tablero general."),
 "espacio": ("Espacio de trabajo frente al tablero", "Elige qué hay frente al operador y compara con lo que mediste en terreno."),
 "alimentador": ("Calcula el alimentador completo", "Demanda, corriente, protección, capacidad del conductor y caída de tensión en un solo paso. Viene cargado con el ejemplo del manual: casa de 11,4 kW a 42 m."),
 "capacidad": ("Capacidad corregida de un conductor", "Aplica los factores por cantidad de conductores (tabla N°4.6) y temperatura (tabla N°4.7) a la tabla N°4.4."),
 "ducto": ("¿Qué ducto necesito?", "Busca el ducto nominal en las tablas N°4.17 y N°4.19, y verifica la ocupación con el diámetro interior real de tu tubería."),
 "tt": ("Verificador de esquema TT", "Comprueba si tu puesta a tierra y tu protección cumplen R<sub>A</sub> × I<sub>a</sub> ≤ U<sub>L</sub>."),
 "electrodo": ("Estima la resistencia del electrodo", "Fórmulas de la tabla N°6.4 con la resistividad de tu terreno."),
 "medicion62": ("Asistente de medición al 62 %", "Calcula dónde clavar los electrodos y valida tus tres lecturas del telurímetro."),
 "motores": ("Sala de motores", "Agrega o quita motores con sus datos de placa. Calcula conductores, ajuste del relé térmico, protecciones exigidas y el alimentador del grupo. Viene cargado con el ejemplo de la sala de bombas."),
 "grupos": ("Clasifica tu sistema de emergencia", "Indica cuánto corte tolera la carga y el tipo de edificio para obtener el grupo y las autonomías."),
 "respaldo": ("¿Alcanzan los generadores de respaldo?", "Compara la potencia de los grupos electrógenos con la carga conectada, con todos en servicio y sin el más grande (N − 1)."),
 "autogen": ("¿Tu sistema de autogeneración cabe en el empalme?", "Compara la potencia del inversor o generador con la capacidad del empalme."),
 "centros": ("Centros por circuito al 90 %", "Cuántos centros de iluminación o enchufes caben en un circuito, con tus propias potencias si las conoces."),
 "enchufes": ("Enchufes y centros mínimos por recinto", "Ingresa las medidas del recinto para obtener la dotación mínima exigida."),
 "diferencial": ("Revisa la coordinación de un diferencial", "Ingresa el automático aguas arriba, el diferencial y los automáticos que cuelgan de él (separados por coma o espacio)."),
 "circuitos": ("Circuitos mínimos de una vivienda", "Según la superficie y si tiene horno o cocina eléctrica."),
 "bano": ("Simulador de volúmenes del baño", "Toca o arrastra el punto sobre la planta y ajusta la altura. Verás en qué volumen queda y qué se puede instalar ahí."),
}

e = html.escape

def fig(key, cap):
    return f'<figure class="plate">{FIGS[key]}<figcaption>{cap}</figcaption></figure>'

def rules(items):
    lis = "".join(f'<li>{t}<span class="art">{"Art. " if not a.startswith(("RIC","Tabla")) else ""}{a}</span></li>' for t, a in items)
    return f'<ul class="rules">{lis}</ul>'

def table(spec, stack=True):
    cap, head, rows = spec
    th = "".join(f"<th>{h}</th>" for h in head)
    trs = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    cls = ' class="stack"' if stack else ""
    return f'<div class="tw"><table{cls} aria-label="{e(cap)}"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table></div>'

def why(spec):
    t, body, a = spec
    return f'<div class="why"><h4>{t}</h4><p>{body} <span class="art">{"Art. " if not a.startswith(("RIC","Tabla")) else ""}{a}</span></p></div>'

def trap(spec):
    t, body = spec
    return f'<div class="trap"><h4>Trampa de examen: {t}</h4><p>{body}</p></div>'

def quiz(qid, items, start=1):
    out = []
    for i, (q, opts, c, exp) in enumerate(items):
        bt = "".join(f'<button class="opt" type="button" data-i="{j}">{o}</button>' for j, o in enumerate(opts))
        out.append(f'<div class="q" data-q="{qid}:{i}" data-c="{c}"><div class="qt"><span class="qn">{start+i}.</span>{q}</div><div class="opts">{bt}</div><div class="exp">{exp}</div></div>')
    return '<div class="quiz">' + "".join(out) + "</div>"

def lab(k):
    t, intro = LABINFO[k]
    return (f'<div class="lab" data-lab="{k}"><h3>{t}</h3><p class="intro">{intro}</p>'
            f'<div class="g"><div><div class="fields"></div><div class="labtools"><button class="btn sm alt" type="button" data-reset>Restablecer valores</button></div></div>'
            f'<div class="res" aria-live="polite"><p class="muted">Cargando calculadora…</p></div></div></div>')

def chapter(i, c):
    cid = c["id"]
    parts = []
    for key in ORDER[cid].split():
        if key == "intro": parts.append(c["intro"])
        elif key == "fig" and c.get("fig"): parts.append(fig(*c["fig"]))
        elif key == "fig2" and c.get("fig2"): parts.append(fig(*c["fig2"]))
        elif key == "rules": parts.append(rules(c["rules"]))
        elif key == "h2b": parts.append(f'<h3>{c["h2b"]}</h3>')
        elif key == "h2c": parts.append(f'<h3>{H2C[cid]}</h3>')
        elif key in ("extra", "extra2", "extra3"): parts.append(c.get(key, ""))
        elif key == "table": parts.append(table(c["table"]))
        elif key == "table2": parts.append(table(c["table2"]))
        elif key == "why": parts.append(why(c["why"]))
        elif key == "trap": parts.append(trap(c["trap"]))
        elif key == "note": parts.append(f'<p class="small muted">{c["note"]}</p>')
    nl = len(c["labs"])
    prev = CHAPTERS[i-1]["id"] if i > 0 else "inicio"
    prevt = CHAPTERS[i-1]["n"] if i > 0 else "Inicio"
    nxt = CHAPTERS[i+1]["id"] if i < len(CHAPTERS)-1 else "simulacro"
    nxtt = CHAPTERS[i+1]["n"] + " · " + CHAPTERS[i+1]["t"] if i < len(CHAPTERS)-1 else "Simulacro SEC"
    pocket = "".join(f"<li>{p}</li>" for p in c["pocket"])
    return f'''
<section class="view" id="v-{cid}" data-chap="{cid}" hidden>
 <div class="chero"><img src="img/{c["img"]}.jpg" srcset="img/{c["img"]}-s.jpg 720w, img/{c["img"]}.jpg 1600w" sizes="100vw" alt="" style="object-position:{c["pos"]}" loading="lazy">
  <div class="band"><div class="wrap"><div class="k">{c["n"]} · Pliego técnico normativo</div><h1>{c["t"]}</h1><p>{c["s"]}</p>
  <div class="chips"><span>≈ {c["min"]} min de lectura</span><span>{nl} {"laboratorio" if nl==1 else "laboratorios"}</span><span>{len(c["quiz"])} preguntas</span><span class="cst" data-st="{cid}">Pendiente</span></div></div></div></div>
 <div class="band"><div class="wrap cgrid"><div class="read">{"".join(parts)}</div>
  <aside class="side"><div class="pocket"><h4>Resumen de bolsillo · {c["n"]}</h4><ol>{pocket}</ol></div>
   <div class="btns"><button class="btn sm alt" type="button" data-jump="lab">Ir al laboratorio</button><button class="btn sm alt" type="button" data-jump="quiz">Ir a las preguntas</button></div></aside></div></div>
 <div class="band labband" data-sec="lab"><div class="wrap"><div class="labhead"><h2>Laboratorio</h2><p class="muted" style="margin:0">Cambia los valores por los de tu obra; todo se recalcula al instante.</p></div>
  {"".join(lab(k) for k in c["labs"])}</div></div>
 <div class="band" data-sec="quiz"><div class="wrap"><div class="read">
  <h2>Ponte a prueba</h2><p class="muted">Cada respuesta correcta suma 10 XP. Con {-(-len(c["quiz"])*2//3)} de {len(c["quiz"])} correctas y el capítulo marcado como estudiado, se energiza su circuito en tu tablero.</p>
  {quiz(cid, c["quiz"])}
  <p style="margin-top:10px"><button class="btn sm alt" type="button" data-requiz="{cid}">Repetir preguntas</button></p>
  <div class="endchap"><button class="btn cu" type="button" data-read="{cid}">Marcar como estudiado · +20 XP</button>
   <div class="btns"><a class="btn alt sm" href="#{prev}">← {prevt}</a><a class="btn sm" href="#{nxt}">{nxtt} →</a></div></div>
 </div></div></div>
</section>'''

# ---------------------------------------------------------------- home
def breaker(c):
    short = c["t"].split(" ")[0] if c["id"] != "ric-11" else "Baños"
    short = {"ric-03":"Alimentad.","ric-04":"Conductores","ric-05":"Tensiones","ric-06":"Tierra","ric-07":"Equipos","ric-08":"Emergencia","ric-09":"Autogen.","ric-10":"Uso general","ric-01":"Empalmes","ric-02":"Tableros"}.get(c["id"], short)
    return (f'<button class="brk" type="button" data-go="{c["id"]}" data-brk="{c["id"]}" aria-label="{c["n"]} {e(c["t"])}">'
            f'<div class="body"><div class="win"></div><div class="lev"></div><div class="led"></div></div>'
            f'<span class="lb">{c["n"].replace("RIC ","")}</span><span class="lb2">{short}</span></button>')

THUMB = {"ric-03":"ric03","ric-05":"ric05","ric-10":"ric10"}
def thumb(c):
    if c["id"] in THUMB: return f'<div class="th svg">{FIGS[THUMB[c["id"]]]}</div>'
    return f'<div class="th"><img src="img/{c["img"]}-s.jpg" alt="" style="object-position:{c["pos"]}" loading="lazy"></div>'
cards = "".join(f'''<a class="cc" href="#{c["id"]}">{thumb(c)}
<div class="tx"><span class="n">{c["n"]}</span><span class="t">{c["t"]}</span><span class="s">{c["s"]}</span><span class="st" data-st="{c["id"]}">Pendiente</span></div></a>''' for c in CHAPTERS)

nq = sum(len(c["quiz"]) for c in CHAPTERS) + len(SIM)
nl = sum(len(c["labs"]) for c in CHAPTERS)

home = f'''
<section class="view" id="v-inicio">
 <div class="hero band"><div class="wrap">
  <div><p style="margin:0 0 8px;font-weight:600;opacity:.9" id="hello">Pliegos RIC N°01 a N°11 · DS N°8/2019</p>
   <h1>Guía ilustrada del RIC</h1>
   <p class="lead">Fotos de terreno, calculadoras que aceptan los valores de tu obra y preguntas tipo examen SEC. Cada capítulo que dominas energiza un circuito de tu tablero.</p>
   <div class="btns"><a class="btn white" href="#ric-01" id="cont">Empezar por RIC 01</a><a class="btn ghost" href="#simulacro">Simulacro SEC</a></div>
   <div class="hi"><div><b>{len(CHAPTERS)}</b>pliegos explicados</div><div><b>{nl}</b>laboratorios de cálculo</div><div><b>{nq}</b>preguntas + práctica sin fin</div></div>
  </div>
  <div class="ph"><img src="img/tablero.jpg" srcset="img/tablero-s.jpg 720w, img/tablero.jpg 1600w" sizes="(max-width:820px) 100vw, 55vw" alt="Tablero eléctrico con automáticos y diferenciales en riel DIN"></div>
 </div></div>
 <div class="band"><div class="wrap">
  <h2>Tu tablero de estudio</h2>
  <p class="muted" style="max-width:46em">Cada pliego es un automático. Se energiza cuando marcas el capítulo como estudiado y aciertas al menos dos tercios de sus preguntas. El general se cierra al aprobar el simulacro con 80 % o más.</p>
  <div class="board"><div class="rail">
   <button class="brk main" type="button" data-go="simulacro" data-brk="sim" aria-label="General: simulacro SEC"><div class="body"><div class="win"></div><div class="lev"></div><div class="led"></div></div><span class="lb">General</span><span class="lb2">Simulacro</span></button>
   {"".join(breaker(c) for c in CHAPTERS)}
  </div>
  <div class="boardinfo"><div><b class="disp" style="font-size:30px" id="oncount">0 de 11</b> <span class="muted">circuitos energizados</span></div>
   <div class="lamp" id="lamp"><svg viewBox="0 0 48 48" aria-hidden="true"><path class="bulb" d="M24 4a14 14 0 0 0-8 25.5V35h16v-5.5A14 14 0 0 0 24 4z"/><rect x="17" y="37" width="14" height="4" rx="1" fill="#8a929c"/><rect x="19" y="42" width="10" height="3" rx="1" fill="#8a929c"/></svg><span id="lamptx">Energiza todo para encender la luz</span></div></div>
  </div>
 </div></div>
 <div class="band" style="padding-top:0"><div class="wrap"><h2>Capítulos</h2><div class="cards">{cards}</div></div></div>
 <div class="band labband"><div class="wrap"><h2>Reto rápido</h2><p class="muted">Un ejercicio numérico distinto cada vez, con los parámetros de tus Ajustes. +5 XP por acierto.</p><div class="practice" data-home="1"></div></div></div>
</section>'''

sim = f'''
<section class="view" id="v-simulacro" hidden>
 <div class="hero band"><div class="wrap" style="grid-template-columns:minmax(0,1fr)"><div>
  <h1>Simulacro de examen SEC</h1><p class="lead">15 preguntas con resolución explicada. Apruebas con 12 correctas (80 %) y se cierra el general de tu tablero. Después, sigue con la práctica numérica sin fin.</p>
 </div></div></div>
 <div class="band"><div class="wrap"><div class="read">
  <div class="score" id="simscore"><div><b id="simn">0 / 15</b> <span class="muted">respondidas</span></div><div><b id="simok">0</b> <span class="muted">correctas</span></div><button class="btn sm alt" type="button" id="simreset">Reiniciar simulacro</button></div>
  <div style="height:16px"></div>
  {quiz("sim", SIM)}
 </div></div></div>
 <div class="band labband"><div class="wrap"><h2>Práctica sin fin</h2><p class="muted">Elige un tema. Los números cambian en cada ejercicio y usan los parámetros de tus Ajustes.</p><div class="practice"></div></div></div>
</section>'''

rv = "".join(f'<button class="vc" type="button" data-r="{r}"><span class="p">{p}</span><span class="v">{v}</span><span class="r">{r}</span></button>' for p, v, r in REVIEW)
rics = sorted(set(r for _, _, r in REVIEW))
rchips = '<button class="pchip on" type="button" data-rf="">Todos</button>' + "".join(f'<button class="pchip" type="button" data-rf="{r}">{r}</button>' for r in rics)
review = f'''
<section class="view" id="v-repaso" hidden>
 <div class="band"><div class="wrap">
  <h1>Hoja maestra</h1><p class="lead2 muted" style="max-width:40em;margin-top:10px">Los {len(REVIEW)} valores que más se preguntan. Activa el modo memoria, intenta recordar cada valor y toca la tarjeta para revelarlo.</p>
  <div class="btns" style="align-items:center;margin:14px 0"><input class="search" id="rsearch" type="search" placeholder="Buscar: diferencial, IP, 15 m…" aria-label="Buscar valor"><label class="toggle"><input type="checkbox" id="memo"> Modo memoria</label></div>
  <div class="pchips">{rchips}</div>
  <div class="vals" id="vals">{rv}</div>
 </div></div>
</section>'''

SETS = [("V1","Tensión monofásica","V"),("V3","Tensión trifásica (entre fases)","V"),("rho","Resistividad del cobre","Ω·mm²/m"),("carga","Carga máxima de un circuito","%"),
        ("wLuz","Potencia por centro de iluminación","W"),("wEnch","Potencia por enchufe","W"),("dvA","Caída máxima en alimentador","%"),("dvT","Caída máxima total","%"),
        ("ulS","Tensión de seguridad, lugar seco","V"),("ulM","Tensión de seguridad, lugar mojado","V")]
sf = "".join(f'<div class="fld"><label for="set-{k}">{l}</label><div class="iw"><input id="set-{k}" data-set="{k}" inputmode="decimal" autocomplete="off"><span class="u">{u}</span></div></div>' for k, l, u in SETS)
settings = f'''
<section class="view" id="v-ajustes" hidden>
 <div class="band"><div class="wrap"><div class="read">
  <h1>Ajustes</h1>
  <p class="lead2 muted" style="margin-top:10px">Los valores vienen con lo que indica el reglamento. Cámbialos para practicar con la realidad de tu obra (por ejemplo, 231 V medidos o un conductor de aluminio con 0,028). Las calculadoras que no hayas modificado se actualizan solas.</p>
  <h3>Tu nombre</h3>
  <div class="fld" style="max-width:320px"><label for="set-name">Para saludarte en el inicio</label><div class="iw"><input id="set-name" autocomplete="given-name" placeholder="Ej.: Juan"></div></div>
  <h3>Parámetros de cálculo</h3>
  <div class="sets">{sf}</div>
  <div class="btns" style="margin-top:16px"><button class="btn sm alt" type="button" id="setdef">Volver a los valores del reglamento</button></div>
  <h3 style="margin-top:34px">Tu progreso</h3>
  <p class="muted">El avance se guarda en este navegador y dispositivo.</p>
  <button class="btn sm" type="button" id="resetall" style="background:var(--red)">Borrar todo mi progreso</button>
 </div></div></div>
 <dialog id="dlg"><h3 style="margin-top:0">¿Borrar tu progreso?</h3><p>Se pierden tu XP, capítulos estudiados, respuestas y valores de las calculadoras. No se puede deshacer.</p><div class="btns"><button class="btn sm" type="button" id="dlgok" style="background:var(--red)">Sí, borrar</button><button class="btn sm alt" type="button" id="dlgno">Cancelar</button></div></dialog>
</section>'''

navl = ['<a href="#inicio" data-nav="inicio">Inicio</a>'] + [f'<a href="#{c["id"]}" data-nav="{c["id"]}"><span class="d" data-dot="{c["id"]}"></span>{c["n"]}</a>' for c in CHAPTERS] + \
       ['<a href="#simulacro" data-nav="simulacro">Simulacro</a>', '<a href="#repaso" data-nav="repaso">Hoja maestra</a>', '<a href="#ajustes" data-nav="ajustes">Ajustes</a>']

DATA = {"chapters": [{"id": c["id"], "n": c["n"], "t": c["t"]} for c in CHAPTERS], "sets": {k: l for k, l, _ in SETS}}

page = f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Guía ilustrada del RIC</title>
<meta name="claude:search" content="Sitio de estudio interactivo de los pliegos técnicos RIC N°01 a N°11 de la SEC de Chile para electricistas. Cada capítulo tiene fotos de terreno, reglas con su artículo, calculadoras con valores editables, resúmenes y preguntas tipo examen; el avance se muestra como un tablero eléctrico cuyos automáticos se energizan. Incluye simulacro de examen, práctica numérica sin fin y hoja maestra de valores. Similar a un curso en línea gamificado o manual técnico interactivo.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700;800&family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">
<style>{CSS}</style>
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head><body>
<header class="top"><div class="row"><a class="brand" href="#inicio"><i></i>Guía RIC</a>
 <div class="rank"><b id="lvl">Aprendiz</b><div class="xpbar"><span id="xpb" style="width:0%"></span></div><span class="xpn num" id="xpn">0 XP</span></div></div>
 <nav class="chap scroll" aria-label="Capítulos">{"".join(navl)}</nav></header>
<main>
{home}
{"".join(chapter(i, c) for i, c in enumerate(CHAPTERS))}
{sim}
{review}
{settings}
</main>
<footer class="band"><div class="wrap"><p>Material de estudio basado en los Pliegos Técnicos Normativos RIC N°01 a N°11 (DS N°8/2019, SEC). Valores verificados contra los pliegos publicados; para proyectos y trámites TE1 rige siempre el texto oficial en sec.cl.</p><p style="margin:0">Fotografías ilustrativas.</p></div></footer>
<div class="toast" id="toast" role="status"></div>
<script id="data" type="application/json">{json.dumps(DATA, ensure_ascii=False)}</script>
<script>{JS}</script>
</body></html>'''

open(os.path.join(BASE, "..", "site", "index.html"), "w").write(page)
print("ok", len(page)//1024, "KB", nq, "preguntas", nl, "labs")
