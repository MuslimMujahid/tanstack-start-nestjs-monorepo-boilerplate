import { randomUUID } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import { App } from 'supertest/types';
import { createTestApp } from './create-test-app';

const PASSWORD = 'correct-horse-battery';

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  let frontendUrl: string;

  beforeAll(async () => {
    app = await createTestApp();
    frontendUrl = app.get(ConfigService).getOrThrow<string>('FRONTEND_URL');
  });

  afterAll(async () => {
    await app.close();
  });

  /** A browser on the frontend: it sends its origin and keeps its cookies. */
  function openBrowser() {
    return request.agent(app.getHttpServer()).set('Origin', frontendUrl);
  }

  /** The database outlives the test run, so every user gets a new email. */
  async function signUp(name: string) {
    const browser = openBrowser();
    const email = `${randomUUID()}@example.com`;

    await browser
      .post('/api/auth/sign-up/email')
      .send({ name, email, password: PASSWORD })
      .expect(200);

    return { browser, email };
  }

  it('rejects signed-out requests', () => {
    return request(app.getHttpServer())
      .get('/users/me')
      .expect(401)
      .expect({
        error: { code: 'UNAUTHORIZED', message: 'Unauthorized', details: {} },
      });
  });

  it('gives each signed-in user their own record', async () => {
    const ada = await signUp('Ada');
    const bob = await signUp('Bob');

    const adaResponse = await ada.browser.get('/users/me').expect(200);
    const bobResponse = await bob.browser.get('/users/me').expect(200);

    expect(adaResponse.body).toMatchObject({
      data: { name: 'Ada', email: ada.email },
    });

    expect(bobResponse.body).toMatchObject({
      data: { name: 'Bob', email: bob.email },
    });
  });

  it('starts a session when an existing user signs in', async () => {
    const { email } = await signUp('Ada');
    const browser = openBrowser();

    await browser
      .post('/api/auth/sign-in/email')
      .send({ email, password: PASSWORD })
      .expect(200);

    const response = await browser.get('/users/me').expect(200);

    expect(response.body).toMatchObject({ data: { email } });
  });

  it('refuses a session cookie after its user signs out', async () => {
    const { email } = await signUp('Ada');

    const signIn = await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set('Origin', frontendUrl)
      .send({ email, password: PASSWORD })
      .expect(200);

    // Sent by hand, because signing out also clears a browser's own copy.
    const cookie = signIn.get('Set-Cookie') ?? [];

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Cookie', cookie)
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/auth/sign-out')
      .set('Origin', frontendUrl)
      .set('Cookie', cookie)
      .expect(200);

    await request(app.getHttpServer())
      .get('/users/me')
      .set('Cookie', cookie)
      .expect(401);
  });

  it('refuses sign-in from an origin other than the frontend', async () => {
    const { email } = await signUp('Ada');

    await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set('Origin', 'https://evil.example')
      .send({ email, password: PASSWORD })
      .expect(403);
  });
});
