// La caja de Pandora — Webhook WhatsApp Cloud API (prueba)
// Uso: WHATSAPP_TOKEN, PHONE_NUMBER_ID y VERIFY_TOKEN van en variables de entorno (en Render, no en el código).
// El inventario viene de inventory.json, generado desde tu hoja "Bodega de Datos" / Inventario.
// Reglas del negocio: Lun-Vie 12:00-15:00, tardes después de las 17:00 solo por cita.
// Ubicación: Tapia, colonia centro, Pachuca. Envíos por Correos de México o mensajería privada.
const express = require('express');
const inventory = require('./inventory.json');
const app = express();
app.use(express.json());

const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'pandora-verify-123';

function norm(s) {
  return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const STOP = new Set(['tienes','tienen','tiene','quiero','busco','hola','buenas','buenos','dias','cuanto','cuesta','precio','disponible','esta','estan','esta','para','con','por','una','uno','del','los','las','que','hay','me','puedes','decir','saber','aun','todavia','hacen','hace']);
function buscar(texto) {
  const q = norm(texto);
  // 1. SKU exacto primero
  const sku = inventory.find(i => q.includes(norm(i.Sku)));
  if (sku) return [sku];
  const palabras = q.split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w));
  if (!palabras.length) return [];
  // 2. Puntaje por palabras que coinciden: basta con que coincida UNA palabra clave,
  // y se ordena por más coincidencias. Nunca exigir TODAS las palabras.
  return inventory.map(item => {
    const hay = norm(item.Descripcion + ' ' + item.Sku);
    const score = palabras.filter(p => hay.includes(p)).length;
    return { item, score };
  }).filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.item.Estatus === 'Disponible' ? -1 : 1))
    .map(x => x.item);
}

function respuestaPara(texto) {
  const q = norm(texto);
  if (q.includes('hola') || q.includes('buen dia') || q.includes('buenas')) {
    return 'Hola, gracias por escribir a La caja de Pandora. ¿Qué artículo buscas? Dime el nombre y te digo precio y si está disponible.';
  }
  if (q.includes('horario') || q.includes('abren') || q.includes('abierto')) {
    return 'Estamos de lunes a viernes de 12 a 3, y en las tardes después de las 5 solo por cita. Estamos en Tapia, colonia centro, Pachuca.';
  }
  if (q.includes('envio') || q.includes('envian')) {
    return 'Sí, hacemos envíos por Correos de México o mensajería privada, 100% seguros.';
  }
  if (q.includes('ubicacion') || q.includes('donde estan') || q.includes('direccion')) {
    return 'Estamos en Tapia, colonia centro, Pachuca. Si me dices qué artículo buscas, te confirmo disponibilidad y precio.';
  }
  const encontrados = buscar(texto);
  if (!encontrados.length) {
    // Regla de Carlos: nunca decir "no lo tenemos" solo porque no coincidió el nombre.
    // Si no hay coincidencia, pedir SKU/foto y avisar a Carlos, no negar la venta.
    return 'No lo encontré con ese nombre en la lista, ¿me pasas el SKU o una foto? Lo reviso con Carlos y te confirmo. Todo lo que dice Disponible en inventario está a la venta.';
  }
  const disponibles = encontrados.filter(i => i.Estatus === 'Disponible');
  const vendidos = encontrados.filter(i => i.Estatus !== 'Disponible');
  let out = '';
  if (disponibles.length) {
    out += disponibles.slice(0, 3).map(i => `Sí, está disponible: ${i.Descripcion} — $${i.Precio} (SKU ${i.Sku}).`).join('\n');
    out += '\n¿Te lo aparto o pasas a verlo?';
  }
  if (vendidos.length && !disponibles.length) {
    out += `Ese artículo ya se vendió: ${vendidos[0].Descripcion} — $${vendidos[0].Precio}. ¿Buscas algo parecido?`;
  }
  return out;
}

async function enviarWhatsApp(to, body) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body } })
  });
  if (!res.ok) console.error('Error enviando WhatsApp:', await res.text());
}

// Verificación de Meta
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

// Recepción de mensajes
app.post('/webhook', async (req, res) => {
  try {
    const entry = req.body.entry?.[0];
    const change = entry?.changes?.[0];
    const msg = change?.value?.messages?.[0];
    if (msg && msg.type === 'text') {
      const reply = respuestaPara(msg.text.body);
      await enviarWhatsApp(msg.from, reply);
      console.log(`De ${msg.from}: ${msg.text.body} -> ${reply}`);
    }
  } catch (e) { console.error(e); }
  res.sendStatus(200);
});

app.get('/', (req, res) => res.send('La caja de Pandora — WhatsApp webhook activo.'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Webhook en puerto ' + PORT));
