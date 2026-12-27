// npm run dev:local
// Runs the site on this machine without installing PostgreSQL: an embedded database (PGlite) is started
// on 127.0.0.1, its tables are created on the first run, and then the normal `npm run dev` server starts
// against it. The data lives in tools/devdb-data (not committed). For testing only; production uses the
// SQL_* settings in .env.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbPort = Number(process.env.LOCAL_DB_PORT || 5433);
const env = {
  ...process.env,
  SQL_HOST: '127.0.0.1',
  PGPORT: String(dbPort),
  SQL_DB_NAME: 'postgres',
  SQL_USER: 'postgres',
  SQL_PASSWORD: 'postgres',
  SQL_ADMIN_USER: 'postgres',
  SQL_ADMIN_PASSWORD: 'postgres',
};

const db = await PGlite.create(path.join(root, 'tools', 'devdb-data'));
const server = new PGLiteSocketServer({ db, port: dbPort, host: '127.0.0.1', maxConnections: 20 });
await server.start();
console.log(`[dev:local] database on 127.0.0.1:${dbPort} (tools/devdb-data)`);

const hasTables = await db.query("select to_regclass('public.products') as t");
if (!hasTables.rows[0]?.t) {
  console.log('[dev:local] first run: creating the tables');
  // not spawnSync: this process is the database, so it must keep answering while drizzle-kit runs
  const code = await new Promise((resolve) => {
    const push = spawn('npx', ['drizzle-kit', 'push', '--config', 'src/db/drizzle.config.ts', '--force'], {
      cwd: root, env, stdio: 'inherit', shell: true,
    });
    push.on('exit', resolve);
  });
  if (code !== 0) {
    console.error('[dev:local] could not create the tables');
    process.exit(1);
  }
}

const app = spawn('npm', ['run', 'dev'], { cwd: root, env, stdio: 'inherit', shell: true });
const stop = async () => {
  app.kill();
  await server.stop().catch(() => {});
  await db.close().catch(() => {});
  process.exit(0);
};
app.on('exit', stop);
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
