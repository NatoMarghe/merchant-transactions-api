/**
 * Port (interface) for the numerator service
 * Defines methods to interact with the Numerator API
 */
export class NumeratorService {
  /**
   * Locks the numerator with a timeout
   */
  async lock(timeout) {
    throw new Error('Method lock() must be implemented');
  }

  /**
   * Gets the current numerator value
   */
  async getValue() {
    throw new Error('Method getValue() must be implemented');
  }

  /**
   * Updates the numerator value
   */
  async updateValue(value) {
    throw new Error('Method updateValue() must be implemented');
  }

  /**
   * Unlocks the numerator
   */
  async unlock() {
    throw new Error('Method unlock() must be implemented');
  }

  /**
   * test-and-set operation on the numerator
   */
  async testAndSet(testAndSet) {
    throw new Error('Method testAndSet() must be implemented');
  }
}
