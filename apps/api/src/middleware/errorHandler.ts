import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { Logger } from 'pino';
import { AppError, badRequest, kebab, notFound, titleOf } from '../errors';

export const notFoundHandler: RequestHandler = (_req, _res, next) => next(notFound());

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err: unknown, req, res, _next) => {
    let app: AppError | null = null;
    if (err instanceof AppError) app = err;
    else if (typeof err === 'object' && err !== null && 'type' in err) {
      // body-parser errors (bad JSON, body too large)
      const t = (err as { type: string }).type;
      if (
        t === 'entity.parse.failed' ||
        t === 'entity.too.large' ||
        t === 'charset.unsupported' ||
        t === 'request.aborted'
      ) {
        app = badRequest(
          [],
          t === 'entity.too.large'
            ? 'Request body is too large.'
            : t === 'request.aborted'
              ? 'The upload was cut off before it finished.'
              : 'Request body is not valid JSON.',
        );
      }
    }
    if (!app) {
      logger.error({ err, reqId: req.id }, 'unhandled error');
      app = new AppError('INTERNAL', 'Something went wrong on our side.');
    }
    if (app.extra.retryAfter) res.setHeader('Retry-After', String(app.extra.retryAfter));
    res
      .status(app.status)
      .type('application/problem+json')
      .json({
        type: `/problems/${kebab(app.code)}`,
        title: titleOf(app.code),
        status: app.status,
        detail: app.message,
        code: app.code,
        ...(app.extra.reason && { reason: app.extra.reason }),
        ...(app.extra.errors && { errors: app.extra.errors }),
        ...(app.extra.current !== undefined && { current: app.extra.current }),
        ...(app.extra.itemId !== undefined && { itemId: app.extra.itemId }),
      });
  };
}
