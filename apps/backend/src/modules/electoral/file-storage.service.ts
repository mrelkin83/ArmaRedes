import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { writeFile } from 'fs/promises';
import { extname, join } from 'path';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface UploadedImage {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

/**
 * Almacenamiento de las fotos del formulario E-14.
 *
 * Guarda en disco bajo `UPLOADS_DIR` (por defecto `./uploads`) y devuelve la
 * URL pública. El endpoint de subida existía en el frontend pero no tenía
 * implementación en el backend.
 */
@Injectable()
export class FileStorageService {
  private readonly logger = new Logger(FileStorageService.name);

  private static readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ];

  private static readonly MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

  constructor(private readonly config: ConfigService) {}

  async saveE14Photo(file: UploadedImage): Promise<{ url: string }> {
    if (!FileStorageService.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Tipo de archivo no permitido: ${file.mimetype}. Use JPG, PNG, WEBP o PDF.`,
      );
    }

    if (file.size > FileStorageService.MAX_SIZE_BYTES) {
      throw new BadRequestException('El archivo supera el límite de 10 MB');
    }

    const baseDir = this.config.get<string>('UPLOADS_DIR', './uploads');
    const targetDir = join(baseDir, 'e14');

    if (!existsSync(targetDir)) {
      mkdirSync(targetDir, { recursive: true });
    }

    // El nombre se genera en el servidor: usar el original permitiría
    // path traversal a través de `originalname`.
    const extension = this.safeExtension(file.originalname, file.mimetype);
    const filename = `${randomUUID()}${extension}`;

    await writeFile(join(targetDir, filename), file.buffer);

    const publicBase = this.config
      .get<string>('PUBLIC_UPLOADS_URL', '/uploads')
      .replace(/\/$/, '');

    this.logger.log(`Foto E-14 almacenada: ${filename}`);

    return { url: `${publicBase}/e14/${filename}` };
  }

  private safeExtension(originalName: string, mimetype: string): string {
    const byMime: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'application/pdf': '.pdf',
    };

    const fromName = extname(originalName || '').toLowerCase();

    if (/^\.[a-z0-9]{2,5}$/.test(fromName)) {
      return fromName;
    }

    return byMime[mimetype] ?? '.bin';
  }
}
