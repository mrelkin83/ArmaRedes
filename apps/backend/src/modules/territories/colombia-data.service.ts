import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@/database/prisma/prisma.service';
import { TerritoryType } from '@prisma/client';
import axios from 'axios';

interface ApiColombiaDepartment {
  id: number;
  name: string;
  description: string;
  cityCapitalId: number;
  municipalities: number;
  surface: number;
  population: number;
  phonePrefix: string;
  countryId: number;
  cityCapital: any;
  country: any;
  cities: any;
  region: any;
  naturalAreas: any;
  maps: any;
  indigenousReservations: any;
  airports: any;
}

interface ApiColombiaCity {
  id: number;
  name: string;
  description: string;
  surface: number;
  population: number;
  postalCode: string;
  departmentId: number;
  department: any;
  touristicAttractions: any;
  presidents: any;
  indigenousReservations: any;
  airports: any;
  radios: any;
}

/**
 * Service to import Colombian territorial data from public APIs
 * Source: API Colombia (https://api-colombia.com/)
 * Alternative: DANE official data
 */
@Injectable()
export class ColombiaDataService {
  private readonly logger = new Logger(ColombiaDataService.name);
  private readonly API_BASE_URL = 'https://api-colombia.com/api/v1';

  constructor(private prisma: PrismaService) {}

  /**
   * Import all Colombian departments and municipalities to a campaign
   */
  async importColombianTerritories(campaignId: string): Promise<{
    departmentsCreated: number;
    municipalitiesCreated: number;
  }> {
    this.logger.log(`Starting import of Colombian territories for campaign ${campaignId}`);

    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Import departments first
      const departments = await this.importDepartments();
      this.logger.log(`Imported ${departments.length} departments`);

      // Import municipalities
      let municipalitiesCreated = 0;
      for (const dept of departments) {
        // Extract API ID from metadata
        const apiId =
          dept.metadata && typeof dept.metadata === 'object' && 'apiId' in dept.metadata
            ? (dept.metadata as any).apiId
            : parseInt(dept.code);

        const count = await this.importMunicipalitiesByDepartment(apiId, dept.id);
        municipalitiesCreated += count;
      }

      this.logger.log(
        `Import completed: ${departments.length} departments, ${municipalitiesCreated} municipalities`
      );

      return {
        departmentsCreated: departments.length,
        municipalitiesCreated,
      };
    });
  }

  /**
   * Import departments from API Colombia
   */
  private async importDepartments() {
    try {
      const response = await axios.get<ApiColombiaDepartment[]>(`${this.API_BASE_URL}/Department`);
      const departments = response.data;

      const created = [];

      for (const dept of departments) {
        const deptCode = String(dept.id).padStart(2, '0'); // Convert id to code format (e.g., 5 -> "05")

        // Skip if already exists
        const existing = await this.prisma.territory.findUnique({
          where: { code: deptCode },
        });

        if (existing) {
          this.logger.debug(`Department ${dept.name} already exists, skipping`);
          created.push(existing);
          continue;
        }

        const territory = await this.prisma.territory.create({
          data: {
            type: TerritoryType.DEPARTAMENTO,
            name: dept.name,
            code: deptCode,
            parentId: null,
            polygon: null, // Can be populated later with GeoJSON data
            metadata: {
              apiId: dept.id,
              description: dept.description,
              surface: dept.surface,
              population: dept.population,
              phonePrefix: dept.phonePrefix,
              municipalities: dept.municipalities,
            },
          },
        });

        this.logger.debug(`Created department: ${dept.name} (${deptCode})`);
        created.push(territory);
      }

      return created;
    } catch (error) {
      this.logger.error('Error importing departments', error);
      throw new Error(
        `Failed to import departments: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Import municipalities by department code
   */
  private async importMunicipalitiesByDepartment(
    departmentApiId: number,
    departmentId: string
  ): Promise<number> {
    try {
      const response = await axios.get<ApiColombiaCity[]>(
        `${this.API_BASE_URL}/Department/${departmentApiId}/cities`
      );
      const municipalities = response.data;

      let count = 0;

      for (const mun of municipalities) {
        // Generate municipality code (department code + city id)
        const munCode = `${String(departmentApiId).padStart(2, '0')}${String(mun.id).padStart(3, '0')}`;

        // Skip if already exists
        const existing = await this.prisma.territory.findUnique({
          where: { code: munCode },
        });

        if (existing) {
          this.logger.debug(`Municipality ${mun.name} already exists, skipping`);
          continue;
        }

        await this.prisma.territory.create({
          data: {
            type: TerritoryType.MUNICIPIO,
            name: mun.name,
            code: munCode,
            parentId: departmentId,
            polygon: null,
            metadata: {
              apiId: mun.id,
              description: mun.description,
              surface: mun.surface,
              population: mun.population,
              postalCode: mun.postalCode,
              departmentId: mun.departmentId,
            },
          },
        });

        this.logger.debug(`Created municipality: ${mun.name} (${munCode})`);
        count++;
      }

      return count;
    } catch (error) {
      this.logger.error(`Error importing municipalities for department ${departmentApiId}`, error);
      // Don't throw, continue with other departments
      return 0;
    }
  }

  /**
   * Import specific departments only (useful for testing or partial imports)
   * @param campaignId - Campaign ID
   * @param departmentIds - Array of department API IDs
   */
  async importSpecificDepartments(campaignId: string, departmentIds: number[]): Promise<void> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      for (const apiId of departmentIds) {
        try {
          const response = await axios.get<ApiColombiaDepartment>(
            `${this.API_BASE_URL}/Department/${apiId}`
          );
          const dept = response.data;
          const deptCode = String(dept.id).padStart(2, '0');

          const existing = await this.prisma.territory.findUnique({
            where: { code: deptCode },
          });

          if (!existing) {
            const territory = await this.prisma.territory.create({
              data: {
                type: TerritoryType.DEPARTAMENTO,
                name: dept.name,
                code: deptCode,
                parentId: null,
                metadata: {
                  apiId: dept.id,
                  description: dept.description,
                  surface: dept.surface,
                  population: dept.population,
                  phonePrefix: dept.phonePrefix,
                  municipalities: dept.municipalities,
                },
              },
            });

            await this.importMunicipalitiesByDepartment(dept.id, territory.id);
            this.logger.log(`Imported department ${dept.name} with its municipalities`);
          }
        } catch (error) {
          this.logger.error(`Error importing department ${apiId}`, error);
        }
      }
    });
  }

  /**
   * Get statistics about imported territories
   */
  async getImportStats(campaignId: string) {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      const [departments, municipalities, comunas, barrios] = await Promise.all([
        this.prisma.territory.count({
          where: { type: TerritoryType.DEPARTAMENTO },
        }),
        this.prisma.territory.count({
          where: { type: TerritoryType.MUNICIPIO },
        }),
        this.prisma.territory.count({
          where: { type: TerritoryType.COMUNA },
        }),
        this.prisma.territory.count({
          where: { type: TerritoryType.BARRIO },
        }),
      ]);

      return {
        departamentos: departments,
        municipios: municipalities,
        comunas,
        barrios,
        total: departments + municipalities + comunas + barrios,
      };
    });
  }

  /**
   * Clear all territories (use with caution)
   */
  async clearAllTerritories(campaignId: string): Promise<void> {
    const campaign = await this.prisma.campaign.findUnique({
      where: { id: campaignId },
    });

    if (!campaign) {
      throw new Error('Campaign not found');
    }

    return this.prisma.withSchema(campaign.schemaName, async () => {
      // Delete in reverse order (children first)
      await this.prisma.territory.deleteMany({
        where: { type: TerritoryType.BARRIO },
      });
      await this.prisma.territory.deleteMany({
        where: { type: TerritoryType.COMUNA },
      });
      await this.prisma.territory.deleteMany({
        where: { type: TerritoryType.MUNICIPIO },
      });
      await this.prisma.territory.deleteMany({
        where: { type: TerritoryType.DEPARTAMENTO },
      });

      this.logger.log('All territories cleared');
    });
  }
}
