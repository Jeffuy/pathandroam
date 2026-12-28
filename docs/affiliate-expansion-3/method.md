# Cómo interpretar la investigación

Fecha de trabajo 28 de diciembre de 2026 UTC. [Muestras orgánicas](serp.csv) recoge hasta diez URL distintas por consulta en inglés en el orden que devolvió el buscador disponible. Son 1.871 resultados de 191 consultas, incluidas búsquedas descartadas o refinadas. No se asignó a las muestras una posición certificada de Google ni un país de navegación. No se visitaron los enlaces de afiliación. Los dominios en los CSV son referencias de investigación, no enlaces para publicar.

## Evidencia y límites

* Ubersuggest, Estados Unidos e inglés, devolvió volumen mensual y dificultad de 210 y 36 para «montevideo cruise port», 10 y 14 para «montevideo airport to punta del este», 20 y 27 para «montevideo wine tours». Son semillas más amplias que algunas consultas analizadas. Tras las tres lecturas se agotó la cuota diaria. Un campo vacío significa desconocido. No se extrapolaron datos al Reino Unido, Irlanda, Canadá ni Australia.
* En la [ruta del aeropuerto](https://www.rome2rio.com/Bus/Montevideo-Airport-MVD/Punta-del-Este) predominaron agregadores y horarios de operadores. La oportunidad es comparar el último servicio útil tras la llegada del vuelo con el coste total y punto de bajada de un traslado. El volumen observado es pequeño.
* En la escala de Montevideo aparecieron varias guías especializadas de cruceros y agencias locales. Contrastar el acceso peatonal real, consignas y margen de regreso permitiría diferenciar la guía. Para bodegas aparecen grandes revendedores y operadores específicos. El valor diferencial depende de verificar por escrito transporte de vuelta y comidas.
* En Colonia se mezclan páginas de agencias con blogs de viajeros. Comparar horarios y condiciones iguales para viaje independiente, guiado y pernocta. En Irlanda, [Doolin Tourism](https://doolin.ie/plan-your-trip-to-doolin/getting-here/) y [Shannon Airport](https://www.shannonairport.ie/bus) ya cubren rutas. Se descartó la guía específica Shannon–Doolin por falta de un producto de traslado exacto. No duplicar las guías de Killarney.
* GSC Wizard sin suscripción activa. Windsor.ai confirmó las propiedades de Search Console y GA4, pero bloqueó lecturas por el límite del plan. No se usaron cifras de muestra. Drive no devolvió una hoja específica identificable de Path & Roam. Tampoco se verificaron Google Trends, Bing, PAA o autocompletado por separado. Sin atribuir tráfico a los mercados nuevos.

## Puntuación editorial estimada

La suma de las siete columnas tiene un techo teórico de 100. Las reglas conservadoras dejan margen para evidencia directa futura. A+ desde 85, A desde 70, B desde 55, C desde 40 y Low por debajo de 40.

| Componente | Regla aplicada |
|---|---|
| SEO /25 | Para dificultades observadas 14, 27 y 36 se asignaron 20, 16 y 13. En las otras muestras con al menos cinco resultados, 14 menos dos por resultado de gran agregador o plataforma y hasta dos más por foros identificables. Mínimo 4, máximo 17. Sin muestra suficiente, cero puntos de evidencia |
| Intención /20 | 19 para títulos de aeropuerto, ferry, entrada, traslado, cata o crucero. 16 para las demás preguntas de comparación individual y 13 para el resto |
| Demanda /15 | 13 si el volumen US alcanza 100 y 9 para las otras semillas medidas. En ausencia de métricas se limita a ocho por diversidad de dominios, un indicio de cobertura editorial muy débil que no acredita volumen |
| Valor /15 | 13 si hay un formato privado, día completo, vino o traslado. 9 para otra excursión y 6 para actividades restantes. No representa comisión |
| Inventario /10 | Dos puntos base y dos por producto seleccionado hasta diez. Revisar equivalencias antes de comparar |
| Clúster /10 | Irlanda 10 por las guías existentes, Uruguay 9 por la arquitectura propuesta, ciudades con diez o más productos nuevos 8 y resto 6 |
| Estabilidad /5 | 2 para títulos asociados a navegación, cruceros, cuevas, lagos, islas o montaña y 4 para el resto. Revisar estacionalidad efectiva |

Confianza Medium para las 48 decisiones con selección temática específica. Low para las 128 agrupaciones preliminares por título, categoría y ciudad. Sin etiquetas High por falta de demanda propia confirmada y comprobación contractual. La lista de 50 prioriza las decisiones específicas y después la puntuación y amplitud de opciones. Los rankings secundarios permiten solapamientos. Las temporadas son ventanas de preparación propuestas, no calendarios de operación.

El cribado compara rutas con 103 artículos y la convención del sitemap, que excluye borradores y noindex. Se sugieren hubs futuros y enlaces recíprocos entre temas locales. Confirmar intención, idioma de servicio y canibalización antes de crear cualquier ruta. El lugar comercial de una ficha no garantiza el inicio del servicio. Los títulos se tomaron de resultados indexados y pueden estar abreviados. Campos no acreditados como duración, recogida, transporte, idioma y plazas quedan desconocidos.

## Identidad y equivalencia

La identidad se comprueba por proveedor e ID o URL, además de la clave local. Se retiraron parámetros de las referencias originales antes de generar, nunca de las URL que devolvió la API. Se excluyeron traducciones repetidas, referencias territoriales dudosas y excedentes de temas ya cubiertos. Los estados de exclusión son por observación, por lo que un mismo ID puede aparecer descartado en otro idioma. No son rechazos contractuales de producto.

[Revisión de experiencias](experience-review.csv) compara títulos de la misma ciudad y país, excluye términos genéricos y señala pares con al menos dos términos comunes y similitud de Jaccard desde 0,46. Añade la posible equivalencia del paseo de Montevideo y la excursión transfronteriza a Colonia. Pueden existir falsos positivos y negativos, incluso entre registros con bases distintas. No sumar ni restar estos pares al número de experiencias. Para traslados comprobar también los límites de zona, por ejemplo ciudad de Bolonia frente a área metropolitana. El dato defendible es el número de fichas de proveedor con URL distinta.
