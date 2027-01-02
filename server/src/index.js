import { connectDB } from './config/db.js';
import { env, validateProductionEnv } from './config/env.js';
import { createApp } from './app.js';

async function start() {
  validateProductionEnv(env);
  await connectDB(env.mongoUri, { isProduction: env.isProduction });
  const { app, store } = createApp();
  await store.init();

  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
