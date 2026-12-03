import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { z } from 'zod';
import { config } from './config.js';
import { AppError } from './errors/app-error.js';
import { errorHandler } from './middleware/error-handler.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createCategoriesRouter } from './modules/categories/categories.routes.js';
import { createRecipesRouter } from './modules/recipes/recipes.routes.js';

// Angular build output. Works from both server/src and server/dist (each is one level inside server/).
const clientDir = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  'client',
  'dist',
  'client',
  'browser',
);

z.config(z.locales.it());

export function createApp() {
  const app = express();

  if (config.isProd) {
    // Render's proxy terminates HTTPS; trust it so req.ip and req.secure reflect the real client.
    app.set('trust proxy', 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // The service worker downloads Google Fonts with fetch() to cache them for offline use.
          // A worker obeys the CSP sent with ngsw-worker.js itself, and helmet's default
          // (connect-src falls back to default-src 'self') would block those requests.
          connectSrc: ["'self'", 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'],
        },
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use('/api/auth', createAuthRouter());
  app.use('/api/recipes', createRecipesRouter());
  app.use('/api/categories', createCategoriesRouter());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'Non trovato'));
  });

  if (config.isProd) {
    app.use(express.static(clientDir));
    // SPA fallback: any non-API GET gets index.html so the Angular router can handle the URL.
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  app.use(errorHandler);

  return app;
}
