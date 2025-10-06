import express from 'express';
import cors from 'cors';
import { createTransactionRoutes } from './routes/transactionRoutes.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';

/**
 * Configs application
 */
export function createApp(transactionController) {
  const app = express();

  // Global middlewares
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Logging
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });

  // API routes
  app.use('/api/transactions', createTransactionRoutes(transactionController));

  // Not found routes handler
  app.use(notFoundHandler);

  // Error handler
  app.use(errorHandler);

  return app;
}
