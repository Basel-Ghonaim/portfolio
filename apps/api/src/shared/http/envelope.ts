import type {
  DataEnvelope,
  ErrorEnvelope,
  ErrorType,
  FieldErrorCode,
} from '@portfolio/shared/core';

/** The success envelope. */
export function dataEnvelope<T>(data: T): DataEnvelope<T> {
  return { success: true, data };
}

/** The error envelope. `message` is English, for developers only. */
export function errorEnvelope(
  type: ErrorType,
  message: string,
  requestId: string,
  errors?: Record<string, FieldErrorCode[]>,
): ErrorEnvelope {
  return { success: false, error: { type, message, ...(errors && { errors }), requestId } };
}
