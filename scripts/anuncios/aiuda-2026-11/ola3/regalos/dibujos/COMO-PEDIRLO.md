# Del pedido al plano: cómo pedírselo a la IA (regalo DIBUJOS · AiUDA)

Este paquete trae lo que se ve en el reel: `plano.dxf` (se abre en AutoCAD o en cualquier programa que lea DXF) y cuatro dibujos
sacados de ese mismo plano: planta, axonometría, corte y sombras. Es un departamento de 70 m² que diseñó la IA: sirve para practicar,
no para construir.

## Las instrucciones (cópialas en Claude o ChatGPT)

**1 · El plano**
> Eres dibujante de arquitectura. Diseña un departamento de [área] m² con [ambientes]. Define cada muro como una línea con
> coordenadas en metros (x1, y1, x2, y2), muros de 15 cm, y deja los huecos de puertas de 0,70 a 1,00 m. Dame la lista de ambientes
> con su área calculada a partir de las medidas, no estimada.

**2 · El archivo para AutoCAD**
> Con esos muros, escribe un archivo DXF (versión R12, texto) con tres capas: MUROS (cada muro como dos líneas paralelas separadas
> 15 cm), PUERTAS (un arco de 90° y la hoja) y TEXTO (nombre y área de cada ambiente). Dame el archivo completo para guardarlo como plano.dxf.

**3 · Los dibujos**
> Del mismo plano, dibuja en SVG: (a) la planta con nombres y áreas; (b) una axonometría isométrica con los muros a 2,50 m de alto;
> (c) un corte por la sala, con los muros cortados en negro y lo que se ve detrás en gris; (d) la planta con las sombras de los muros
> con el sol a [orientación] y [altura]° sobre el horizonte.

**4 · La revisión (no te la saltes)**
> Revisa tu propio trabajo: ¿las áreas suman el total? ¿Todas las puertas caen dentro de un muro? ¿El corte coincide con la planta?
> Dime qué corregiste.

## Lo que tienes que revisar tú
- Abre el DXF y mide un par de muros: la IA puede equivocarse en una coordenada.
- Las sombras son geométricas (sol a una sola hora); no reemplazan un estudio de asoleamiento.
- Nada de esto reemplaza al profesional que firma el proyecto.
