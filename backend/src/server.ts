import { createApp } from './app';
import { config } from './config';
import { openDb } from './db';

const db = openDb(config.dbPath);
const { app } = createApp({ db, jwtSecret: config.jwtSecret, corsOrigin: config.corsOrigin });
app.listen(config.port, () => console.log(`API listening on http://localhost:${config.port}`));
