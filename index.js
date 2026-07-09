const express = require('express');
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const JOTFORM_API_KEY = process.env.JOTFORM_API_KEY; // se configura en Render, NO aquí
const CAMPO_TEXTO = 'q7_textarea5'; // el "name" del campo de descripción

const palabrasOfensivas = [
  'pendejo','pendeja','pendejos','pendejas','cabron','cabrón','cabrona','cabrones',
  'culero','culera','culeros','culeras','gilipollas','capullo','capulla',
  'mamon','mamón','mamona','mierda','mierdas','carajo','coño','joder',
  'puta','puto','putas','putos','zorra','zorro','perra','malparido','malparida',
  'hijueputa','chingar','chingada','chingado','chingados','chingón','chingona',
  'verga','vergas','pinche','pinches','culo','culos','marica','maricón','maricon',
  'joto','jota','pelotudo','pelotuda','boludo','boluda','payaso','payasa',
  'cretino','cretina','bastardo','bastarda','idiota','idiotas','imbecil','imbécil',
  'estupido','estúpido','estupida','estúpida','tonto','tonta','tarado','tarada',
  'maldito','maldita','bruto','bruta','inutil','inútil','baboso','babosa',
  'menso','mensa','naco','naca','huevon','huevón','huevona'
];

function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // quita acentos
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
    .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/@/g, 'a').replace(/\$/g, 's')
    .replace(/[^a-z\s]/g, '');
}

function contieneOfensivas(texto) {
  const limpio = normalizar(texto);
  return palabrasOfensivas.some(palabra => {
    const regex = new RegExp(`\\b${palabra}\\b`, 'i');
    return regex.test(limpio);
  });
}

app.get('/', (req, res) => {
  res.send('Webhook activo');
});

app.post('/webhook', async (req, res) => {
  try {
    const rawRequest = JSON.parse(req.body.rawRequest);
    const submissionID = req.body.submissionID;
    const textoRespuesta = rawRequest[CAMPO_TEXTO] || '';

    if (contieneOfensivas(textoRespuesta)) {
      await fetch(`https://api.jotform.com/submission/${submissionID}?apiKey=${JOTFORM_API_KEY}`, {
        method: 'DELETE'
      });
      console.log(`Respuesta ${submissionID} eliminada por lenguaje ofensivo.`);
    }

    res.status(200).send('OK');
  } catch (err) {
    console.error(err);
    res.status(500).send('Error');
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Webhook escuchando en puerto ${PORT}`));
