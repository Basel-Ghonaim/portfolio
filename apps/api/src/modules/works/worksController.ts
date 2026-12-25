import type { WorkFields, WorksOrder } from '@portfolio/shared/works';
import { KINDS, WORK_LIMITS } from '@portfolio/shared/works';
import type { RequestHandler } from 'express';
import { z } from 'zod';

import { dataEnvelope, missingOr, readBody, sendError } from '../../shared/http/index.ts';
import { isMediaAddress } from './worksRules.ts';
import type { WorksService } from './worksService.ts';

const MAX_PIXELS = 10_000;
// PostgreSQL's largest integer: a longer id is no work's.
const MAX_ID = 2_147_483_647;

/** A trimmed text of at most `max` characters. PostgreSQL cannot store a NUL. */
const text = (max: number) =>
  z
    .string({ error: missingOr('invalid_format') })
    .trim()
    .max(max, 'too_long')
    .refine((value) => !value.includes('\0'), 'invalid_format');

const optionalText = (max: number) =>
  text(max)
    .nullable()
    .transform((value) => (value === '' ? null : value));

const pixels = z
  .number({ error: missingOr('invalid_format') })
  .int('invalid_format')
  .min(1, 'out_of_range')
  .max(MAX_PIXELS, 'out_of_range');

const orderSchema: z.ZodType<WorksOrder> = z.strictObject({
  ids: z.array(z.number({ error: missingOr('invalid_format') }), {
    error: missingOr('invalid_format'),
  }),
});

/** What the owner may set, with the files held to the owner's own Cloudinary account and the site. */
function workSchema(cloudName: string | undefined) {
  const address = z
    .string({ error: missingOr('invalid_format') })
    .min(1, 'required')
    .refine((value) => isMediaAddress(value, cloudName), 'invalid_format');
  return z.strictObject({
    title: text(WORK_LIMITS.title).min(1, 'required'),
    client: optionalText(WORK_LIMITS.client),
    kind: z.enum(KINDS, { error: missingOr('invalid_choice') }),
    description: optionalText(WORK_LIMITS.description),
    titleEn: optionalText(WORK_LIMITS.title),
    descriptionEn: optionalText(WORK_LIMITS.description),
    videoUrl: address,
    clipUrl: address.nullable(),
    coverUrl: address,
    width: pixels,
    height: pixels,
    visible: z.boolean({ error: missingOr('invalid_format') }),
    showAt: z.iso.datetime({ error: missingOr('invalid_format') }).nullable(),
    note: optionalText(WORK_LIMITS.note),
  });
}

/** The id in a work's address, or undefined when no work can have it. */
function workIdOf(value: unknown): number | undefined {
  if (typeof value !== 'string' || !/^[1-9]\d{0,9}$/.test(value)) return undefined;
  const id = Number(value);
  return id <= MAX_ID ? id : undefined;
}

/** The works' request handlers. */
export function createWorksController(service: WorksService, cloudName: string | undefined) {
  const newWork = workSchema(cloudName);
  const createSchema: z.ZodType<WorkFields> = newWork;
  const changeSchema: z.ZodType<Partial<WorkFields>> = newWork.partial();

  /** GET /api/v1/works: the visible works, in order. */
  const listPublic: RequestHandler = async (_request, response) => {
    response.json(dataEnvelope(await service.listPublic()));
  };

  /** GET /api/v1/admin/works: every work, in order. */
  const listAll: RequestHandler = async (_request, response) => {
    response.json(dataEnvelope(await service.listAll()));
  };

  /** POST /api/v1/admin/works: a new work, placed first. */
  const create: RequestHandler = async (request, response) => {
    const fields = readBody(createSchema, request, response);
    if (fields === undefined) return;
    response.status(201).json(dataEnvelope(await service.create(fields)));
  };

  /** PATCH /api/v1/admin/works/:id: changes the fields it is given. */
  const update: RequestHandler = async (request, response) => {
    const fields = readBody(changeSchema, request, response);
    if (fields === undefined) return;
    const id = workIdOf(request.params.id);
    const work = id === undefined ? undefined : await service.update(id, fields);
    if (work === undefined) {
      sendError(response, 'not_found', 'No such work.');
      return;
    }
    response.json(dataEnvelope(work));
  };

  /** PUT /api/v1/admin/works/order: the works in a new order. */
  const reorder: RequestHandler = async (request, response) => {
    const order = readBody(orderSchema, request, response);
    if (order === undefined) return;
    const works = await service.reorder(order.ids);
    if (works === undefined) {
      sendError(response, 'conflict', 'The order must hold the id of every work, once.');
      return;
    }
    response.json(dataEnvelope(works));
  };

  return { listPublic, listAll, create, update, reorder };
}

export type WorksController = ReturnType<typeof createWorksController>;
