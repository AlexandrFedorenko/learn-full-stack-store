import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { AppConfig } from '../config/app-config.service';

export const UPLOAD_DIR = join(process.cwd(), 'uploads');
const MAX_SIZE = 2 * 1024 * 1024;

/**
 * Local-disk storage. Swap for an S3/Supabase driver in production by
 * keeping the same two-method contract.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  constructor(private readonly config: AppConfig) {}

  async saveImage(file: Express.Multer.File | undefined): Promise<string> {
    if (!file) throw new BadRequestException('Image is required');
    if (!file.mimetype.startsWith('image/')) throw new BadRequestException('File must be an image');
    if (file.size > MAX_SIZE) throw new BadRequestException('Image must be less than 2 MB');

    await mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${Date.now()}-${randomUUID()}${extname(file.originalname).toLowerCase() || '.jpg'}`;
    await writeFile(join(UPLOAD_DIR, name), file.buffer);
    return `${this.config.get('API_PUBLIC_URL')}/uploads/${name}`;
  }

  async remove(url: string) {
    const prefix = `${this.config.get('API_PUBLIC_URL')}/uploads/`;
    if (!url.startsWith(prefix)) return; // external (seed) image – nothing to delete
    const name = url.slice(prefix.length);
    if (name.includes('/') || name.includes('..')) return;
    await unlink(join(UPLOAD_DIR, name)).catch((e) => this.logger.warn(`Could not delete ${name}: ${e}`));
  }
}
