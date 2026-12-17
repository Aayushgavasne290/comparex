import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message = 'An unexpected error occurred';
    let messages: string[] = [message];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const resBody = exception.getResponse();

      if (typeof resBody === 'string') {
        message = resBody;
        messages = [resBody];
        error = exception.name.replace(/Exception$/, '');
      } else if (typeof resBody === 'object' && resBody !== null) {
        const body = resBody as {
          message?: string | string[];
          error?: string;
        };
        error = body.error ?? exception.name.replace(/Exception$/, '');
        if (Array.isArray(body.message) && body.message.length > 0) {
          messages = body.message.map(String);
          message = messages[0];
        } else if (typeof body.message === 'string') {
          message = body.message;
          messages = [body.message];
        }
      }
    }

    response.status(statusCode).json({
      statusCode,
      error,
      message,
      messages,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
