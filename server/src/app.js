import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { stripeWebhook } from './controllers/stripeController.js';
import { errorHandler, notFound } from './middleware/errors.js';
import routes from './routes/index.js';

export function createApp() {
  const app = express();

  if (env.isProduction) app.set('trust proxy', 1);

  app.use(helmet());
  app.use(cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin) return callback(null, true);

      if (env.clientUrls.includes(origin)) return callback(null, true);

      if (!env.isProduction && /^http:\/\/(?:localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}):\d+$/.test(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Origin is not allowed by CORS'));
    },
  }));

  app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

  app.use(express.json({ limit: '8mb' }));
  app.use((req, _res, next) => {
    req.body ??= {};
    next();
  });
  app.use(cookieParser());

  app.use('/api', routes);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}