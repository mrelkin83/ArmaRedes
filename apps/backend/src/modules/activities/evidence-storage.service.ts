import { randomUUID } from 'crypto';
import { createReadStream, existsSync, mkdirSync, ReadStream } from 'fs';
import { unlink, writeFile } from 'fs/promises';
import { dirname, resolve, sep } from 'path';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Almacenamiento privado de evidencias de actividades.
 *
 * Guarda bajo `UPLOADS_DIR` (por defecto `./uploads`) en `evidence/<campaignId>/`.
 * A diferencia de las fotos E-14, estas carpetas NO se exponen públicamente:
 * los archivos solo se sirven por el endpoint autenticado de descarga.
 */
@Injectable()
export class EvidenceStorageService {
  private readonly logger = new Logger(EvidenceStorageService.name);

  constructor(private readonly config: ConfigService) {}

  private get baseDir(): string {
    return resolve(this.config.get<string>('UPLOADS_DIR', './uploads'));
  }

  /** Resuelve una clave de almacenamiento evitando salir de la carpeta base. */
  private resolveKey(storageKey: string): string {
    const full = resolve(this.baseDir, storageKey);
    if (!full.startsWith(this.baseDir + sep)) {
      throw new NotFoundException('Archivo no encontrado');
    }
    return full;
  }

  /** Guarda el archivo con nombre generado por el servidor y devuelve la clave. */
  async save(campaignId: string, buffer: Buffer, extension: string): Promise<string> {
    // campaignId llega de la ruta: se sanea para impedir path traversal.
    const safeCampaign = campaignId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const storageKey = `evidence/${safeCampaign}/${randomUUID()}${extension}`;
    const fullPath = this.resolveKey(storageKey);

    const dir = dirname(fullPath);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }

    await writeFile(fullPath, buffer);
    return storageKey;
  }

  openStream(storageKey: string): ReadStream {
    const fullPath = this.resolveKey(storageKey);
    if (!existsSync(fullPath)) {
      throw new NotFoundException('El archivo de la evidencia no existe en el almacenamiento');
    }
    return createReadStream(fullPath);
  }

  async remove(storageKey: string): Promise<void> {
    try {
      await unlink(this.resolveKey(storageKey));
    } catch (error: any) {
      this.logger.warn(`No se pudo borrar ${storageKey}: ${error?.message}`);
    }
  }
}
