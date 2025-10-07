import { Transaction } from '../../domain/entities/Transaction.js';
import { Receivable } from '../../domain/entities/Receivable.js';
import { TestAndSet } from '../../domain/entities/TestAndSet.js';

/**
 * Use Case: Create Transaction
 * Contains the business logic for creating a new transaction
 */
export class CreateTransactionUseCase {
  constructor(numeratorService, transactionService, config) {
    this.numeratorService = numeratorService;
    this.transactionService = transactionService;
    this.config = config;
  }

  /**
   * Generates the timestamp in YYYYMMDDHHMMSSmmm format
   */
  generateTimestamp() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const milliseconds = String(now.getMilliseconds()).padStart(3, '0');
    
    return `${year}${month}${day}${hours}${minutes}${seconds}${milliseconds}`;
  }

  /**
   * Generates the transaction ID
   * Format: trx-{merchantId}-{numeratorID}-{timestamp}
   */
  generateTransactionId(merchantId, numeratorID) {
    const timestamp = this.generateTimestamp();
    return `trx-${merchantId}-${numeratorID}-${timestamp}`;
  }

  /**
   * Generates the receivable ID
   * Format: recv-{merchantId}-{numeratorID}-{timestamp}
   */
  generateReceivableId(merchantId, numeratorID) {
    const timestamp = this.generateTimestamp();
    return `recv-${merchantId}-${numeratorID}-${timestamp}`;
  }

  /**
   * Gets the last 4 digits of the card number
   */
  getLastFourDigits(cardNumber) {
    if (!cardNumber) return undefined;
    return cardNumber.slice(-4);
  }

  /**
   * Executes the use case to create a transaction
   * Uses test-and-set for atomic numerator increment with concurrency handling
   */
  async execute(transactionData) {
    try {
      console.log('\n=== Starting transaction creation ===');
      
      // 1. Validate transaction data first (fail fast)
      const tempTransaction = new Transaction({
        id: 'temp',
        ...transactionData
      });

      const validation = tempTransaction.validate();
      
      if (!validation.isValid) {
        return {
          success: false,
          errors: validation.errors,
          message: 'Validation error'
        };
      }

      // 2. Get the current numerator value
      console.log('1. Getting current numerator value...');
      const currentNumeratorID = await this.numeratorService.getValue();

      // 3. Atomically increment the numerator using test-and-set
      console.log('2. Atomically incrementing numerator...');
      const testAndSet = new TestAndSet({
        valueOld: currentNumeratorID,
        valueNew: currentNumeratorID + 1
      });

      const newNumeratorID = await this.executeTestAndSet(testAndSet);

      // The numerator ID to use for this transaction is the one we just reserved
      const numeratorID = newNumeratorID - 1;
      console.log(`✓ Reserved numerator ID: ${numeratorID}`);

      // 4. Generate transaction ID
      const transactionId = this.generateTransactionId(transactionData.merchantId, numeratorID);
      console.log(`3. Transaction ID generated: ${transactionId}`);

      // 5. Create the Transaction entity with the generated ID
      const transaction = new Transaction({
        id: transactionId,
        ...transactionData
      });

      // 6. Prepare transaction data to persist (only last 4 digits of card)
      const transactionToSave = {
        id: transaction.id,
        value: transaction.value,
        description: transaction.description,
        method: transaction.method,
        cardNumber: this.getLastFourDigits(transaction.cardNumber),
        cardHolderName: transaction.cardHolderName,
        cardExpirationDate: transaction.cardExpirationDate,
        cardCvv: transaction.cardCvv
      };

      // 7. Save the transaction to external API
      console.log('4. Saving transaction to external API...');
      await this.transactionService.saveTransaction(transactionToSave);

      // 8. Generate the receivable
      console.log('5. Generating receivable...');
      const receivableId = this.generateReceivableId(transactionData.merchantId, numeratorID);
      const status = Receivable.getStatusByMethod(transaction.method);
      const createDate = Receivable.getCreateDateByMethod(transaction.method);
      const subtotal = transaction.value;
      
      // Get the discount according to the method
      const discount = transaction.method === 'debit_card' 
        ? this.config.discountDebitCard 
        : this.config.discountCreditCard;
      
      const total = Receivable.calculateTotal(subtotal, discount);

      const receivable = new Receivable({
        id: receivableId,
        status,
        create_date: createDate,
        subtotal,
        discount: discount.toString(),
        total,
        transaction_id: transactionId
      });

      // 9. Save the receivable
      console.log('6. Saving receivable to external API...');
      await this.transactionService.saveReceivable(receivable);

      console.log('=== Transaction created successfully ===\n');

      // 10. Return the transaction with masked sensitive data
      return {
        success: true,
        data: {
          transaction: {
            ...transaction.maskSensitiveData(),
            id: transactionId
          },
          receivable: {
            id: receivableId,
            status,
            create_date: createDate,
            subtotal,
            discount,
            total,
            transaction_id: transactionId
          }
        },
        message: 'Transaction created successfully'
      };
    } catch (error) {
      console.error('Error creating transaction:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Error creating transaction';
      
      if (error.code === 'MAX_RETRIES_EXCEEDED') {
        errorMessage = 'Unable to create transaction due to high concurrency. Please try again.';
      } else if (error.message && error.message.includes('ECONNREFUSED')) {
        errorMessage = 'Unable to connect to external services. Please try again later.';
      }

      return {
        success: false,
        message: errorMessage,
        error: error.message
      };
    }
  }

  /**
   * Executes test-and-set operation with retry logic for concurrency handling
   * Retries on "Numerator does not match the expected old value" error
   * @param {TestAndSet} testAndSet - Object with valueOld and valueNew
   * @returns {Promise<number>} The new numerator value after successful update
   */
  async executeTestAndSet(testAndSet) {
    const MAX_RETRIES = 20;
    let retries = 0;
    
    while (retries < MAX_RETRIES) {
      try {
        const result = await this.numeratorService.testAndSet(testAndSet);
        
        if (retries > 0) {
          console.log(`✓ Test-and-set succeeded after ${retries} retries`);
        }
        
        return result;
      } catch(error) {
        retries++;
        
        // Check if the specific error
        const isConcurrencyError = error.code === 400 && 
                                   error.data && 
                                   error.data.error === "Numerator does not match the expected old value." &&
                                   error.data.currentNumerator !== undefined;
        
        if (isConcurrencyError) {
          // Update values with the currentNumerator
          const currentNumerator = error.data.currentNumerator;
          
          testAndSet.valueOld = currentNumerator;
          testAndSet.valueNew = currentNumerator + 1;
          
          if (retries > 5) {
            const backoffMs = Math.min(100 * Math.pow(2, retries - 5), 1000);
            await new Promise(resolve => setTimeout(resolve, backoffMs));
          }
        } else {
          // Different error
          console.error('Error in test-and-set:', error);
          throw error;
        }
      }
    }
    
    const error = new Error(`Max retries (${MAX_RETRIES}) exceeded for test-and-set operation. Last attempted values: old=${testAndSet.valueOld}, new=${testAndSet.valueNew}`);
    error.code = 'MAX_RETRIES_EXCEEDED';
    throw error;
  }

}
