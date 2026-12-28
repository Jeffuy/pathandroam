# Uruguay · inventario y arquitectura propuesta

94 altas API en 93 fichas locales y una eSIM nacional. Faltan 56 para el objetivo orientativo. No hubo rechazos ni pendientes de conversión en estas 94. El [inventario](uruguay-products.csv) reúne también Airalo y la oferta histórica de Tiqets 1141247, cuya salida es Buenos Aires y cuyo destino es Colonia del Sacramento. No hay doble alta. La selección de fichas públicas excluyó coincidencias de idioma, duplicados y lugares dudosos. El registro de exclusiones no mide el inventario total del país.

| Base editorial | Altas | Decisión prioritaria |
|---|---:|---|
| Montevideo | 49 | Caminar desde el puerto o reservar excursión, elegir bodega y regreso, comparar transporte desde Carrasco |
| Colonia del Sacramento | 24 | Ferry solo o visita guiada, tiempos para bicicleta, casco histórico y viñedos |
| Punta del Este | 17 | Llegar desde el aeropuerto, visitar Casapueblo durante una escala, excursiones y alquiler |
| Canelón Chico | 2 | Cata de Pizzorno o almuerzo y transporte |
| Carmelo | 1 | Sección de enoturismo del litoral, sin comparativa propia |
| Nacional | 1 | Comparar Yesim con el registro Airalo conservado |

KKday concentra los recorridos. Klook aporta el paseo por Montevideo, Welcome Pickups los accesos desde el aeropuerto, Radical Storage las consignas del Mercado del Puerto y Buceo, EconomyBookings el alquiler y Yesim la conectividad. El lugar del registro puede ser la base de salida. Usar origen y destino, especialmente para los siete productos nuevos que salen de Buenos Aires. Separar excursiones de una jornada y paquetes con alojamiento. La combinación hacia Punta del Este 790338 quedó fuera de la selección en inglés. No inferir disponibilidad por fecha ni que una empresa garantice el regreso al barco.

## Arquitectura

* Hub nacional /uruguay. Integrar aquí si merece la pena, lugares, estaciones, días necesarios y ruta inicial. Conectar los hubs /uruguay/montevideo, /uruguay/colonia-del-sacramento y /uruguay/punta-del-este. Cada hub devuelve al país y enlaza su guía de llegada y las salidas desde esa base. Abrir /uruguay/canelon-chico solo con una guía útil de Pizzorno.
* Guías transfronterizas. Conectar las dos excursiones desde Buenos Aires entre sí y con sus hubs. Incluir Colonia frente a Montevideo como decisión previa y enlazar desde la futura guía argentina. Integrar la ruta binacional y el autobús dentro de la guía de transporte hasta confirmar demanda distinta.
* Transporte. Unir las dos salidas desde Carrasco con enlaces recíprocos. Desde Montevideo enlazar Colonia en autobús y el traslado a Punta del Este. Desde las guías de llegada volver a su base y a la alternativa sin coche. Alquiler, eSIM regional y conexiones interurbanas se quedan como secciones hasta contrastar servicios.
* Comparación y compra. La guía general de vinos distingue Tannat, transporte y almuerzo. Enlazarla en ambos sentidos con Bouza y Pizzorno. Integrar bodegas nacionales y excursiones con salida de Montevideo sin duplicar la intención. Desde la escala de Montevideo enlazar paseos, consignas, bicicleta y la guía de vinos. Desde la escala de Punta del Este enlazar Casapueblo, Punta Ballena y las visitas de interior.
* Apoyo informativo. Ciudad Vieja, Mercado del Puerto, Rambla, Palacio Salvo y Teatro Solís forman una ruta a pie por comprobar. Hay alternativas para fútbol, clases de alfajores, mate y bicicleta. No dar por incluida la entrada al Centenario, una actuación de candombe o carnaval. No hay base suficiente para comparativas separadas de esas tres actividades.

Las diez primeras propuestas para Uruguay aparecen ordenadas en [top-50](top-50.md). El [backlog](editorial-backlog.csv) contiene rutas y productos. No se presupone experiencia del propietario. Solicitar confirmación antes de usar testimonios locales.

## Geografía del vino

| Bodega | Ubicación a usar | Evidencia |
|---|---|---|
| Bouza | Melilla, Montevideo, Camino de la Redención | [Turismo de Montevideo](https://www.descubrimontevideo.uy/que-hacer/bodegas) |
| Carrau | Colón, Montevideo, César Mayo Gutiérrez | [INAVI Montevideo](https://inavi.com.uy/bodegas/montevideo/bodega/) |
| Spinoglio | Montevideo, Camino Mendoza | [Ficha municipal](https://www.descubrimontevideo.uy/bodega-spinoglio) |
| Juanicó | Juanicó, Canelones, ruta 5 | [Turismo de Canelones](https://turismo.canelones.gub.uy/visita-canelones/que-hacer/bodegas/bodega-juanico) |
| Pizzorno | Canelón Chico, Canelones, ruta 32 km 23 | [Ficha departamental](https://turismo.canelones.gub.uy/visita-canelones/que-hacer/bodegas/bodega-pizzorno-family-estates) |
| Artesana | Las Brujas, Canelones, ruta 48 km 3,6 | [Bodega](https://artesanawinery.com/) |
| Garzón | Departamento de Maldonado, acceso por Camino Arco del Sol | [INAVI Maldonado](https://inavi.com.uy/bodegas/maldonado/bodega/garzon/) |

Verificar el punto de encuentro de cada actividad aparte del domicilio de la bodega. Las fichas de Varela Zarranz y Moizo se comercializan con Montevideo como referencia. No tomar ese dato como dirección de la finca.

## Huecos

En la cola de observaciones descartadas, el filtro de título Montevideo, Colonia del Sacramento, Uruguay, Punta del Este, Carmelo o Pizzorno recupera 865 exclusiones y 357 coincidencias repetidas. Al quitar los ID ya generados en esta fase quedan 54 ID para explicar. De ellos, 40 solo pasaron al filtro de revisión lingüística, 12 requieren comprobar título, referencia o ubicación, uno corresponde al ferry histórico y otro es una salida de bares fuera del objetivo. No son 54 nuevas reservas disponibles. Revisar primero la ficha 790338, la combinación Spinoglio–Pizzorno y la excursión de dos días a Colonia y Montevideo. No confundir idioma de página con idioma del guía.

Piriápolis y Cabo Polonio cuentan con salida desde Punta del Este. Para una guía de playas contrastar Rocha, La Paloma, La Pedrera, Punta del Diablo, Santa Teresa y Chuy, y verificar el acceso final a Cabo Polonio. No se encontró una selección suficiente para Isla de Lobos, La Barra, José Ignacio, traslados portuarios, aeropuerto de Punta del Este con conductor o alquiler en Colonia. El resultado de Colonia con precio inicial nulo no demuestra disponibilidad.

No se consolidaron comparativas para Mercedes, Fray Bentos, Salto, Paysandú, termas de Daymán, Arapey o Guaviyú, Minas, Villa Serrana, Durazno ni Tacuarembó. Distinguir falta de evidencia de ausencia de oferta. Antes de abrir estos hubs verificar transporte de regreso, operadores locales y demanda específica de invierno. La prioridad es terminar el corredor del Río de la Plata y enlazarlo con la costa.
