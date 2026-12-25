import {
  BadRequestException,
  ConflictException,
  HttpException,
  UnauthorizedException,
  type ArgumentsHost,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter';

function serialize(exception: unknown): { status?: number; body?: unknown } {
  const result: { status?: number; body?: unknown } = {};

  const response = {
    status(code: number) {
      result.status = code;

      return this;
    },
    json(body: unknown) {
      result.body = body;
    },
  };

  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ method: 'GET', path: '/notes' }),
    }),
  } as unknown as ArgumentsHost;

  new AllExceptionsFilter().catch(exception, host);

  return result;
}

describe('AllExceptionsFilter', () => {
  it.each([
    [new UnauthorizedException(), 401, 'UNAUTHORIZED', 'Unauthorized'],
    [new ConflictException('Taken'), 409, 'CONFLICT', 'Taken'],
    [new HttpException('Teapot', 418), 418, 'UNKNOWN', 'Teapot'],
    [
      new HttpException({ reason: 'x' }, 400),
      400,
      'BAD_REQUEST',
      'Http Exception',
    ],
  ])('serializes %s', (exception, status, code, message) => {
    expect(serialize(exception)).toEqual({
      status,
      body: { error: { code, message, details: {} } },
    });
  });

  it('joins validation messages', () => {
    const exception = new BadRequestException(['title is short', 'age is low']);

    expect(serialize(exception).body).toEqual({
      error: {
        code: 'BAD_REQUEST',
        message: 'title is short, age is low',
        details: {},
      },
    });
  });

  it('logs an unexpected error with its route but keeps it from the client', () => {
    const logged: unknown[][] = [];
    const originalConsoleError = console.error;

    console.error = (...args: unknown[]) => logged.push(args);

    try {
      expect(serialize(new Error('Connection lost'))).toEqual({
        status: 500,
        body: {
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Internal server error',
            details: {},
          },
        },
      });
    } finally {
      console.error = originalConsoleError;
    }

    expect(logged).toEqual([
      [
        '[GET /notes] Unhandled exception: Connection lost',
        expect.stringContaining('Error: Connection lost'),
      ],
    ]);
  });
});
