import { z } from 'zod';

const booleanFromQuery = z.preprocess((value) => {
  if (value === undefined) {
    return true;
  }

  if (typeof value === 'string') {
    if (value === 'true') {
      return true;
    }

    if (value === 'false') {
      return false;
    }
  }

  return value;
}, z.boolean());

export const listUsersQuerySchema = z.object({
  includeSelf: booleanFromQuery.optional().default(true),
});