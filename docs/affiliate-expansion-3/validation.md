# Control de integridad · 28 de diciembre de 2026 UTC

| Prueba | Resultado | Alcance |
|---|---|---|
| Comparación contra 4ba3502 | OK | 1.287 objetos completos conservados, incluidas variantes y widgets |
| Validación de catálogo y compatibilidad | OK | 2.608 productos, dos widgets. Sin reutilizar pendientes ni destinos sin autorización |
| Travelpayouts Links API | OK | 1.323 éxitos individuales. Cero conversiones pendientes del lote y cero fallos. Sin solicitudes de alta de programas |
| Repetición | OK | Segunda deduplicación sin altas. Simulación de generación con cero elementos |
| Integridad | OK | 2.460 URL aprobadas distintas con la variante histórica. Originales nuevos sin parámetros. Sin colisiones de ID por proveedor |
| Experiencias | Revisar | 412 pares candidatos en experience-review.csv, incluidos 104 entre revendedores. No descontar pares como si fueran duplicados demostrados |
| ESLint global | Bloqueado | 80 errores y 17 avisos al incluir artefactos de .tmp-worktrees. El comando check interrumpió la secuencia |
| ESLint sin temporales | OK | Código del proyecto, incluido el nuevo verificador |
| SEO | Bloqueado | 24 errores de enlaces en archivos de Chequia ya presentes sin seguimiento, 12 en cada hub, además de notas editoriales. Sin cambios en esas páginas |
| Voz | OK | 136 páginas, cero errores y avisos editoriales |
| Node | OK | 67 de 67, incluidas pruebas del catálogo, conversión y reanudación |
| Producción | OK | Next.js compiló y generó 152 páginas con el estado local. Sin script de tipos independiente |
| Sitio y rendimiento | OK por inspección estática | No hay importación del catálogo desde app, lib o components. No se crearon rutas, publicaciones ni recursos públicos. Sin medición de campo |
| Seguridad | Control local | Credenciales efímeras en proceso finalizado. Sin cambios de .env. Revisar cualquier exportación antes de compartirla |

Los éxitos acreditan generación mediante la [API oficial](https://support.travelpayouts.com/hc/en-us/articles/25289759198226-API-for-Travelpayouts-partner-links). No hubo clics de prueba, comprobación del destino acortado, compra, atribución comprobada ni validación de plazas por fecha. La revisión automática impidió solicitar directamente directorios de Tiqets. Se usaron fichas indexadas. La revisión automática del refresco de Git con permisos ampliados falló por cuota. La comparación de contenido se hizo en lectura local. No se añadió nada al área de preparación.

## Reproducción desde la raíz en PowerShell

```powershell
node scripts/affiliates/generate.mjs verify
node scripts/affiliates/verify-phase3.mjs
node scripts/affiliates/generate.mjs generate --publication exp3 --dry-run
npm.cmd run lint -- --ignore-pattern ".tmp-*/**"
npm.cmd run seo
npm.cmd run voice
npm.cmd test
npm.cmd run build
```

Para reanudar únicamente si la simulación muestra pendientes de fase 3, usar el token por entrada oculta en una terminal interactiva y dejar que el CLI recupere el checkpoint. No repetir importaciones ni sustituir enlaces exitosos.

```powershell
$env:TRAVELPAYOUTS_MARKER = Read-Host "Partner ID"
$env:TRAVELPAYOUTS_PROJECT_ID = "559869"
node scripts/affiliates/generate.mjs generate --publication exp3 --confirm-project --token-stdin
node scripts/affiliates/generate.mjs verify
node scripts/affiliates/verify-phase3.mjs
```

Los CSV son una fotografía de la ejecución. Los informes no se regeneran con el comando generate.
