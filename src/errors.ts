/**
 * Custom error class for MonPay API errors.
 *
 * Includes the HTTP status code and raw response body when available.
 */
export class MonPayError extends Error {
  public readonly statusCode?: number;
  public readonly response?: unknown;

  constructor(message: string, statusCode?: number, response?: unknown) {
    super(message);
    this.name = "MonPayError";
    this.statusCode = statusCode;
    this.response = response;

    // Maintain proper prototype chain for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
