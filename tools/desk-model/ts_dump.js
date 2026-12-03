// Ejecuta el servicio compilado (dist/) sobre una lista de entradas y vuelca las respuestas completas en JSON.
// Uso: node ts_dump.js <datos.json> <entradas.json>
const fs = require('fs');
const path = require('path');
const { createCardValidator } = require(path.join(__dirname, '..', '..', 'dist', 'src', 'card-validation', 'index.js'));
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const inputs = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const v = createCardValidator(data);
process.stdout.write(JSON.stringify(inputs.map((s) => v.validate(s))));
