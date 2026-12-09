/**
 * An error with an HTTP status that is safe to show to the user.
 * `fields` (optional) maps form fields to messages, e.g. { email: 'Please enter a valid email address.' }.
 */
export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}