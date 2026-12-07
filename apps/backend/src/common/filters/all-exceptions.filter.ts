import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import { captureServerError } from '../observability/sentry';

/**
 * Filtro global de excepciones.
 *
 * Sin él, cualquier error no-HTTP (por ejemplo, uno de Prisma) llegaba al
 * cliente como un `500 Internal server error` sin contexto y sin traza
 * completa en el log, lo que hacía muy difícil diagnosticar fallos.
 *
 * - Traduce los errores conocidos de Prisma a códigos HTTP correctos.
 * - Registra siempre método, ruta y causa real.
 * - No filtra detalles internos al cliente fuera de desarrollo.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { status, message, details } = this.describe(exception);

    const isServerError = status >= HttpStatus.INTERNAL_SERVER_ERROR;
    const logLine = `${request.method} ${request.originalUrl} -> ${status}: ${message}`;

    if (isServerError) {
      this.logger.error(logLine, exception instanceof Error ? exception.stack : undefined);
      // Solo 5xx / errores no controlados (nunca 4xx) llegan a Sentry.
      captureServerError(exception, (request as Request & { user?: any }).user);
    } else {
      this.logger.warn(logLine);
    }

    const exposeDetails = process.env.NODE_ENV !== 'production';

    response.status(status).json({
      statusCode: status,
      message: isServerError && !exposeDetails ? 'Internal server error' : message,
      ...(exposeDetails && details ? { details } : {}),
      path: request.originalUrl,
      timestamp: new Date().toISOString(),
    });
  }

  private describe(exception: unknown): {
    status: number;
    message: string;
    details?: unknown;
  } {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();

      return {
        status: exception.getStatus(),
        message: typeof body === 'string' ? body : ((body as any)?.message ?? exception.message),
        details: typeof body === 'object' ? body : undefined,
      };
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      return this.describePrismaError(exception);
    }

    if (exception instanceof Prisma.PrismaClientValidationError) {
      return {
        status: HttpStatus.BAD_REQUEST,
        message: 'Consulta inválida a la base de datos',
        details: exception.message,
      };
    }

    if (exception instanceof Error) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        message: exception.message,
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    };
  }

  private describePrismaError(error: Prisma.PrismaClientKnownRequestError) {
    const target = (error.meta?.target as string[] | string) ?? '';

    switch (error.code) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          message: `Ya existe un registro con ese valor${
            target ? ` (${Array.isArray(target) ? target.join(', ') : target})` : ''
          }`,
          details: error.meta,
        };
      case 'P2003':
        return {
          status: HttpStatus.BAD_REQUEST,
          message: 'Referencia inválida: el registro relacionado no existe',
          details: error.meta,
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          message: 'Registro no encontrado',
          details: error.meta,
        };
      default:
        return {
          status: HttpStatus.INTERNAL_SERVER_ERROR,
          message: `Error de base de datos (${error.code})`,
          details: error.meta ?? error.message,
        };
    }
  }
}
