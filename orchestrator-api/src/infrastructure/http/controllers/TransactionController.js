export class TransactionController {
  constructor(createTransactionUseCase) {
    this.createTransactionUseCase = createTransactionUseCase;
  }

  /**
   * POST request to create a transaction
   */
  async createTransaction(req, res) {
    try {
      const transactionData = req.body;

      // Execute the use case
      const result = await this.createTransactionUseCase.execute(transactionData);

      if (result.success) {
        return res.status(201).json({
          success: true,
          message: result.message,
          data: result.data
        });
      } else {
        return res.status(400).json({
          success: false,
          message: result.message,
          errors: result.errors
        });
      }
    } catch (error) {
      console.error('Error in TransactionController:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error.message
      });
    }
  }
}
