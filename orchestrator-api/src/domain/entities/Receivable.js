/**
 * Domain Entity: Receivable
 * Represents a receivable record associated with a transaction
 */
export class Receivable {
  constructor({
    id,
    status,
    create_date,
    subtotal,
    discount,
    total,
    transaction_id
  }) {
    this.id = id;
    this.status = status;
    this.create_date = create_date;
    this.subtotal = subtotal;
    this.discount = discount;
    this.total = total;
    this.transaction_id = transaction_id;
  }

  /**
   * Calculates the total by applying the discount to the subtotal
   * total = subtotal - (subtotal * discount / 100)
   */
  static calculateTotal(subtotal, discount) {
    const subtotalNum = parseFloat(subtotal);
    const discountNum = parseFloat(discount);
    const total = subtotalNum - (subtotalNum * discountNum / 100);
    return total.toFixed(2);
  }

  /**
   * Determines the status based on the payment method
   */
  static getStatusByMethod(method) {
    return method === 'debit_card' ? 'paid' : 'waiting_funds';
  }

  /**
   * Calculates the creation date based on the payment method
   */
  static getCreateDateByMethod(method) {
    const now = new Date();
    
    if (method === 'credit_card') {
      now.setDate(now.getDate() + 30);
    }
    
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    
    return `${day}/${month}/${year}`;
  }
}
