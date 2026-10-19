# 23 · Fuentes de datos oficiales: qué usamos y qué se puede sumar (2026-10-19)

## Ya integradas
Catastro, AIVA, zonificación y reciclaje del Municipio (GeoQuito) · SRI (RUC, representantes, establecimientos) · BCE · INEC (IPCO en el Index) · CAE (aranceles) · CAMICON (costo de construcción) · SERCOP (obra pública).

## Registro de la Propiedad de Quito
Sin consulta abierta ni descargable. Se piden certificados en línea con usuario y contraseña, ~$4 cada uno: **bienes raíces** (por nombre: qué más tiene la persona), **propiedad / gravámenes** (por cédula o RUC + fecha de inscripción: hipotecas, embargos, prohibiciones) e **historial de dominio** (cadena de dueños). Fuentes: [gob.ec · certificado de propiedad](https://www.gob.ec/gaddmq/tramites/certificado-propiedad-inmueble-registro-propiedad-distrito-metropolitano-quito), [gob.ec · bienes raíces](https://www.gob.ec/gaddmq/tramites/certificado-bienes-raices-registro-propiedad-distrito-metropolitano-quito).
**Hecho**: en el panel de cada predio (Municipio → Lotes) hay un bloque con el enlace al portal, qué certificado pedir según la pregunta y un campo para guardar lo que dijo (queda como nota del predio).
**No se puede sin la cuenta de Byron**: automatizar la solicitud exige entrar con su usuario y contraseña; eso lo hace él. **Siguiente**: subir el PDF del certificado al predio y extraer dueño y gravámenes con IA marcándolo como «leído del documento».

## Notarías
Sin base pública de escrituras. Útil solo el directorio del Consejo de la Judicatura. Las escrituras llegan por el Registro (razón de inscripción).

## Superintendencia de Compañías (SCVS)
Consulta pública por nombre, expediente o RUC: administradores, accionistas, kárdex y estados financieros. Todas las sociedades presentan balances cada año hasta abril. **Hecho**: enlace directo desde el predio cuando el dueño es una empresa. **Siguiente**: buscar si hay descarga masiva del ranking empresarial para traer ingresos y utilidades de constructoras e inmobiliarias a Prospección.

## INEC
Estadísticas de Edificaciones (permisos de construcción, anual y trimestral, por cantón, licencia CC-BY): sirve para saber cuánto se construye en Quito y de qué tipo. IPCO mensual ya en el Index. **Siguiente**: ingerir ESED de Quito (PDF/Excel) como serie de «oferta futura».

## Municipio de Quito
Licencias metropolitanas urbanísticas (LMU: quién construye qué y dónde): no se halló un dataset abierto en el portal de datos; se pide a Gobierno Abierto o se consulta por trámite. **Pendiente de verificar** en el geoportal.

## Aduana / BCE (comercio exterior)
Importaciones por partida (cemento, hierro, cerámica…) vía BCE/SENAE; no se localizó descarga directa. Pendiente.

## CAMICON y Cámara de Comercio de Quito
No se halló boletín descargable de CAMICON ni estadísticas públicas de la Cámara de Comercio; se piden como socio/cliente. El costo de construcción ya se lee de CAMICON.
