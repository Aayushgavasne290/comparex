import { BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';

export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024;
export const UPLOADS_MEDIA_DIR = path.resolve(
  process.cwd(),
  'uploads',
  'media',
);

export interface ValidatedUploadedImage {
  ext: '.png' | '.jpg' | '.webp';
  mime: 'image/png' | 'image/jpeg' | 'image/webp';
}

export interface UploadedBinaryFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

/**
 * Verifies image payload using magic byte signatures rather than client filename or MIME header.
 */
export function detectValidatedImageType(
  buffer: Buffer,
): ValidatedUploadedImage {
  if (!buffer || buffer.length < 12) {
    throw new BadRequestException(
      'Uploaded image is empty or corrupted. Only PNG, JPG, and WebP are allowed.',
    );
  }
  if (buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
    throw new BadRequestException(
      'Uploaded image exceeds the 2 MB maximum size limit.',
    );
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: '.png', mime: 'image/png' };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: '.jpg', mime: 'image/jpeg' };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: '.webp', mime: 'image/webp' };
  }

  throw new BadRequestException(
    'Invalid file content. Only PNG, JPG, and WebP images (up to 2 MB) are permitted.',
  );
}

export async function saveValidatedUploadImage(
  file: UploadedBinaryFile | undefined,
): Promise<{ url: string; mime: string; size: number }> {
  if (!file || !file.buffer) {
    throw new BadRequestException('Please choose a PNG, JPG, or WebP file.');
  }

  const detected = detectValidatedImageType(file.buffer);
  await fs.mkdir(UPLOADS_MEDIA_DIR, { recursive: true });
  const fileName = `${crypto.randomUUID()}${detected.ext}`;
  const targetPath = path.join(UPLOADS_MEDIA_DIR, fileName);
  await fs.writeFile(targetPath, file.buffer);

  return {
    url: `/uploads/media/${fileName}`,
    mime: detected.mime,
    size: file.buffer.length,
  };
}
