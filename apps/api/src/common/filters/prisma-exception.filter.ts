import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client';

/** Maps common Prisma errors to HTTP responses instead of 500s */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(e: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const map: Record<string, [number, string]> = {
      P2002: [HttpStatus.CONFLICT, 'Resource already exists'],
      P2025: [HttpStatus.NOT_FOUND, 'Resource not found'],
      P2003: [HttpStatus.BAD_REQUEST, 'Related resource not found'],
    };
    const [statusCode, message] = map[e.code] ?? [HttpStatus.INTERNAL_SERVER_ERROR, 'Database error'];
    res.status(statusCode).json({ statusCode, message, code: e.code });
  }
}
