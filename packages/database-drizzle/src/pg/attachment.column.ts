import { Attachment, type AttachmentData } from '@dudousxd/nestjs-media-core';
import { customType } from 'drizzle-orm/pg-core';

/**
 * Drizzle (PostgreSQL) custom column for an Attachment value:
 * `avatar: attachment('avatar')` → stored as `jsonb`, rehydrated to an `Attachment`.
 *
 * The JSON is the same shape every adapter writes (`Attachment#toJSON()`), so a row written here
 * reads back through the SQLite column or any other ORM's mapping. A `null` attachment is SQL
 * `NULL`, not the JSON value `null`.
 */
export const attachment = customType<{ data: Attachment | null; driverData: unknown }>({
  dataType() {
    return 'jsonb';
  },
  toDriver(value: Attachment | null): unknown {
    if (!value) return null;
    return JSON.stringify(value.toJSON());
  },
  fromDriver(value: unknown): Attachment | null {
    if (value === null || value === undefined) return null;
    // node-postgres hands jsonb back parsed; drivers that return text get parsed here.
    if (typeof value === 'string')
      return Attachment.fromJSON(JSON.parse(value) as AttachmentData | null);
    return Attachment.fromJSON(value as AttachmentData);
  },
});
