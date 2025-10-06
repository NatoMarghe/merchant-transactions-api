/**
 * Defines methods to interact with the transaction persistence API
 */
export class TransactionService {
  /**
   * Saves a transaction to the external API
   */
  async saveTransaction(transaction) {
    throw new Error('Method saveTransaction() must be implemented');
  }

  /**
   * Saves a receivable to the external API
   */
  async saveReceivable(receivable) {
    throw new Error('Method saveReceivable() must be implemented');
  }
}
