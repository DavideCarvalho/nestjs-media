import { Attachment } from '@dudousxd/nestjs-media-core';
import { getTableConfig, pgTable, text } from 'drizzle-orm/pg-core';
import { getTableConfig as getSqliteTableConfig, sqliteTable } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';
import { attachment as sqliteAttachment } from '../attachment.column';
import { attachment } from './attachment.column';

const avatar = new Attachment({
  name: 'a.png',
  disk: 's3',
  path: 'attachments/1/a.png',
  size: 12,
  mimeType: 'image/png',
  variants: {
    thumb: {
      disk: 's3',
      path: 'attachments/1/variants/thumb.webp',
      size: 4,
      mimeType: 'image/webp',
    },
  },
  meta: { alt: 'x' },
});

const users = pgTable('users', { id: text('id').primaryKey(), avatar: attachment('avatar') });
const column = getTableConfig(users).columns.find((c) => c.name === 'avatar');

describe('attachment() (pg)', () => {
  it('is a jsonb column', () => {
    expect(column?.getSQLType()).toBe('jsonb');
  });

  it('writes the Attachment JSON and reads it back as an Attachment', () => {
    const driver = column?.mapToDriverValue(avatar);
    expect(JSON.parse(driver as string)).toEqual(avatar.toJSON());
    const back = column?.mapFromDriverValue(avatar.toJSON());
    expect(back).toBeInstanceOf(Attachment);
    expect((back as Attachment).toJSON()).toEqual(avatar.toJSON());
  });

  it('reads jsonb a driver returns as text', () => {
    const back = column?.mapFromDriverValue(JSON.stringify(avatar.toJSON()));
    expect((back as Attachment).toJSON()).toEqual(avatar.toJSON());
  });

  it('maps a missing attachment to SQL NULL both ways', () => {
    expect(column?.mapToDriverValue(null)).toBeNull();
    expect(column?.mapFromDriverValue(null)).toBeNull();
  });

  it('writes the JSON the SQLite column reads', () => {
    const sqliteUsers = sqliteTable('users', { avatar: sqliteAttachment('avatar') });
    const sqliteColumn = getSqliteTableConfig(sqliteUsers).columns[0];
    const back = sqliteColumn?.mapFromDriverValue(column?.mapToDriverValue(avatar));
    expect((back as Attachment).toJSON()).toEqual(avatar.toJSON());
  });
});
