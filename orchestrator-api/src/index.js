import 'dotenv/config';
import { createApp } from './infrastructure/http/app.js';
import { NumeratorServiceImpl } from './infrastructure/services/NumeratorServiceImpl.js';
import { TransactionServiceImpl } from './infrastructure/services/TransactionServiceImpl.js';
import { CreateTransactionUseCase } from './application/use-cases/CreateTransactionUseCase.js';
import { TransactionController } from './infrastructure/http/controllers/TransactionController.js';

function initSetup() {
  // Configuration from environment variables
  const config = {
    numeratorApiUrl: process.env.NUMERATOR_API_URL || 'http://0.0.0.0:3000',
    transactionApiUrl: process.env.TRANSACTION_API_URL || 'http://0.0.0.0:8080',
    discountDebitCard: parseFloat(process.env.DISCOUNT_DEBIT_CARD || '2'),
    discountCreditCard: parseFloat(process.env.DISCOUNT_CREDIT_CARD || '4')
  };

  // Services
  const numeratorService = new NumeratorServiceImpl(config.numeratorApiUrl);
  const transactionService = new TransactionServiceImpl(config.transactionApiUrl);

  // Use Cases
  const createTransactionUseCase = new CreateTransactionUseCase(
    numeratorService,
    transactionService,
    config
  );

  // Controllers
  const transactionController = new TransactionController(createTransactionUseCase);

  return { transactionController, config };
}

/**
 * Start server
 */
function startServer() {
  const PORT = process.env.PORT || 3030;
  
  const { transactionController, config } = initSetup();

  const app = createApp(transactionController);

  app.listen(PORT, () => {
    console.log(`orchestrator-api is running on http://localhost:${PORT}`);
  });
}

startServer();
