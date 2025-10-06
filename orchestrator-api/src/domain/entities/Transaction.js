/**
 * Domain Entity: Transaction
 * Represents a merchant payment transaction
 */
export class Transaction {
  constructor({
    id,
    merchantId,
    value,
    description,
    method,
    cardNumber,
    cardHolderName,
    cardExpirationDate,
    cardCvv,
    createdAt
  }) {
    this.id = id;
    this.merchantId = merchantId;
    this.value = value;
    this.description = description;
    this.method = method;
    this.cardNumber = cardNumber;
    this.cardHolderName = cardHolderName;
    this.cardExpirationDate = cardExpirationDate;
    this.cardCvv = cardCvv;
    this.createdAt = createdAt || new Date();
  }

  /**
   * Validates that the transaction has all required fields
   */
  validate() {
    const errors = [];

    if (!this.merchantId) {
      errors.push('merchantId is required');
    }

    if (!this.value) {
      errors.push('value is required');
    }

    if (this.value && (isNaN(parseFloat(this.value)) || parseFloat(this.value) <= 0)) {
      errors.push('value must be a number greater than 0');
    }

    if (!this.description) {
      errors.push('description is required');
    }

    if (!this.method) {
      errors.push('method is required');
    }

    const validMethods = ['credit_card', 'debit_card', 'cash', 'bank_transfer'];
    if (this.method && !validMethods.includes(this.method)) {
      errors.push(`method must be one of: ${validMethods.join(', ')}`);
    }

    if (this.method === 'credit_card' || this.method === 'debit_card') {
      if (!this.cardNumber) {
        errors.push('cardNumber is required for card payments');
      }

      if (!this.cardHolderName) {
        errors.push('cardHolderName is required for card payments');
      }

      if (!this.cardExpirationDate) {
        errors.push('cardExpirationDate is required for card payments');
      }

      if (!this.cardCvv) {
        errors.push('cardCvv is required for card payments');
      }

      // Validate expiration date format (MM/YY)
      if (this.cardExpirationDate && !/^\d{2}\/\d{2}$/.test(this.cardExpirationDate)) {
        errors.push('cardExpirationDate must have MM/YY format');
      }

      // Validate that the card is not expired
      if (this.cardExpirationDate && /^\d{2}\/\d{2}$/.test(this.cardExpirationDate)) {
        const [month, year] = this.cardExpirationDate.split('/');
        // Card is valid until the last day of the expiration month
        const expirationDate = new Date(2000 + parseInt(year), parseInt(month), 0, 23, 59, 59);
        const currentDate = new Date();
        
        if (expirationDate < currentDate) {
          errors.push('The card is expired');
        }
      }

      if (this.cardCvv && !/^\d{3,4}$/.test(this.cardCvv)) {
        errors.push('cardCvv must have 3 or 4 digits');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Masks sensitive card data
   */
  maskSensitiveData() {
    return {
      ...this,
      cardNumber: this.cardNumber ? `****${this.cardNumber.slice(-4)}` : undefined,
      cardCvv: this.cardCvv ? '***' : undefined
    };
  }
}
