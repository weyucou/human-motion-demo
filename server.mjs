import express from 'express';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function createServer(port = 3737) {
  const app = express();
  app.use(express.static(__dirname));
  const server = app.listen(port);
  return server;
}
