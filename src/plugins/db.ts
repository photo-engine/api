import fp from 'fastify-plugin';
import { Pool } from 'pg';

// Tells TypeScript that app.db exists
declare module 'fastify' {
  interface FastifyInstance {
    db: Pool;
  }
}

interface DbPluginOptions {
  connectionString: string;
}

export const dbPlugin = fp<DbPluginOptions>((app, options, done) => {
  const pool = new Pool({ connectionString: options.connectionString });

  pool.on('error', (err) => {
    app.log.error(err, 'Unexpected error on idle database client');
  });

  app.decorate('db', pool);

  app.addHook('onClose', async () => {
    await pool.end();
  });

  done();
});
