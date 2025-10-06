import { Router } from 'express';

/**
 * Transaction routes configuration
 */
export function createTransactionRoutes(transactionController) {
  const router = Router();

  // POST /api/transactions - Create a new transaction
  router.post('/', (req, res) => transactionController.createTransaction(req, res));

  return router;
}
