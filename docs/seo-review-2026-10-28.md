# Path & Roam: revisión SEO y de voz — 28 de octubre de 2026

Repositorio: `Jeffuy/pathandroam`. Rama: `main`. Contenido público en inglés.

## A. Problemas detectados

### Errores confirmados y corregidos

1. **Protección de indexación incompleta en el código.** Los metadatos, robots y sitemap permitían indexar también un build de preview. La protección de acceso de Vercel era la única barrera. Se añade una política compartida para preview/desarrollo y un interruptor explícito para otros staging.
2. **Breadcrumbs que no coincidían.** Los artículos podían mostrar una etiqueta abreviada mientras el JSON-LD utilizaba el título completo. Ahora ambos usan la etiqueta visible.
3. **Auditorías demasiado débiles en unas áreas y rígidas en otras.** Faltaban comprobaciones de duplicación de metadatos, fragmentos de enlaces y coincidencia entre schema y contenido visible. En cambio, se rechazaban títulos o descripciones por límites de caracteres aunque fueran claros. La longitud pasa a ser una observación para revisar.
4. **Presentación editorial imprecisa.** La comparación investigada del Ring of Kerry se presentaba como “review”; había títulos con “Best” o “Perfect” sin una evaluación que justificara esas promesas. Se cambia el encuadre, manteniendo la intención comercial y las opciones de reserva.
5. **Title de portada diferente del título social.** La plantilla de Next.js no añadía la marca en el mismo segmento de la portada. Se declara su title absoluto desde el helper y se comprueba su correspondencia con Open Graph/Twitter.
6. **Tablas del hub en móvil.** La comprobación en navegador detectó que el tamaño mínimo implícito del grid podía ensanchar la página de Irlanda. Se permite contraer los contenedores y se conserva el scroll accesible de la tabla.

### Oportunidades aplicadas

- La página de Irlanda ofrecía solo unos pocos párrafos de enlaces. Ahora explica el alcance real del sitio y ayuda a elegir entre llegada, ciudad, transporte y excursiones desde Limerick.
- El hub de Limerick repetía listados de guías. Se organiza por decisiones y se distingue de la logística sin coche y del itinerario cronológico.
- La portada hablaba de destinos de forma genérica, pese a que la cobertura actual está en Limerick. Ahora explica esa cobertura y enlaza con el método y el autor.
- About, autor, política editorial y fragmentos de las plantillas tenían voz institucional. Se revisan en primera persona, manteniendo el seudónimo y los avisos de veracidad.
- La tarjeta destacada de portada repetía a mano el título y la descripción de un artículo. Ahora utiliza su contenido publicado y se oculta si deja de estar publicado/indexable.
- El perfil de Mara Vale no ofrecía las guías de la firma. Ahora las enlaza como HTML y muestra un breadcrumb con JSON-LD coherente.

### Riesgos que no se presentan como errores resueltos

- Las tarifas, horarios, cierres de senderos, condiciones y reseñas proceden de las fuentes fechadas que ya figuraban en las guías. La revisión editorial de octubre no implica una nueva verificación de esos datos.
- No se dispone de datos de consultas y páginas que demuestren canibalización real. Se diferencian las intenciones sin fusionar, borrar ni redirigir artículos.
- La producción consultada presenta dos saltos para una URL HTTPS del dominio sin `www` con barra final, y tres al empezar con HTTP. El código ya combina dominio y barra en un redirect; Vercel podría estar redirigiendo antes de que llegue a Next.js. Requiere verificar la configuración del dominio y el despliegue resultante.
- Los resultados de atribución, reservas y comisiones solo pueden verificarse con los proveedores. Una URL conservada y un iframe cargado no prueban una conversión.

### Aspectos que ya estaban correctos

La arquitectura genera HTML estático con Server Components; las URLs canónicas se centralizan en la configuración del sitio; los borradores y rutas editoriales desconocidas devuelven 404; se usan `next/image`, imágenes WebP, créditos y etiquetas ilustrativas. Los enlaces comerciales están centralizados y el loader Drive tiene un único propietario. No se sustituyen estas implementaciones.

## B. Cambios implementados

| Archivos modificados en esta revisión | Cambio |
| --- | --- |
| `lib/seo.js`, `app/robots.js`, `app/sitemap.js`, `next.config.mjs` | Política común de indexación; preview/desarrollo y `SITE_NOINDEX=true` reciben noindex, sitemap vacío, robots restrictivo y cabecera `X-Robots-Tag`. |
| `app/[country]/[city]/[article]/page.js` | Breadcrumb estructurado alineado con el texto visible. |
| `scripts/seo-audit.mjs`, `scripts/production-audit.mjs`, `tests/seo.test.mjs` | Validación de metadatos únicos, rutas, H1, enlaces, fragmentos, padres publicados y datos estructurados; pruebas de entornos. |
| `app/page.js`, `components/Hero.js`, `components/Footer.js`, `lib/site-config.js` | Presentación y metadatos centrados en la cobertura real; tarjeta destacada derivada del artículo. Solo cambia el texto descriptivo de site-config. |
| `app/about/page.js`, `app/authors/mara-vale/page.js`, `data/authors.js` | Voz personal transparente; perfil con guías publicadas y schema coherente. |
| `app/editorial-policy/page.js`, `app/affiliate-disclosure/page.js` | Lenguaje personal conservando fuentes, correcciones, imágenes y significado de la divulgación comercial. |
| `components/AuthorBox.js`, `components/RelatedArticles.js`, `components/templates/AuthorPageLayout.js`, `components/templates/ArticleLayout.js` | Textos compartidos menos institucionales; reutilización de la lista de guías para el autor. |
| `app/globals.css` | Evita que el contenido de las tablas ensanche los hubs en pantallas estrechas. |
| Los diez Markdown existentes de países, ciudades y artículos | Respuestas iniciales, voz, intención, enlaces y metadatos; fechas editoriales actualizadas sin fingir nuevas comprobaciones de hechos. |
| `AGENTS.md`, `docs/editorial-style.md`, `README.md`, `.env.example` | Reglas permanentes de voz/veracidad y documentación del staging. No cambia ninguna variable real. |
| Este informe | Evidencia, límites, ejemplos y pendientes. |

Los cambios de cookies y Analytics autorizados en la tarea anterior ya estaban en el árbol al comenzar. Se conservan y se incluyen en el push; su explicación está en `cookie-removal-report.md`. Esta revisión SEO no revierte ni vuelve a modificar su lógica.

## C. Voz humana e intención de cada página

| Página | Intención principal y distinción |
| --- | --- |
| `/ireland` | Entrada a las guías de Irlanda disponibles, con foco explícito en Limerick; evita simular cobertura nacional. |
| `/ireland/limerick` | Elegir qué ver, cuánto tiempo dedicar y qué guía abrir después. |
| `limerick-without-a-car` | Resolver desplazamientos y limitaciones de una estancia sin coche. |
| `shannon-airport-to-limerick` | Elegir y organizar la llegada: bus, taxi o traslado. |
| `limerick-to-adare-without-a-car` | Preparar una visita de medio día y su regreso en bus. |
| `limerick-to-bunratty-castle-without-a-car` | Coordinar transporte, entradas, tiempo y accesibilidad. |
| `limerick-to-cliffs-of-moher-without-a-car` | Entender la conexión independiente por Ennis y el regreso. |
| `cliffs-of-moher-tours-from-limerick` | Comparar transporte organizado y privado frente a la alternativa independiente. |
| `ring-of-kerry-tour-from-limerick` | Decidir si un día largo de coach compensa sus paradas y restricciones. |
| `one-day-itinerary` | Ordenar un día a pie, con variantes según día de semana, tiempo y duración disponible. |

Se revisaron también portada, About, perfil del autor, política editorial y textos compartidos. Se eliminan “our publication”, “we”, aperturas genéricas, superlativos no respaldados y conclusiones repetidas. Las tablas, horarios de ejemplo, alternativas y advertencias prácticas se mantienen.

Tres ejemplos breves:

1. **About** — Antes: “Our guides help travellers choose what to see”. Después: “How do I get there? What happens if I miss the connection?” La página expone las preguntas que guían el trabajo.
2. **Ring of Kerry** — Antes: “The Ring of Kerry tour from Limerick is worth considering for one simple reason”. Después: “Eleven hours is the number I'd keep in mind when comparing a Ring of Kerry tour from Limerick.” El criterio sustituye la fórmula promocional.
3. **Bunratty** — Antes: “For most first-time visitors, three to four hours is enough.” Después: “I'd allow three to four hours for a first visit.” Se presenta como consejo razonado, no como una regla para todos.

Se conservan las observaciones personales confirmadas sobre viajes en bus, equipaje, pago, asientos, conexiones, colas, tiempo, senderos y la sesión de Dolan's. No se añaden viajes, reservas, estancias ni experiencias en los tours investigados. El área de O'Brien's Tower no se convierte en una visita al interior o subida a la torre.

## D. SEO técnico y rendimiento

### Indexación, HTML y metadatos

Producción mantiene los contenidos publicados indexables y el origen canónico configurado en `https://www.pathandroam.com`. Los borradores continúan fuera de parámetros estáticos y sitemap, y devuelven 404. Las páginas legales marcadas noindex conservan esa condición.

Vercel preview/development y desarrollo local reciben las restricciones en el código. En staging fuera de esos entornos hay que definir `SITE_NOINDEX=true` **al compilar**; debe quedar sin definir en producción. La protección de acceso de Vercel se conserva como una barrera adicional. No se cambiaron servicios ni configuración remota.

Las comprobaciones cubren un H1, un title, una descripción, ausencia de canónicas duplicadas, sitemap, Open Graph/Twitter, anchors internos y fragmentos. WebSite, Organization, Person, Article y BreadcrumbList se contrastan con los textos visibles cuando corresponden. No se añaden ratings ni schema de reseña.

### Imágenes y coste

El inventario contiene **49 WebP, 8.397.366 bytes** en total. La mayor imagen tiene **361.920 bytes**. Las ocho imágenes hero diferentes están entre **146.332 y 286.814 bytes**, con anchos de 1.280 a 2.000 px, salvo la ilustración de Irlanda, de 1.536 px. Las muestras públicas conservan los tamaños originales y caché de un día.

La consulta `Ubersuggest pagespeed_audit` devolvió un informe de laboratorio disponible, sin forzar una nueva medición: LCP escritorio **804 ms**, LCP móvil **2,9 s**, CLS **0** en ambos; TBT **25/42 ms**. No se presenta como un ensayo controlado antes/después ni como datos reales de campo. El informe señala redirecciones y JavaScript sin usar; no recomienda una transformación concreta de imágenes.

En el viewport móvil de 390 × 844, el hero de portada sigue seleccionando el WebP de Irlanda de 1.536 × 1.024 px. Un GET local sin caché con User-Agent móvil transfirió **183.396 bytes** de cuerpo; la imagen de Shannon de la tarjeta destacada conserva **146.332 bytes**. Se midieron los bytes de esas respuestas, no un nuevo LCP móvil con red y CPU controladas. Los archivos, sus fuentes y prioridades de carga no cambian, y no se incorpora ningún componente cliente nuevo.

Se conserva `images.unoptimized: true`: activar optimización dinámica añadiría transformaciones y operaciones de caché, además del tráfico. Generar tamaños estáticos es otra opción si una medición posterior demuestra el beneficio, a costa de más archivos. No se inventa una estimación económica sin plan y tráfico. [Costes y límites oficiales de Vercel](https://vercel.com/docs/image-optimization/limits-and-pricing).

El script Drive se mantiene aunque intervenga en las métricas. No se eliminaron ni retrasaron scripts comerciales por rendimiento.

### Validación final

| Comprobación | Resultado |
| --- | --- |
| `npm run check` | Correcto: lint, diez archivos de contenido en la auditoría SEO y 12 tests. |
| Prueba de la corrección posterior del title | Los cuatro tests SEO volvieron a pasar; lint de los tres archivos JS afectados, correcto. |
| `npm run build` final | Correcto: 26 páginas generadas. Se recompiló tras los problemas de title y CSS descubiertos en las pruebas. |
| Auditoría HTTP local de producción | Correcta en 18 páginas: metadatos únicos, canonicals, Open Graph/Twitter, schema visible, sitemap, enlaces internos y fragmentos, imágenes, afiliados, redirects y 404. |
| Borradores, previews y staging | Pruebas de parámetros estáticos, sitemap, robots, metadatos y cabeceras correctas. No se alteró un despliegue remoto de staging para probarlo. |
| Navegación móvil | Menú → Irlanda → Limerick → guía sin coche → aeropuerto, correcto; sin desbordamiento en portada, ambos hubs y los dos artículos comprobados. La tabla conserva scroll propio y foco de teclado. |
| Widgets en navegador | Ambas configuraciones insertan su iframe al navegar. Drive permanece una sola vez. |
| Consola | Sin errores de hidratación observados. Drive conserva su error local conocido `config is not valid` desde emrld.ltd; no se oculta ni se modifica su código. |
| Producción consultada antes del push | Sitio accesible; se registran los saltos de dominio/barra descritos arriba. No prueba todavía el despliegue de esta revisión. |

No se realizaron compras ni se enviaron eventos de prueba a la propiedad real de GA4 desde localhost. La instalación de Analytics y sus decisiones anteriores se preservaron.

## E. Monetización

Se registró una instantánea al comenzar esta tarea, incluyendo los cambios autorizados de cookies que ya existían. La comparación final **coincide exactamente** con el SHA256 inicial `50bee456ee27804fc119cf077758404472d32877deee8a4664ea7460a81dedfc`: 15 archivos comerciales, nueve bloques YAML de afiliación presentes entre los diez Markdown, el loader Drive exacto y el orden de scripts en el head. También se conservaron las 26 directivas comerciales en su orden y los campos de claves, prioridad y divulgación.

El hash del bloque Drive sigue siendo `0f36e6e58d73e2166c3e163cc9150a23abf2865a9a89063c0668e7f6ec33e954`. Hay una sola declaración, en la misma posición después de `google-consent-defaults`.

Los **17 enlaces de afiliación y dos configuraciones de widgets** conservan sus destinos completos, identificadores y parámetros. Los textos editoriales se revisan alrededor de sus bloques y directivas. La lógica y los atributos de enlaces, botones, tarjetas, widgets y barras móviles no se modifican en esta tarea SEO. Tampoco se cambian Google Analytics, AdSense ni el consentimiento anterior a esta revisión.

No se encontró una integración local separada de sincronización con Google Drive. No se tocó ninguna integración externa ni credencial. Travelpayouts Drive sigue usando su script original y su posición, estrategia y atributos originales.

La comprobación de enlaces y widgets evita introducir cambios locales en la navegación o atribución; no permite garantizar ventas, comisiones o el comportamiento futuro de un proveedor externo.

## F. Pendientes

- Verificar horarios, tarifas, cierres y condiciones en las fuentes oficiales antes de presentar esas cifras como actualizadas. El informe no da por revisada toda la información factual en octubre.
- Aportar, si se desean ampliar los relatos personales, las fechas y notas verificables de las visitas existentes. No hace falta inventar un relato para que una comparación investigada sea útil.
- Confirmar en Search Console las consultas y páginas antes de decidir si existe canibalización o de plantear fusiones. No se afirman mejoras de posición o CTR sin datos posteriores.
- Revisar el comportamiento de redirects en producción tras el push y el despliegue, en particular la redirección del dominio apex que puede estar configurada en Vercel.
- Verificar la atribución y las conversiones desde Travelpayouts/proveedores. Conservar los enlaces no sustituye ese control.
- Confirmar en el alojamiento que cualquier staging personalizado usa el build noindex y mantiene su protección de acceso.

## Entrega en Git

El informe y los cambios se entregan en el mismo commit sobre `main`, con push a `origin/main`. El identificador y el resultado del push se comunican en la respuesta de entrega. Un push no acredita por sí mismo que el alojamiento haya terminado de desplegar la revisión.
