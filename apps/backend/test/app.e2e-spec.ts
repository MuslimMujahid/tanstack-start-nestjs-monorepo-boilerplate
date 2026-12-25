import { setTimeout } from 'node:timers/promises';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/infra/prisma';
import { createTestApp } from './create-test-app';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect({ data: 'Hello World!' });
  });

  it('closes its database connections when it stops', async () => {
    const stoppedApp = await createTestApp();

    const [connection] = await stoppedApp.get(PrismaService).$queryRaw<
      [{ pid: number }]
    >`SELECT pg_backend_pid() AS pid`;

    await stoppedApp.close();

    // An idle connection would stay open for 10 seconds.
    await expect(isClosedWithin(5000, connection.pid)).resolves.toBe(true);
  });

  /** Postgres drops a connection shortly after the client closes it. */
  async function isClosedWithin(ms: number, pid: number): Promise<boolean> {
    const deadline = Date.now() + ms;

    while (Date.now() < deadline) {
      const open = await app.get(PrismaService).$queryRaw<
        unknown[]
      >`SELECT 1 FROM pg_stat_activity WHERE pid = ${pid}`;

      if (open.length === 0) {
        return true;
      }

      await setTimeout(50);
    }

    return false;
  }
});
