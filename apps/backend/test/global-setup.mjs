import 'dotenv/config';
import { execFileSync } from 'node:child_process';

/**
 * Points the tests at their own database, so they never touch development
 * data, and applies every migration to it. Prisma creates it when missing.
 */
export default function globalSetup() {
  process.env.BACKEND_DB_NAME = `${process.env.BACKEND_DB_NAME}_test`;

  execFileSync('node_modules/.bin/prisma', ['migrate', 'deploy'], {
    stdio: 'inherit',
  });
}
