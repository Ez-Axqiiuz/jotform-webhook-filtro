const express = require('express');
const multer = require('multer');
const leoProfanity = require('leo-profanity');
const upload = multer();

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const JOTFORM_API_KEY = process.env.JOTFORM_API_KEY;
const CAMPO_TEXTO = 'q7_q7_textarea5';

// Cargar diccionario en español
leoProfanity.loadDictionary('es');

// Agregar palabras adicionales específicas (variantes regionales, mexicanas, etc.)
leoProfanity.add([
  'pendejo','pendeja','pendejos','pendejas','cabron','cabrón','cabrona','cabrones',
  'culero','culera','culeros','culeras','gilipollas','capullo','capulla',
  'mamon','mamón','mamona','carajo','malparido','malparida','hijueputa',
  'chingar','chingada','chingado','chingados','chingón','chingona','chingas','chinguen',
  'verga','vergas','pinche','pinches','marica','maricón','maricon','maricona',
  'joto','jota','pelotudo','pelotuda','boludo','boluda','payaso','payasa',
  'cretino','cretina','bastardo','bastarda','estupido','estúpido','estupida','estúpida',
  'tarado','tarada','naco','naca','huevon','huevón','huevona'
]);

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
    .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/@/g, 'a').replace(/\$/g, 's');
}

function esOfensivo(texto) {
  if (!texto || texto.trim().length === 0) return false;
  const limpio = normalizar(texto);
  return leoProfanity.check(limpio);
}

app.get('/', (req, res) => {
  res.send('Webhook activo');
});

app.post('/webhook', upload.none(), async (req, res) => {
  try {
    console.log('Body recibido:', JSON.stringify(req.body));

    const rawRequestRaw = req.body.rawRequest;
    const submissionID = req.body.submissionID;

    if (!rawRequestRaw) {
      return res.status(200).send('OK - sin rawRequest');
    }

    const rawRequest = typeof rawRequestRaw === 'string' ? JSON.parse(rawRequestRaw) : rawRequestRaw;
    const textoRespuesta = rawRequest[CAMPO_TEXTO] || '';

    console.log('Texto a revisar:', textoRespuesta);
    console.log('Texto normalizado:', normalizar(textoRespuesta));

    const ofensivo = esOfensivo(textoRespuesta);
    console.log('¿Es ofensivo?:', ofensivo);

    if (ofensivo) {
      const resp = await fetch(`https://api.jotform.com/submission/${submissionID}?apiKey=${JOTFORM_API_KEY}`, {
        method: 'DELETE'
      });
      const data = await resp.json();
      console.log(`Respuesta ${submissionID} eliminada por lenguaje ofensivo.`, data);
    } else {
      console.log('Texto limpio, no se elimina.');
    }

    res.status(200).send('OK');
  } catch (err) {
    console.error('Error procesando webhook:', err);
    res.status(500).send('Error');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Webhook escuchando en puerto ${PORT}`));
