// The API's envelopes (docs/product.md). Types only: the server builds them, and the web reads them.

/** The body of every successful response that has one. */
export type DataEnvelope<T> = { success: true; data: T };

/** The error types, each with its HTTP status in the comment beside it. */
export type ErrorType =
  | 'bad_request' // 400
  | 'unauthorized' // 401: no valid session
  | 'forbidden' // 403: a write from another origin
  | 'not_found' // 404
  | 'conflict' // 409
  | 'payload_too_large' // 413
  | 'unsupported_media_type' // 415
  | 'validation' // 422: `errors` names each field
  | 'rate_limit' // 429
  | 'server' // 500
  | 'service_unavailable'; // 503: a service that is not set up, or does not answer

/** What is wrong with one field of a refused request. */
export type FieldErrorCode =
  'required' | 'too_long' | 'invalid_format' | 'out_of_range' | 'invalid_choice';

/** The body of every error response. `message` is English, for developers and logs only. */
export type ErrorEnvelope = {
  success: false;
  error: {
    type: ErrorType;
    code?: string;
    message: string;
    errors?: Record<string, FieldErrorCode[]>;
    requestId: string;
  };
};
