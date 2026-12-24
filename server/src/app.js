import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { handleErrors } from './middleware/errors.js';
import { requireUser } from './middleware/requireUser.js';
import { authRoutes } from './routes/auth.js';
import { notificationRoutes } from './routes/notifications.js';
import { shareRoutes } from './routes/shares.js';
import { trackerRoutes } from './routes/tracker.js';
import { widgetRoutes } from './routes/widget.js';

const CLIENT_BUILD = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../client/dist',
);

export function createApp(config) {
  const app = express();

  // Render sits in front of the app, so the visitor's IP arrives in a header.
  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: { upgradeInsecureRequests: config.isProduction ? [] : null },
      },
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes(config));
  app.use('/api/tracker', requireUser(config), trackerRoutes(config));
  app.use('/api/notifications', requireUser(config), notificationRoutes(config));
  app.use('/api/shares', shareRoutes(config));
  app.use('/api/widget', widgetRoutes(config));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  app.use(express.static(CLIENT_BUILD));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(CLIENT_BUILD, 'index.html')));

  app.use(handleErrors);
  return app;
}
