// The API's error envelope (docs/api/api-contract.md §2–3). Types only: the server builds it, and
// the web reads it.

/** The error types, each with its HTTP status (docs/api/api-contract.md §3). */
export type ErrorType =
  | 'bad_request'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'payload_too_large'
  | 'unsupported_media_type'
  | 'validation'
  | 'rate_limit'
  | 'server'
  | 'service_unavailable';

/** The body of every error response. `message` is English, for developers and logs only. */
export type ErrorEnvelope = {
  success: false;
  error: {
    type: ErrorType;
    code?: string;
    message: string;
    errors?: Record<string, string[]>;
    requestId: string;
  };
};
