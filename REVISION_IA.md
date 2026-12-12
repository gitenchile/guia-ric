# Instrucciones para la revisión por IA

Eres revisor técnico de un sitio de estudio de la normativa eléctrica chilena (Pliegos RIC N°01 a N°11, DS N°8/2019, SEC). Lo usarán técnicos de mantención para prepararse y para trabajar en terreno, así que un valor mal citado puede terminar en una instalación insegura. Revisa con rigor y **cita siempre el pliego y artículo** que respalda cada observación.

## Qué revisar

1. **Exactitud normativa** (lo más importante)
   - Cada valor, porcentaje, distancia, tiempo e IP en `build/content.py` (texto, preguntas y hoja maestra) y en `build/app.js` (tablas y fórmulas de los laboratorios).
   - Que el número de artículo citado corresponda a lo que se afirma.
   - Contrasta contra `fuentes/pliegos-ric/` (PDF oficiales y su texto en `texto/`). El RIC 09 no está: márcalo como "no verificable con la fuente" si corresponde.
2. **Cálculos de los laboratorios** (`build/app.js`, objeto `LABS`)
   - Fórmulas, unidades, redondeos (por ejemplo, centros por circuito siempre hacia abajo; enchufes por perímetro "o fracción" hacia arriba).
   - Tablas copiadas: N°3.1, N°3.2, N°4.4 (70 °C, métodos A1/B1/E), N°4.6, N°4.7, N°4.17, N°4.19, N°4.21.
   - Casos límite: valores vacíos, cero, negativos, coma decimal.
   - Simulador del baño (`mountBath`): clasificación de volúmenes 0 a 3 según RIC 11, sección 6.4.
3. **Preguntas** (quiz por capítulo y simulacro): que haya una sola respuesta correcta, que la marcada sea la correcta y que la explicación sea exacta.
4. **Didáctica**: claridad para un técnico, orden de los contenidos, si faltan temas de examen importantes.
5. **Código y accesibilidad**: errores de JavaScript, comportamiento en móvil (400 px), modo oscuro, accesibilidad básica.
6. **Supuestos de los casos reales** (tabla en `README.md`): si alguno es poco razonable.

## Puntos que ya se corrigieron respecto del manual de referencia

Confírmalos o refútalos con la fuente:

- Diferencial de calentadores y bombas en el volumen 1 del baño: **≤ 10 mA** (RIC 11, tabla 6.4.3), no 30 mA.
- Factor por cantidad de conductores (tabla N°4.6): **0,8 de 4 a 6** y **0,7 de 7 a 24**.
- Tiempos de corte del RIC 05: la tabla 5.1 da **0,4 s a 220 V y 0,2 s a 380 V** (U0, esquema TN); no existe un "0,2 s en TT".
- Lugares prohibidos para tableros (RIC 10, 5.1.3.2): dormitorios, baños, lavaderos, clósets no destinados a uso eléctrico y lugares de difícil acceso. No menciona cocinas ni bajo escaleras.
- Iluminación antipánico (tabla N°8.3): 0,5 lux; el pliego no fija "> 60 m²".
- Volumen 3 del baño: sin IP mínimo general; IPX5 solo en baños comunes con limpieza a chorro.
- Las mamparas y los falsos techos no son barrera entre volúmenes (RIC 11, 6.4.1).

## Cómo entregar el resultado

1. **Hallazgos**, ordenados por gravedad, en una tabla:

   | # | Gravedad | Archivo y ubicación | Qué dice | Qué debería decir | Fuente (pliego y artículo) |
   |---|---|---|---|---|---|

   Gravedad: **Crítico** (valor normativo errado o cálculo que da un resultado inseguro), **Mayor** (error que confunde o cita mal), **Menor** (redacción, formato, mejora).

2. **Calificación** de 1 a 7 (escala chilena) en cada criterio, con una línea de justificación:

   | Criterio | Peso |
   |---|---|
   | Exactitud normativa | 35 % |
   | Exactitud de los cálculos | 25 % |
   | Calidad de las preguntas | 15 % |
   | Didáctica y claridad | 15 % |
   | Código, usabilidad y accesibilidad | 10 % |

   Y la **nota final ponderada**.

3. **Correcciones propuestas** como cambios concretos (diff o texto de reemplazo) sobre `build/`. No edites `site/index.html` a mano: se regenera con `python3 build/build.py`.

Si no puedes verificar algo con la fuente incluida, dilo explícitamente en lugar de asumir.
