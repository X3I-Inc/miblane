/** An error whose message is written for customers and safe to return from
 * an API. Anything else gets a generic message so internals don't leak. */
export class PublicError extends Error {}
