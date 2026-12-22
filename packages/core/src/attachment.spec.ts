import { Readable } from 'node:stream';
import { storageOf } from '@dudousxd/nestjs-media-testing';
import { InMemoryDisk, type Storage } from '@nestjs/storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Attachment, AttachmentManager } from './attachment';
import type { ImageProcessor } from './image-processor';

let disk: InMemoryDisk;
let storage: Storage;
let ids: number;

const processor = (): ImageProcessor => ({
  convert: vi.fn(async (_input, preset) => ({
    data: Buffer.from(`${preset.name}-data`),
    format: 'webp',
    contentType: 'image/webp',
  })),
});

function manager(imageProcessor?: ImageProcessor) {
  ids = 0;
  return new AttachmentManager({
    storage,
    ...(imageProcessor ? { imageProcessor } : {}),
    idGenerator: () => `att-${++ids}`,
  });
}

beforeEach(() => {
  disk = new InMemoryDisk();
  storage = storageOf({ local: disk }, 'local');
});

describe('AttachmentManager', () => {
  it('createFromFile uploads bytes and returns a value object', async () => {
    const att = await manager().createFromFile({
      fileName: 'avatar.png',
      mimeType: 'image/png',
      contents: Buffer.from('bytes'),
    });
    expect(att.name).toBe('avatar.png');
    expect(att.disk).toBe('local');
    expect(att.path).toBe('attachments/att-1/avatar.png');
    expect(att.size).toBe(5);
    expect(await disk.getText(att.path)).toBe('bytes');
  });

  it('generates variants when presets + a processor are given', async () => {
    const proc = processor();
    const att = await manager(proc).createFromFile(
      { fileName: 'a.png', mimeType: 'image/png', contents: Buffer.from('img') },
      { variants: [{ name: 'thumb', width: 100 }] },
    );
    expect(att.variants.thumb?.path).toBe('attachments/att-1/variants/thumb.webp');
    expect(await disk.getText(att.variants.thumb?.path ?? '')).toBe('thumb-data');
    expect(proc.convert).toHaveBeenCalledTimes(1);
  });

  it('converts a Buffer without reading it back, and a stream after one read', async () => {
    const read = vi.spyOn(disk, 'getBuffer');
    const file = { fileName: 'a.png', mimeType: 'image/png' };
    const variants = [{ name: 'thumb' }, { name: 'og' }];
    const att = await manager(processor()).createFromFile(
      { ...file, contents: Buffer.from('img') },
      { variants },
    );
    expect(read).not.toHaveBeenCalled();
    expect(Object.keys(att.variants)).toEqual(['thumb', 'og']);
    await manager(processor()).createFromFile(
      { ...file, contents: Readable.from([Buffer.from('img')]) },
      { variants },
    );
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps the last of two variants with one name', async () => {
    const att = await manager({
      async convert(_input, preset) {
        // The first is slower: in parallel it would land last.
        await new Promise((resolve) => setTimeout(resolve, preset.width === 1 ? 10 : 1));
        return { data: Buffer.from(`w${preset.width}`), format: 'webp', contentType: 'image/webp' };
      },
    }).createFromFile(
      { fileName: 'a.png', mimeType: 'image/png', contents: Buffer.from('img') },
      {
        variants: [
          { name: 'thumb', width: 1 },
          { name: 'thumb', width: 2 },
        ],
      },
    );
    expect(await disk.getText(att.variants.thumb?.path ?? '')).toBe('w2');
  });

  it('round-trips through toJSON / fromJSON', () => {
    const att = new Attachment({
      name: 'a.png',
      disk: 'local',
      path: 'p',
      size: 1,
      mimeType: 'image/png',
      variants: { thumb: { disk: 'local', path: 'v', size: 1, mimeType: 'image/webp' } },
      meta: { alt: 'x' },
    });
    const back = Attachment.fromJSON(JSON.parse(JSON.stringify(att.toJSON())));
    expect(back?.path).toBe('p');
    expect(back?.variants.thumb?.path).toBe('v');
    expect(Attachment.fromJSON(null)).toBeNull();
  });

  it('delete removes the file and its variants', async () => {
    const att = await manager(processor()).createFromFile(
      { fileName: 'a.png', mimeType: 'image/png', contents: Buffer.from('img') },
      { variants: [{ name: 'thumb', width: 100 }] },
    );
    await manager().delete(att);
    expect(await disk.exists(att.path)).toBe(false);
    expect(await disk.exists(att.variants.thumb?.path ?? '')).toBe(false);
  });

  it('uses a provided id instead of a generated uuid, so re-creates overwrite the same key', async () => {
    const input = {
      fileName: 'af1800.pdf',
      mimeType: 'application/pdf',
      contents: Buffer.from('a'),
    };

    const first = await manager().createFromFile(input, {
      keyPrefix: 'base/date/inspections',
      id: 'insp-1',
    });
    expect(first.path).toBe('base/date/inspections/insp-1/af1800.pdf');

    const second = await manager().createFromFile(
      { ...input, contents: Buffer.from('bb') },
      { keyPrefix: 'base/date/inspections', id: 'insp-1' },
    );
    expect(second.path).toBe('base/date/inspections/insp-1/af1800.pdf');
    // Same key: only one object exists, holding the latest bytes.
    expect(await disk.getText(second.path)).toBe('bb');
  });

  it('throws for an unknown variant on url()', async () => {
    const publicDisk = new InMemoryDisk({ publicUrl: 'https://cdn' });
    storage = storageOf({ local: publicDisk }, 'local');
    const att = await manager().createFromFile({
      fileName: 'a.png',
      mimeType: 'image/png',
      contents: Buffer.from('x'),
    });
    expect(await manager().url(att)).toBe(`https://cdn/${att.path}`);
    await expect(manager().url(att, 'nope')).rejects.toThrow(/variant/);
  });
});
