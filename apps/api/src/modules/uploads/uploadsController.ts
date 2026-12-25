import { UPLOAD_KINDS } from '@portfolio/shared/admin';
import type { RequestHandler } from 'express';
import { z } from 'zod';

import { dataEnvelope, missingOr, readBody, sendError } from '../../shared/http/index.ts';
import type { UploadsService } from './uploadsService.ts';

const uploadSchema = z.strictObject({
  kind: z.enum(UPLOAD_KINDS, { error: missingOr('invalid_choice') }),
  light: z.boolean({ error: missingOr('invalid_format') }).default(false),
});

/** The uploads' request handler. */
export function createUploadsController(service: UploadsService) {
  /** POST /api/v1/admin/uploads: a ticket for one file. */
  const createTicket: RequestHandler = (request, response) => {
    const body = readBody(uploadSchema, request, response);
    if (body === undefined) return;
    const ticket = service.createTicket(body);
    if (ticket === undefined) {
      sendError(response, 'service_unavailable', 'CLOUDINARY_URL is not set.');
      return;
    }
    response.status(201).json(dataEnvelope(ticket));
  };
  return { createTicket };
}

export type UploadsController = ReturnType<typeof createUploadsController>;
