# La caja de Pandora — WhatsApp automático (número de prueba)

## Lo que ya está hecho
- Inventario en la nube: hoja **“Bodega de Datos”**, pestaña Inventario, conectado a Google Sheets.
- Ya tenías una app en Meta for Developers: **“La Caja de Pandora Bot”**, en modo Desarrollo, con WhatsApp ya agregado. No hay que crear otra.
- Número de prueba de Meta: **+1 (555) 187-1351**. Tu número real (55 6471 4311) no se tocó.
- Este programita (`server.js`) ya sabe buscar en tu inventario por nombre o SKU y responder precio y disponibilidad.
- Inventario incluido: 190 artículos (102 disponibles, 88 vendidos) al 4 de diciembre de 2026, leído completo de la hoja (filas 2 a 200). Regla: todo lo que dice Disponible está a la venta; si el bot no encuentra coincidencia por nombre, no debe negar la venta, debe pedir SKU/foto y avisar a Carlos.

## Paso 1 — Crear la app en Meta for Developers (lo haces tú, 10 min)
1. Entra a **developers.facebook.com** con tu Facebook.
2. Crear app → tipo **Otro** → nombre: `La caja de Pandora`.
3. En el panel, agrega el producto **WhatsApp**.
4. En **WhatsApp → Configuración de la API** Meta te da gratis:
   - Un número de teléfono de prueba
   - Un **ID de número de teléfono**
   - Un **token temporal**
5. Ahí mismo agrega tu número personal como **destinatario de prueba** (te llega un código por WhatsApp para verificarlo).

## Paso 2 — Subir este programa a Render
Tu tienda ya está en Render, así que ahí mismo se puede alojar:
1. Sube la carpeta `whatsapp-webhook` a un repositorio / servicio web en Render.
2. En **Environment**, pon estas 3 variables (sin compartirlas en el chat):
   - `WHATSAPP_TOKEN` = token temporal de Meta
   - `PHONE_NUMBER_ID` = ID de número de teléfono de prueba
   - `VERIFY_TOKEN` = inventa una clave, por ejemplo `pandora-verify-123`
3. Render te dará una dirección, por ejemplo `https://tu-servicio.onrender.com`.

## Paso 3 — Conectar Meta con tu programa
1. En Meta, en **WhatsApp → Configuración → Webhook**, pega:
   - URL de devolución: `https://tu-servicio.onrender.com/webhook`
   - Token de verificación: el mismo `VERIFY_TOKEN` que pusiste en Render.
2. Dale a Verificar y suscribirte al campo `messages`.

## Paso 4 — Probar
Desde tu WhatsApp personal, mándale un mensaje al número de prueba, por ejemplo:
- `Hola`
- `CD BrandFord marsalis`
- `Zapatilla Flexi`
- `¿Hacen envíos?`

Debe responder con precio y disponibilidad desde tu inventario real.

## Qué sigue después
- Cuando funcione con el número de prueba, decides si migras tu número real de WhatsApp Business o dejas un número aparte para lo automático.
- Luego se conecta directo a Google Sheets para que no haya que actualizar `inventory.json` a mano, y se agregan plantillas aprobadas por Meta para escribir fuera de las 24 horas.
- Si alguien dice que quiere comprar o apartar, el programa te avisa a ti para que cierres la venta.

**Importante:** el token de Meta es como una contraseña. No lo pegues en el chat ni en Facebook, solo en las variables de entorno de Render.
