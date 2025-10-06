import { NumeratorService } from '../../domain/ports/NumeratorService.js';

/**
 * Implementation of the Numerator API service
 */
export class NumeratorServiceImpl extends NumeratorService {
  constructor(baseUrl) {
    super();
    this.baseUrl = baseUrl;
  }

  /**
   * Locks the ID with a timeout
   */
  async lock(timeout = 10000) {
    try {
      console.log('✓ Numerator locked pre send');
      const response = await fetch(`${this.baseUrl}/numerator/lock`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ timeout })
      });

      if (!response.ok) {
        throw new Error(`Error locking numerator: ${response.statusText}`);
      }

      console.log('✓ Numerator locked successfully');
      return await response.json();
    } catch (error) {
      console.error('Error in lock():', error);
      throw error;
    }
  }

  /**
   * Gets the current numerator value
   */
  async getValue() {
    try {
      const response = await fetch(`${this.baseUrl}/numerator`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error getting numerator: ${response.statusText}`);
      }

      const data = await response.json();
      console.log(`✓ Numerator obtained: ${data.numerator}`);
      return data.numerator;
    } catch (error) {
      console.error('Error in getValue():', error);
      throw error;
    }
  }

  /**
   * Updates the numerator value
   */
  async updateValue(value) {
    try {
      const response = await fetch(`${this.baseUrl}/numerator`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ value })
      });

      if (!response.ok) {
        throw new Error(`Error updating numerator: ${response.statusText}`);
      }

      console.log(`✓ Numerator updated to: ${value}`);
      return await response.json();
    } catch (error) {
      console.error('Error in updateValue():', error);
      throw error;
    }
  }

  /**
   * Unlocks the numerator
   */
  async unlock() {
    try {
      const response = await fetch(`${this.baseUrl}/numerator/lock`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Error unlocking numerator: ${response.statusText}`);
      }

      console.log('✓ Numerator unlocked successfully');
      return await response.json();
    } catch (error) {
      console.error('Error in unlock():', error);
      throw error;
    }
  }
}
