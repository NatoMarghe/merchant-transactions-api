import { TransactionService } from '../../domain/ports/TransactionService.js';

/**
 * Implementation of the transaction service
 */
export class TransactionServiceImpl extends TransactionService {
  constructor(baseUrl) {
    super();
    this.baseUrl = baseUrl;
  }

  /**
   * Saves a transaction
   */
  async saveTransaction(transaction) {
    try {
      const response = await fetch(`${this.baseUrl}/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(transaction)
      });

      if (!response.ok) {
        throw new Error(`Error saving transaction: ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`✓ Transaction saved: ${transaction.id}`);
      return data;
    } catch (error) {
      console.error('Error in saveTransaction():', error);
      throw error;
    }
  }

  /**
   * Saves a receivable to the external API
   */
  async saveReceivable(receivable) {
    try {
      const response = await fetch(`${this.baseUrl}/receivables`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(receivable)
      });

      if (!response.ok) {
        throw new Error(`Error saving receivable: ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`✓ Receivable saved: ${receivable.id}`);
      return data;
    } catch (error) {
      console.error('Error in saveReceivable():', error);
      throw error;
    }
  }
}
