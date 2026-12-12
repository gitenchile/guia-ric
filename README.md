# Guía ilustrada del RIC

Sitio de estudio interactivo de los Pliegos Técnicos Normativos **RIC N°01 a N°11** (DS N°8/2019, SEC Chile), pensado para los técnicos de mantención de agua dulce de Salmones Antártica. Se integrará después al Hub Agua Dulce.

## Cómo verlo

Abre `site/index.html` en un navegador. Es una sola página estática (HTML + CSS + JS sin dependencias, salvo Google Fonts) y las fotos están en `site/img/`. El avance del usuario se guarda en `localStorage` del navegador.

## Qué contiene

- **11 capítulos**, uno por pliego: reglas con su artículo, diagramas SVG, recuadros "¿Por qué existe esta regla?", trampas de examen y resumen de bolsillo.
- **19 laboratorios de cálculo** con valores editables (aceptan coma decimal): demanda y alimentador, capacidad corregida de conductores, ducto, esquema TT, electrodo de tierra, medición al 62 %, sala de motores, grupos de emergencia, respaldo con generadores, centros por circuito, enchufes por recinto, coordinación de diferenciales, volúmenes del baño, etc.
- **85 preguntas**: 6–7 por capítulo y un simulacro de 15. Además, una práctica numérica que genera ejercicios al azar.
- **Casos reales** de Los Tambores y Rupanquito como botones dentro de los laboratorios.
- **Hoja maestra** de 30 valores y **Ajustes** para cambiar tensión, resistividad, % de carga, etc.
- Progreso con XP, niveles y un "tablero" cuyos automáticos se energizan al dominar cada capítulo.

## Estructura

```
site/                 Sitio publicado (generado)
  index.html
  img/                Fotos (versión grande y -s pequeña)
build/                Fuente del sitio
  build.py            Arma site/index.html
  content.py          Texto de los capítulos, preguntas y hoja maestra
  app.js              Lógica: laboratorios, quiz, práctica, progreso
  style.css           Estilos
  figs.json           Diagramas SVG
fuentes/pliegos-ric/  PDFs oficiales de los pliegos y su texto extraído
REVISION_IA.md        Instrucciones para revisión por otras IA
```

Para regenerar el sitio después de editar `build/`:

```
python3 build/build.py
```

## Fuentes

- Pliegos RIC N°01 a N°08, N°10 y N°11 descargados en diciembre de 2026 (en `fuentes/pliegos-ric/`).
- **RIC N°09**: no se consiguió el PDF; su contenido se tomó de una reproducción del texto y debe contrastarse con la versión oficial de la SEC.
- La estructura y el estilo se inspiran en un manual de preparación para el examen SEC que no se incluye en el repositorio. Varios valores de ese manual se corrigieron contra los pliegos (ver `REVISION_IA.md`).

## Supuestos en los casos reales

| Caso | Dato real | Supuesto |
|---|---|---|
| TB · 4 bombas de ozono | Grundfos MMG160L 18,5 kW, 32,5 A (400 V Δ), cos φ 0,89 | Factor de servicio 1,0 |
| TB · gabinete UV UltraAqua | ~72 kW, 3×400 V, 30 m de cable | cos φ 0,95, método B1 |
| RP · 8 bombas de bocatoma | 12 KSB ETA 250/29 + 9 Vogt NF 690 FRS, 40 HP (30 kW) | In ≈ 58 A estimada; las 8 en un mismo alimentador |
| RP · respaldo | 2 CAT 500 kVA prime + 2 Mercedes 215 kVA | fp 0,8; todos en la misma barra; η motores 93 % |
| RP · 2 VSA | 30 m³/h c/u, 0,65 kW por m³ | cos φ 0,85, 50 m, método B1 |
| RP · sala UV | Alzas de temperatura informadas por el proveedor | 40 °C, 16 mm², 60 A (ejemplo) |

Material de estudio. Para proyectos y trámites TE1 rige siempre el texto oficial publicado en sec.cl.
