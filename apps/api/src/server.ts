import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, env.host, () => {
  console.info(
    `AI Risk Lab API running at http://${env.host}:${env.port}`
  );

  console.info(`Environment: ${env.nodeEnv}`);
});
