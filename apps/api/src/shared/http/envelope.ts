import type { ErrorEnvelope, ErrorType } from '@portfolio/shared/core';

/** The error envelope (docs/api/api-contract.md §2). `message` is English, for developers only. */
export function errorEnvelope(type: ErrorType, message: string, requestId: string): ErrorEnvelope {
  return { success: false, error: { type, message, requestId } };
}
