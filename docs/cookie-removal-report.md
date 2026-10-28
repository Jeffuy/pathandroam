# Retirada del consentimiento anterior y revisión de GA4

Fecha: 28 de octubre de 2026. Repositorio: `Jeffuy/pathandroam`, rama `main`.

La aclaración posterior del propietario fue **«Activar cookies de Analytics»**. Por ello, esta implementación activa el almacenamiento de Analytics por defecto y aplaza la CMP. Esta decisión sustituye el requisito inicial de mantenerlo denegado; no representa una decisión individual del visitante ni una conclusión sobre cumplimiento normativo.

## A. Archivos modificados y eliminados

| Archivo | Cambio |
| --- | --- |
| `app/layout.js` | Monta directamente una única integración de Analytics y conserva el script de Drive. |
| `components/analytics/GoogleAnalytics.js` | Retira la dependencia de la elección del banner y activa los eventos con la integración de producción. |
| `components/analytics/AffiliateClickTracker.js` | Retira el hook del consentimiento anterior y su dependencia del efecto; conserva los eventos. |
| `components/affiliate/AffiliateWidget.js` | Retira únicamente el bloqueo del consentimiento anterior; conserva validación, scripts, parámetros y atributos de los widgets. |
| `lib/google-consent.js` | Conserva una inicialización mínima con Analytics concedido y publicidad denegada, sin restauración de preferencias locales. |
| `components/analytics/TrackingConsent.js` | Eliminado: banner, formularios, botones, ajustes y comprobación de caducidad. |
| `lib/tracking-consent.js` | Eliminado: persistencia, hook, listeners entre pestañas y lógica de retirada. |
| `app/globals.css` | Elimina los estilos exclusivos del consentimiento anterior. |
| `app/cookies/page.js`, `app/privacy/page.js` | Describen el comportamiento actual y eliminan referencias a controles inexistentes. |
| `README.md`, `docs/analytics.md`, `docs/optimization.md` | Actualizan configuración, límites de verificación e integración futura; identifican como histórico el informe anterior. |
| `tests/analytics.test.mjs`, `scripts/production-audit.mjs` | Adaptan las verificaciones a la retirada del sistema anterior. |
| `docs/cookie-removal-report.md` | Registra los cambios, sus límites y los pasos pendientes. |

## B. Sistema de cookies

Se elimina el banner con aceptar, rechazar y personalizar, el panel de preferencias y su botón, los estados y efectos exclusivos, el almacenamiento de nuevas decisiones y la lectura de decisiones anteriores, las comprobaciones de caducidad, los listeners entre pestañas y los estilos correspondientes. Los valores antiguos ya presentes en un navegador dejan de utilizarse. No se instala otro banner, AdSense ni una CMP.

Analytics utiliza cookies por defecto cuando cumple las condiciones de producción. Los widgets configurados cargan sin el antiguo bloqueo de preferencias. Las políticas públicas indican que actualmente no hay controles de preferencias dentro del sitio.

## C. Google Analytics

El código anterior ya instalaba la etiqueta en producción con Consent Mode avanzado, pero mantenía `analytics_storage` denegado y los eventos propios deshabilitados hasta recibir una aprobación guardada. Retirar solo la interfaz habría dejado esos eventos bloqueados indefinidamente.

La integración conserva `@next/third-parties/google`, una única etiqueta en el layout, la comprobación del Measurement ID y la exclusión de localhost, desarrollo, previews y entornos desconocidos. Continúa requiriendo HTTPS y `VERCEL_ENV=production`. No se añaden llamadas manuales a `page_view` ni configuraciones repetidas. Las navegaciones del App Router dependen de Enhanced Measurement y su opción de cambios en el historial, que debe comprobarse en la administración del flujo.

El ID predeterminado sigue siendo **`G-1R8H9BMBVT`**. Un valor no vacío de **`NEXT_PUBLIC_GA_ID`** lo sustituye al compilar. La comprobación del código valida el formato; no prueba que el flujo exista ni que pertenezca a una propiedad concreta.

**No se verificó su correspondencia con la propiedad `554912809`.** La consulta de propiedades mediante GSC Wizard devolvió `subscription_required`. No se inventó ni sustituyó el Measurement ID.

Antes de inicializar Google se establece `analytics_storage: granted`; `ad_storage`, `ad_user_data` y `ad_personalization` permanecen en `denied`. Google Signals y las señales de personalización publicitaria siguen deshabilitados. No existe una decisión separada de consentimiento del visitante en esta versión: Analytics funciona por defecto, conforme a la aclaración del propietario.

Se conservan `affiliate_click`, `cta_click`, `content_view`, `scroll_depth`, `select_content`, las impresiones y Web Vitals, junto con la limpieza de sus parámetros y la deduplicación. El funcionamiento de los enlaces no depende del envío de esos eventos.

## D. Travelpayouts y afiliados

- El bloque del loader de Travelpayouts Drive se conserva exactamente, incluido `https://emrld.ltd/NTU5ODY5.js?t=559869`, su estrategia y atributos.
- El inventario de **17 enlaces de afiliación y dos configuraciones de widgets** conserva destinos, identificadores y parámetros.
- No se modifica el registro de afiliados, el componente de enlaces ni el validador de URLs de widgets.
- La única modificación del componente de widgets elimina su dependencia del consentimiento antiguo; la carga y limpieza del script conservan su implementación.
- No se encontró una integración local separada de sincronización con Google Drive. No se cambiaron credenciales ni configuraciones de una integración externa. El loader llamado Travelpayouts Drive permanece intacto.

La comparación del bloque del loader y del inventario comercial verifica la conservación del código y de los valores. Las comprobaciones HTTP verifican los enlaces que entrega la aplicación. Estas pruebas no demuestran el renderizado remoto de los proveedores, las comisiones ni las conversiones reales.

## E. Validación y límites

| Comprobación | Resultado |
| --- | --- |
| Comparación del loader e inventario comercial | Correcta: bloque Drive exacto, 17 enlaces y dos configuraciones conservados. |
| `npm run check` | Correcto: lint, auditoría SEO de diez archivos y 11 tests. |
| `npm run build` | Correcto: 26 páginas generadas; el primer intento encontró EPERM del sandbox, resuelto al repetir fuera de él. |
| Auditoría HTTP de la versión de producción local | Correcta en 18 páginas: sin banner, controles ni almacenamiento antiguo; un loader Drive y destinos de afiliados intactos, además de metadatos, imágenes, redirects y 404. |
| Navegador: banner, scripts e hidratación | Inicio → artículo → recarga → atrás: sin controles antiguos ni errores de hidratación; un loader Drive y ningún tag GA en localhost. El widget inserta el iframe del proveedor. |
| Producción pública | HTTP 200 fuera del sandbox; sigue mostrando el banner anterior y Drive. Los cambios de esta tarea no se han desplegado. |
| Solicitudes reales de Analytics y cookies en producción | No verificadas para esta revisión, todavía sin desplegar. |
| Propiedad GA4, Enhanced Measurement y Realtime/DebugView | No verificado: consulta conectada rechazada por falta de suscripción. |
| Variables de entorno de Vercel | No verificadas: la consulta devolvió HTTP 403 por falta de autorización de acceso al equipo del proyecto. No se cambiaron variables ni permisos. |
| Renderizado remoto de widgets, atribución y conversiones | No verificados. |

La consola local conserva el error del proveedor Drive `config is not valid` desde `emrld.ltd`; ya estaba documentado para localhost. No se modificó su integración para ocultarlo. Se comprobó la inserción del iframe de Kiwitaxi, pero no sus resultados comerciales. Las restricciones del sandbox también bloquearon inicialmente las conexiones HTTP locales; la auditoría pasó con servidor y cliente ejecutados fuera del sandbox, enlazando únicamente a `127.0.0.1`.

Un build correcto no demuestra que GA4 reciba datos. Tras desplegar esta revisión, comprobar en red y Tag Assistant una única etiqueta y configuración, los estados de Consent Mode, las cookies y los eventos; confirmar su recepción en Realtime o DebugView y una vista por navegación de inicio → artículo → destino → atrás. Evitar compras durante las pruebas.

## F. CMP futura

En otra tarea, configurar Google AdSense Privacy & Messaging y sus valores iniciales antes de cualquier etiqueta de Google. Comunicar las decisiones verificadas mediante `gtag('consent', 'update', ...)` y sincronizar la habilitación de los eventos propios, incluida la retirada. Definir por separado el tratamiento de los widgets sin modificar destinos, identificadores ni el loader de afiliados. Mantener una sola instancia de la etiqueta.

Comprobar primera visita, aceptación, rechazo, retirada y navegación en Tag Assistant y DebugView, y actualizar las políticas conforme al comportamiento real. Si se usa Consent Mode avanzado con almacenamiento denegado, sus señales sin cookies no deben presentarse como sesiones completas con cookies.
