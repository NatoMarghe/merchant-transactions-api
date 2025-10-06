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
   */
  async execute(transactionData) {
    let numeratorID = null;
    let isLocked = false;

    try {
      console.log('\n=== Starting transaction creation ===');
      
      // 1. Lock the numerator
      //console.log('1. Locking numerator...');
      //await this.numeratorService.lock(10000);
      //isLocked = true;

      // 2. Get the numerator value
      console.log('2. Getting numerator value...');
      numeratorID = await this.numeratorService.getValue();

      const testAndSet = new TestAndSet({
        valueOld: numeratorID,
        valueNew: numeratorID+1
      });

      let newNumeratorID = await this.executeTestAndSet(testAndSet);

      console.log(`New ID generated: ${newNumeratorID}`);

      if(newNumeratorID != testAndSet.valueNew) {
        numeratorID = newNumeratorID-1;
      }

      console.log(`ID usage: ${numeratorID}`);

      // 3. Generate transaction ID
      const transactionId = this.generateTransactionId(transactionData.merchantId, numeratorID);
      console.log(`3. Transaction ID generated: ${transactionId}`);

      // 4. Create and validate the Transaction entity
      const transaction = new Transaction({
        id: transactionId,
        ...transactionData
      });

      const validation = transaction.validate();
      
      if (!validation.isValid) {
        // If there's a validation error, unlock before returning
        //if (isLocked) {
        //  await this.numeratorService.unlock();
        //}
        return {
          success: false,
          errors: validation.errors,
          message: 'Validation error'
        };
      }

      // 5. Prepare transaction data to save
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

      // 6. Save the transaction
      console.log('4. Saving transaction...');
      await this.transactionService.saveTransaction(transactionToSave);

      // 7. Generate receivable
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

      // 8. Save the receivable
      console.log('6. Saving receivable...');
      await this.transactionService.saveReceivable(receivable);

      // 9. Increment and update the numerator
      //console.log('7. Updating numerator...');
      //const newNumeratorValue = numeratorID + 1;
      //await this.numeratorService.updateValue(newNumeratorValue);

      // 10. Unlock the numerator
      //console.log('8. Unlocking numerator...');
      //await this.numeratorService.unlock();
      //isLocked = false;

      // Return result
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
      
      // Try to unlock the numerator if there was an error
      //if (isLocked) {
      //  try {
      //    console.log('Attempting to unlock numerator after error...');
      //    await this.numeratorService.unlock();
      //  } catch (unlockError) {
      //    console.error('Error unlocking numerator:', unlockError);
      //  }
      //}

      return {
        success: false,
        message: 'Error creating transaction',
        error: error.message
      };
    }
  }

  async executeTestAndSet(testAndSet){
    let isSet = false;
    let retries = 0;
    const MAX_RETRIES = 10;
    
    while(!isSet && retries < MAX_RETRIES) {
      try {
        const result = await this.numeratorService.testAndSet(testAndSet);
        isSet = true;
        return result;
      } catch(error) {
        retries++;
        
        if(error.code === 400 && error.data && error.data.currentNumerator !== undefined) {
          testAndSet.valueOld = error.data.currentNumerator;
          testAndSet.valueNew = error.data.currentNumerator + 1;
        } else {
          throw error;
        }
      }
    }
    
    if (retries >= MAX_RETRIES) {
      throw new Error('Max retries exceeded for test-and-set operation');
    }
  }

}
