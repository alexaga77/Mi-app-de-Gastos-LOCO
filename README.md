# Mis Gastos

App personal para apuntar gastos e ingresos a mano y compararlos: mes contra mes, uno o varios años a la vez, por categoría y con todo el historial de un vistazo. Sin movimientos recurrentes y sin conexión con el banco. Funciona sin internet y sincroniza con Supabase cuando hay red. Se instala en Android como APK y también se usa en el ordenador.

## Qué hace

- **Apuntar**: botón +, categoría → subcategoría → importe con teclado numérico. Fecha (hoy, ayer u otra), nota con sugerencias y etiquetas (#efectivo, #viaje…). Gastos rápidos para lo que se repite (vienen cargados los de su app anterior, se crean con la ★ o desde Ajustes), sin que nada se apunte solo.
- **Inicio**: total del mes con previsión de cierre, frente al mes anterior *a la misma altura*, al mismo mes del año pasado y a la media. Ritmo del mes contra lo normal, lo más destacado y las métricas que elijas fijar.
- **Ingresos**: su propia pestaña, con categorías, ingresos rápidos, buscador y Excel. Resumen del mes, balance (lo que entra menos lo que sale) y los últimos 12 meses. Van en tablas aparte: no cuentan en los totales de gastos, el Cuadre ni el widget.
- **Análisis** (de Gastos, Ingresos o Balance):
  - *Comparar*: cualquier periodo (días, meses, trimestres, años o un tramo a medida) contra el anterior, otros años o el que elijas.
  - *Evolución*: todo el historial en una gráfica que se amplía con pellizco, botones, rueda o minimapa y pasa sola de años a meses, semanas o días.
  - *Categorías*: peso, cambio y frecuencia, con ficha propia para cada una.
  - *Calendario*: mapa de calor del mes, del año y de todos los años.
  - *Récords*: máximos, rachas, hábitos, tamaños, inflación personal, estacionalidad y previsión del año.
  - Al tocar cualquier cifra o barra se abren los movimientos que la forman.
- **Gastos**: lista por días con buscador, resumen y filtros por periodo, categorías, importe, etiqueta y orden. Exporta a Excel lo filtrado.
- **Cuadre con el banco**: sube el Excel de movimientos de ABANCA y la app dice qué cargos *faltan* por apuntar (con botón para apuntarlos ya rellenos), qué gastos *sobran* (normalmente efectivo) y cuáles cuadran. Empareja por importe y fecha a ±3 días. El archivo no sale del dispositivo.
- **Categorías**: árbol de categorías y subcategorías. Añadir subcategorías en línea, ordenar, cambiar icono y color, mover una subcategoría a otra categoría, fusionar (mueve sus gastos) y archivar (deja de salir al apuntar pero conserva el historial).
- **Presupuestos silenciosos**: tope mensual opcional por categoría; en Inicio solo se ve la barra, sin avisos.
- **Perfiles**: varios perfiles en la misma cuenta (él y otra persona), cada uno con sus gastos y categorías.
- **Importar historial**: gastos (hoja «Gastos») o ingresos (hoja «Ingresos») desde el Excel de «Gestor de gastos» (su app anterior) o uno exportado desde aquí. Antes de guardar enseña a qué categoría y subcategoría va cada cosa.
- **Apariencia**: modo claro, oscuro (negro tiza y rojo) o el del sistema, en Ajustes.
- **Widget de Android**: gasto del mes en curso, comparación con el mes anterior y botón + que abre directamente la hoja de apuntar.

## Identidad

- **Letra**: Saira cursiva para titulares y cifras (`title`, `num`), cuadrada e inclinada como el logo; Inter para leer. Van dentro de la app (`src/assets/fonts`).
- **Forma**: el corte del logo, arriba a la izquierda y abajo a la derecha (`cut`, tamaño con `--cut`). Usa `corner-shape` (Chrome 139+); en navegadores anteriores esas esquinas salen redondeadas.
- **Color**: papel crema y negro tiza. El rojo queda para la marca, la acción principal y el gasto; lo seleccionado va en tinta.
- **Iconos**: Phosphor, generados con `scripts/make-icons.mjs`. Las categorías guardan un emoji y `Glyph.jsx` lo dibuja con su icono.
- `data-theme="dark"` en cualquier panel lo pinta en oscuro (así va `Hero.jsx`).

## Puesta en marcha

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # pruebas de la lógica (Vitest)
npm run build      # genera dist/
```

Requisitos: Node 22 o superior (Node 24 para generar el APK con Capacitor 9).

## Estructura

```
src/
├─ main.jsx, App.jsx        # arranque y navegación
├─ context/                 # LedgerContext (gastos o ingresos), AppContext (perfil activo, datos, avisos, hoja de apuntar) y ThemeContext (claro/oscuro)
├─ db/                      # base local (Dexie/IndexedDB), escrituras, categorías, importación
├─ sync/                    # cliente de Supabase y motor de sincronización
├─ hooks/                   # consultas en vivo a la base local, sesión, media queries
├─ lib/                     # lógica pura y probada: dinero en céntimos, fechas, estadísticas, Excel, cuadre
├─ config/                  # libros (ledgers.js: gastos e ingresos), categorías por defecto y equivalencias con la app anterior
├─ components/              # layout (barra lateral, navegación inferior) y UI reutilizable (chart/ = gráficas SVG propias, period/ = selector de periodos)
└─ features/                # una carpeta por pantalla: home, add, analysis, compare, movements, income, reconcile, settings
android/                    # proyecto nativo (Capacitor): icono, pantalla de carga y widget
supabase/migrations/        # esquema SQL con seguridad por filas (RLS)
tests/                      # Vitest
```

## Cómo se guardan los datos

1. **Siempre en local primero** (IndexedDB). La app no espera a internet para nada.
2. Cada cambio entra en una **cola** (`outbox`). Al abrir la app, al recuperar la red, al volver a la app, cada minuto y poco después de cada cambio se **sube la cola** y se **bajan** los cambios de otros dispositivos.
3. Los borrados son lógicos (`deleted = true`) para que también viajen. Si dos dispositivos cambian lo mismo, gana el último en subir.
4. El dinero se guarda en **céntimos enteros** para que las sumas cuadren siempre.

La app ya apunta al proyecto de Supabase (no hace falta `.env`). Se puede iniciar sesión en Ajustes → *Cuenta y sincronización* (es opcional: sin sesión todo sigue funcionando y lo pendiente se sube al entrar).

### Supabase

Proyecto `mis-gastos` (plan gratuito, región París) ya creado y con el esquema aplicado. Su URL y la clave pública (*publishable*) están en `src/sync/supabaseClient.js`; esa clave es segura en el cliente porque la seguridad la dan las políticas RLS: cada usuario solo ve sus filas.

Para crear la cuenta de tu hermano sin depender del correo de confirmación: *Authentication → Users → Add user → Create new user*, marca **Auto Confirm User**. Después él solo pulsa *Entrar* en la app. (Si prefieres que se registre desde la app, desactiva *Confirm email* en *Authentication → Sign In / Providers → Email*.)

Para usar otro proyecto: ejecuta los archivos de `supabase/migrations/` en orden en el *SQL Editor* y copia `.env.example` a `.env` con tu URL y clave. Para trabajar solo en local, deja las dos variables vacías.

## App Android (Xiaomi 12T)

La carpeta `android/` ya está creada (icono, pantalla de carga y widget incluidos). Para generar el APK:

```bash
npm install
npm run android               # build + sync + abre Android Studio (Capacitor 9 pide Node 24)
```

En Android Studio: *Build → Build APK(s)*. El archivo queda en `android/app/build/outputs/apk/debug/app-debug.apk`. Pásalo al móvil y ábrelo; HyperOS pedirá permitir «instalar apps desconocidas».

### Widget

Mantén pulsado el escritorio → *Widgets* → «Mis Gastos · Gasto del mes». Muestra lo gastado este mes, cómo va contra el mes anterior al mismo día y un botón + que abre la app directamente en «Nuevo gasto». Se actualiza cada vez que apuntas o sincronizas; si empieza un mes nuevo y no has abierto la app, pide abrirla en vez de enseñar la cifra vieja.

Piezas: `android/app/src/main/java/com/misgastos/app/GastosWidget.java` (el widget), `WidgetBridgePlugin.java` (recibe los datos desde la web), `res/layout/widget_gastos.xml` (diseño) y `src/lib/native.js` + `src/lib/widgetData.js` en la parte web.

### Icono

La «O con flecha» del logo, en rojo `#d9163d` sobre negro tiza `#1c1b1a`. Los PNG de `android/app/src/main/res/mipmap-*` y `public/icons` salen de `scripts/make_icon.py`.

## Web (gastos.tebimedia.com) y actualizaciones

- `npm run build:site` genera `site/`: landing en `/` (carpeta `landing/`, React + Motion), la app web en `/app/`, el APK en `/descargar/mis-gastos.apk` (lo copia de `android/app/build/outputs/apk/` si existe) y las actualizaciones en `/updates/`.
- Desplegar: `npm run deploy` (Cloudflare Pages, proyecto `mis-gastos`, dominio `gastos.tebimedia.com`).
- Privada: `noindex` en cabeceras (`_headers`) y en el HTML, `robots.txt` cerrado y sin sitemap.
- **Actualizaciones automáticas**: la app (plugin Capawesome Live Update) mira `/updates/latest.json` al arrancar, baja el paquete nuevo y lo aplica al volver a abrirla. Si algo falla al arrancar, vuelve sola a la versión anterior (`readyTimeout`).
- **Cambios nativos** (plugins, widget, permisos): sube `versionCode` en `android/app/build.gradle`, genera el APK y despliega. Los móviles con el APK viejo dejan de recibir paquetes y ven un aviso para descargar el nuevo.
- Vista previa de sorpresas en la web: `?preview=wrapped` y `?preview=birthday`.
- Cumpleaños (`src/features/birthday/`): `Cake.jsx` es la tarta en SVG (también la usa el aviso de Inicio), al soplar las velas sale el ticket con el mensaje de `schedule.js`.
