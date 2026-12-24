import { validateEnvironment } from './app.module';

const requiredValues = {
  BACKEND_DB_HOST: 'localhost',
  BACKEND_DB_USER: 'postgres',
  BACKEND_DB_PASSWORD: 'postgres',
  BACKEND_DB_NAME: 'app',
  BACKEND_AUTH_SECRET: 'secret',
};

function frontendUrl(config: Record<string, unknown>): unknown {
  return validateEnvironment({ ...requiredValues, ...config }).FRONTEND_URL;
}

describe('validateEnvironment', () => {
  it('uses the local frontend port when FRONTEND_URL is unset or empty', () => {
    expect(frontendUrl({})).toBe('http://localhost:3000');

    expect(frontendUrl({ FRONTEND_PORT: '4000', FRONTEND_URL: '' })).toBe(
      'http://localhost:4000',
    );
  });

  it('reduces FRONTEND_URL to its origin', () => {
    expect(frontendUrl({ FRONTEND_URL: 'https://app.example.com/' })).toBe(
      'https://app.example.com',
    );
  });

  it.each(['app.example.com', 'localhost:3000', '*', 'ftp://example.com'])(
    'rejects %s',
    (value) => {
      expect(() => frontendUrl({ FRONTEND_URL: value })).toThrow(
        'FRONTEND_URL must be an http or https URL',
      );
    },
  );
});
