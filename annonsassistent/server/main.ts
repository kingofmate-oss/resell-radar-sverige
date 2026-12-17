import { networkInterfaces } from 'node:os';
import path from 'node:path';
import { createApp } from './app.ts';
import { ItemStore } from './store.ts';
import { TraderaTextSource } from './traderaTextSource.ts';

const PORT = 5170;
const root = path.join(import.meta.dirname, '..');

const app = createApp({
  store: new ItemStore(path.join(root, 'data')),
  textSource: new TraderaTextSource({ profileDir: path.join(root, 'data', 'chrome-profil') }),
  clientDir: path.join(root, 'dist'),
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Annonsassistent körs. På den här datorn: http://localhost:${PORT}`);
  for (const nets of Object.values(networkInterfaces()))
    for (const net of nets ?? [])
      if (net.family === 'IPv4' && !net.internal) console.log(`Öppna på telefonen: http://${net.address}:${PORT}`);
  console.log('Stäng det här fönstret för att stänga av appen.');
});

server.requestTimeout = 15 * 60 * 1000; // stora mobilbilder över wifi kan ta tid

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Appen körs redan (port ${PORT} används). Stäng det andra fönstret och försök igen.`);
  } else {
    console.error('Appen kunde inte starta:', err.message);
  }
  process.exit(1);
});
