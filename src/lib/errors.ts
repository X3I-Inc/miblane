/** An error whose message is written for customers and safe to return from
 * an API. Anything else gets a generic message so internals don't leak. */
export class PublicError extends Error {}

/** The browser must fetch a fresh price and show it before trying again. */
export class StaleQuoteError extends PublicError {
  constructor(
    readonly code: "QUOTE_EXPIRED" | "PRICE_CHANGED",
    message: string,
  ) {
    super(message);
  }
}
