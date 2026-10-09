import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { parse } from 'csv-parse/sync';
import * as bcrypt from 'bcrypt';
import { Role } from '@prisma/client';

interface CsvUserRow {
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  documento: string;
  rol: string;
  territorio?: string;
  reclutador?: string;
}

export interface ImportResult {
  success: number;
  failed: number;
  errors: ImportError[];
  users: any[];
}

interface ImportError {
  row: number;
  email: string;
  error: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ImportError[];
  preview: CsvUserRow[];
  totalRows: number;
}

@Injectable()
export class UsersImportService {
  private readonly logger = new Logger(UsersImportService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Validate CSV file and return preview
   */
  async validateCsvFile(
    fileBuffer: Buffer,
    campaignId: string,
  ): Promise<ValidationResult> {
    try {
      const campaign = await this.prisma.campaign.findUnique({
        where: { id: campaignId },
      });

      if (!campaign) {
        throw new BadRequestException('Campaign not found');
      }

      const fileContent = fileBuffer.toString('utf-8');
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true, // Handle UTF-8 BOM
      }) as CsvUserRow[];

      const errors: ImportError[] = [];
      const preview = records.slice(0, 10); // First 10 rows for preview

      // Validate each row
      records.forEach((row, index) => {
        const rowNumber = index + 2; // +2 because index starts at 0 and row 1 is header

        // Required fields validation
        if (!row.nombre?.trim()) {
          errors.push({
            row: rowNumber,
            email: row.email || 'N/A',
            error: 'El nombre es requerido',
          });
        }

        if (!row.apellido?.trim()) {
          errors.push({
            row: rowNumber,
            email: row.email || 'N/A',
            error: 'El apellido es requerido',
          });
        }

        if (!row.email?.trim()) {
          errors.push({
            row: rowNumber,
            email: 'N/A',
            error: 'El email es requerido',
          });
        } else if (!this.isValidEmail(row.email)) {
          errors.push({
            row: rowNumber,
            email: row.email,
            error: 'Email inválido',
          });
        }

        if (!row.documento?.trim()) {
          errors.push({
            row: rowNumber,
            email: row.email || 'N/A',
            error: 'El documento es requerido',
          });
        }

        // Rol validation
        if (!row.rol?.trim()) {
          errors.push({
            row: rowNumber,
            email: row.email || 'N/A',
            error: 'El rol es requerido',
          });
        } else if (!this.isValidRole(row.rol)) {
          errors.push({
            row: rowNumber,
            email: row.email,
            error: `Rol inválido: ${row.rol}. Roles permitidos: ${Object.values(Role).join(', ')}`,
          });
        }
      });

      return {
        isValid: errors.length === 0,
        errors: errors.slice(0, 50), // Max 50 errors to avoid overwhelming
        preview,
        totalRows: records.length,
      };
    } catch (error) {
      this.logger.error('Error validating CSV file', error);
      throw new BadRequestException(
        `Error al validar archivo CSV: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Import users from CSV file
   */
  async importUsersFromCsv(
    fileBuffer: Buffer,
    campaignId: string,
    skipDuplicates = true,
    importedBy?: string,
  ): Promise<ImportResult> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new BadRequestException('Campaign not found');
    }

    const fileContent = fileBuffer.toString('utf-8');
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    }) as CsvUserRow[];

    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
      users: [],
    };

    return this.prisma.withSchema(campaign.schemaName, async () => {
      for (let i = 0; i < records.length; i++) {
        const row = records[i];
        const rowNumber = i + 2;

        try {
          // Check if user already exists
          const existingUser = await this.prisma.user.findFirst({
            where: {
              OR: [{ email: row.email }, { documentNumber: row.documento }],
            },
          });

          if (existingUser) {
            if (skipDuplicates) {
              result.errors.push({
                row: rowNumber,
                email: row.email,
                error: 'Usuario ya existe (saltado)',
              });
              result.failed++;
              continue;
            } else {
              throw new Error('Usuario ya existe');
            }
          }

          // Find recruiter if specified
          let recruiterId: string | null = null;
          if (row.reclutador?.trim()) {
            const recruiter = await this.prisma.user.findFirst({
              where: {
                OR: [
                  { email: row.reclutador },
                  { documentNumber: row.reclutador },
                ],
              },
            });

            if (!recruiter) {
              throw new Error(`Reclutador no encontrado: ${row.reclutador}`);
            }

            recruiterId = recruiter.id;
          }

          // Find territory if specified
          let territoryIds: string[] = [];
          if (row.territorio?.trim()) {
            const territory = await this.prisma.territory.findFirst({
              where: {
                OR: [{ code: row.territorio }, { name: row.territorio }],
              },
            });

            if (territory) {
              territoryIds = [territory.id];
            }
          }

          // Generate temporary password
          const tempPassword = this.generateTemporaryPassword();
          const hashedPassword = await bcrypt.hash(tempPassword, 10);

          // Create user
          const user = await this.prisma.user.create({
            data: {
              fullName: `${row.nombre.trim()} ${row.apellido.trim()}`,
              email: row.email.trim().toLowerCase(),
              phone: row.telefono?.trim() || null,
              documentType: 'CC',
              documentNumber: row.documento.trim(),
              password: hashedPassword,
              role: row.rol.toUpperCase() as Role,
              recruitedBy: recruiterId,
            },
          });

          // Assign territories if any
          if (territoryIds.length > 0) {
            await this.prisma.userTerritory.createMany({
              data: territoryIds.map((territoryId) => ({
                userId: user.id,
                territoryId,
                assignedBy: importedBy || user.id, // Use importer's ID or self-assign
              })),
            });
          }

          result.success++;
          result.users.push({
            id: user.id,
            email: user.email,
            name: user.fullName,
            tempPassword, // Include temp password in response for admin to send to user
          });

          this.logger.log(`User created: ${user.email}`);
        } catch (error) {
          result.failed++;
          result.errors.push({
            row: rowNumber,
            email: row.email,
            error: error instanceof Error ? error.message : String(error),
          });
          this.logger.error(`Error importing row ${rowNumber}`, error);
        }
      }

      this.logger.log(
        `Import completed: ${result.success} success, ${result.failed} failed`,
      );

      return result;
    });
  }

  /**
   * Download CSV template
   */
  getCsvTemplate(): string {
    return `nombre,apellido,email,telefono,documento,rol,territorio,reclutador
Juan,Pérez,juan.perez@example.com,3001234567,1234567890,LIDER,05001,
María,González,maria.gonzalez@example.com,3009876543,9876543210,COORDINADOR,05001,juan.perez@example.com
Pedro,Ramírez,pedro.ramirez@example.com,3005551234,5551234567,ACTIVISTA,,maria.gonzalez@example.com`;
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Validate role
   */
  private isValidRole(role: string): boolean {
    return Object.values(Role).includes(role.toUpperCase() as Role);
  }

  /**
   * Generate temporary password
   */
  private generateTemporaryPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }
}
