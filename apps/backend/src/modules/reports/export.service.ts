import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import * as ExcelJS from 'exceljs';
import {} from 'stream';

@Injectable()
export class ExportService {
  /**
   * Generate PDF from report data
   */
  async generatePDF(reportData: any, reportType: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 50 });
        const chunks: Buffer[] = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Header
        doc.fontSize(20).text(this.getReportTitle(reportType), { align: 'center' }).moveDown();

        doc
          .fontSize(10)
          .text(`Campaña: ${reportData.campaign?.name || 'N/A'}`, { align: 'center' })
          .text(`Generado: ${new Date(reportData.generatedAt).toLocaleString('es-CO')}`, {
            align: 'center',
          })
          .moveDown(2);

        // Filters
        if (reportData.filters && Object.keys(reportData.filters).length > 0) {
          doc.fontSize(12).text('Filtros Aplicados:', { underline: true }).moveDown(0.5);
          if (reportData.filters.dateFrom) {
            doc
              .fontSize(10)
              .text(`Desde: ${new Date(reportData.filters.dateFrom).toLocaleDateString('es-CO')}`);
          }
          if (reportData.filters.dateTo) {
            doc
              .fontSize(10)
              .text(`Hasta: ${new Date(reportData.filters.dateTo).toLocaleDateString('es-CO')}`);
          }
          if (reportData.filters.role) {
            doc.fontSize(10).text(`Rol: ${reportData.filters.role}`);
          }
          if (reportData.filters.territoryId) {
            doc.fontSize(10).text(`Territorio: ${reportData.filters.territoryId}`);
          }
          doc.moveDown(1.5);
        }

        // Report-specific content
        switch (reportType) {
          case 'activities':
            this.addActivitiesPDFContent(doc, reportData);
            break;
          case 'users':
            this.addUsersPDFContent(doc, reportData);
            break;
          case 'territories':
            this.addTerritoriesPDFContent(doc, reportData);
            break;
          case 'gamification':
            this.addGamificationPDFContent(doc, reportData);
            break;
        }

        // Footer
        const pageCount = doc.bufferedPageRange();
        for (let i = 0; i < pageCount.count; i++) {
          doc.switchToPage(i);
          doc.fontSize(8).text(`Página ${i + 1} de ${pageCount.count}`, 50, doc.page.height - 50, {
            align: 'center',
          });
        }

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Generate Excel from report data
   */
  async generateExcel(reportData: any, reportType: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ArmaRedes';
    workbook.created = new Date();

    // Summary sheet
    const summarySheet = workbook.addWorksheet('Resumen');
    this.addSummarySheet(summarySheet, reportData, reportType);

    // Report-specific sheets
    switch (reportType) {
      case 'activities':
        this.addActivitiesExcelSheets(workbook, reportData);
        break;
      case 'users':
        this.addUsersExcelSheets(workbook, reportData);
        break;
      case 'territories':
        this.addTerritoriesExcelSheets(workbook, reportData);
        break;
      case 'gamification':
        this.addGamificationExcelSheets(workbook, reportData);
        break;
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  // ============= PDF Helper Methods =============

  private getReportTitle(reportType: string): string {
    const titles = {
      activities: 'Reporte de Actividades',
      users: 'Reporte de Usuarios',
      territories: 'Reporte de Territorios',
      gamification: 'Reporte de Gamificación',
    };
    return titles[reportType] || 'Reporte';
  }

  private addActivitiesPDFContent(doc: PDFDocument, data: any) {
    // Summary
    doc.fontSize(14).text('Resumen', { underline: true }).moveDown(0.5);
    doc
      .fontSize(10)
      .text(`Total Actividades: ${data.summary.totalActivities}`)
      .text(`Actividades Aprobadas: ${data.summary.approvedActivities}`)
      .text(`Actividades Pendientes: ${data.summary.pendingActivities}`)
      .text(`Actividades Rechazadas: ${data.summary.rejectedActivities}`)
      .text(`Puntos Totales: ${data.summary.totalPoints}`)
      .text(`Usuarios Únicos: ${data.summary.uniqueUsers}`)
      .moveDown(1.5);

    // By Type
    if (data.byType?.length > 0) {
      doc.fontSize(12).text('Por Tipo de Actividad', { underline: true }).moveDown(0.5);
      data.byType.forEach((type: any) => {
        doc
          .fontSize(10)
          .text(
            `${type.typeName}: ${type.count} total, ${type.approved} aprobadas, ${type.totalPoints} pts`
          );
      });
      doc.moveDown(1.5);
    }

    // Top Performers
    if (data.topPerformers?.length > 0) {
      doc.fontSize(12).text('Top 10 Activistas', { underline: true }).moveDown(0.5);
      data.topPerformers.slice(0, 10).forEach((performer: any, index: number) => {
        doc
          .fontSize(10)
          .text(
            `${index + 1}. ${performer.fullName} - ${performer.totalPoints} pts (${performer.approvedCount} act.)`
          );
      });
    }
  }

  private addUsersPDFContent(doc: PDFDocument, data: any) {
    // Summary
    doc.fontSize(14).text('Resumen', { underline: true }).moveDown(0.5);
    doc
      .fontSize(10)
      .text(`Total Usuarios: ${data.summary.totalUsers}`)
      .text(`Puntos Totales: ${data.summary.totalPoints}`)
      .text(`Actividades Totales: ${data.summary.totalActivities}`)
      .text(`Promedio Puntos: ${Math.round(data.summary.avgPoints)}`)
      .text(`Promedio Actividades: ${Math.round(data.summary.avgActivities)}`)
      .moveDown(1.5);

    // By Role
    if (data.byRole?.length > 0) {
      doc.fontSize(12).text('Por Rol', { underline: true }).moveDown(0.5);
      data.byRole.forEach((role: any) => {
        doc
          .fontSize(10)
          .text(
            `${role.role}: ${role.count} usuarios, ${role.totalPoints} pts, ${role.totalActivities} act.`
          );
      });
      doc.moveDown(1.5);
    }

    // Top Users
    if (data.topUsers?.length > 0) {
      doc.fontSize(12).text('Top 20 Usuarios', { underline: true }).moveDown(0.5);
      data.topUsers.slice(0, 20).forEach((user: any, index: number) => {
        doc
          .fontSize(10)
          .text(
            `${index + 1}. ${user.fullName} - ${user.points} pts (${user.totalActivities} act.)`
          );
      });
    }
  }

  private addTerritoriesPDFContent(doc: PDFDocument, data: any) {
    // Summary
    doc.fontSize(14).text('Resumen', { underline: true }).moveDown(0.5);
    doc
      .fontSize(10)
      .text(`Total Territorios: ${data.summary.totalTerritories}`)
      .text(`Total Usuarios: ${data.summary.totalUsers}`)
      .text(`Total Actividades: ${data.summary.totalActivities}`)
      .text(`Puntos Totales: ${data.summary.totalPoints}`)
      .moveDown(1.5);

    // Territory Details
    if (data.territories?.length > 0) {
      doc.fontSize(12).text('Detalles por Territorio', { underline: true }).moveDown(0.5);
      data.territories.forEach((territory: any) => {
        doc
          .fontSize(10)
          .text(`${territory.territoryName} (${territory.territoryType})`)
          .fontSize(9)
          .text(
            `  Usuarios: ${territory.userCount}, Actividades: ${territory.totalActivities}, Puntos: ${territory.totalPoints}`
          )
          .moveDown(0.5);
      });
    }
  }

  private addGamificationPDFContent(doc: PDFDocument, data: any) {
    // Points Distribution
    if (data.pointsDistribution?.length > 0) {
      doc.fontSize(12).text('Distribución de Puntos', { underline: true }).moveDown(0.5);
      data.pointsDistribution.forEach((range: any) => {
        doc.fontSize(10).text(`${range.range} puntos: ${range.count} usuarios`);
      });
      doc.moveDown(1.5);
    }

    // Rank Distribution
    if (data.rankDistribution?.length > 0) {
      doc.fontSize(12).text('Distribución de Rangos', { underline: true }).moveDown(0.5);
      data.rankDistribution.forEach((rank: any) => {
        doc
          .fontSize(10)
          .text(
            `${rank.rankName} (${rank.minPoints}-${rank.maxPoints || '∞'} pts): ${rank.count} usuarios`
          );
      });
      doc.moveDown(1.5);
    }

    // Badge Stats
    if (data.badgeStats?.length > 0) {
      doc.fontSize(12).text('Estadísticas de Insignias', { underline: true }).moveDown(0.5);
      data.badgeStats.forEach((badge: any) => {
        doc.fontSize(10).text(`${badge.badgeName}: ${badge.earnedCount} otorgadas`);
      });
    }
  }

  // ============= Excel Helper Methods =============

  private addSummarySheet(sheet: ExcelJS.Worksheet, data: any, reportType: string) {
    // Header
    sheet.mergeCells('A1:D1');
    sheet.getCell('A1').value = this.getReportTitle(reportType);
    sheet.getCell('A1').font = { size: 16, bold: true };
    sheet.getCell('A1').alignment = { horizontal: 'center' };

    sheet.getCell('A2').value = `Campaña: ${data.campaign?.name || 'N/A'}`;
    sheet.getCell('A3').value = `Generado: ${new Date(data.generatedAt).toLocaleString('es-CO')}`;

    let row = 5;

    // Filters
    if (data.filters && Object.keys(data.filters).length > 0) {
      sheet.getCell(`A${row}`).value = 'Filtros Aplicados:';
      sheet.getCell(`A${row}`).font = { bold: true };
      row++;

      if (data.filters.dateFrom) {
        sheet.getCell(`A${row}`).value =
          `Desde: ${new Date(data.filters.dateFrom).toLocaleDateString('es-CO')}`;
        row++;
      }
      if (data.filters.dateTo) {
        sheet.getCell(`A${row}`).value =
          `Hasta: ${new Date(data.filters.dateTo).toLocaleDateString('es-CO')}`;
        row++;
      }
      row++;
    }

    // Summary data
    if (data.summary) {
      sheet.getCell(`A${row}`).value = 'Resumen:';
      sheet.getCell(`A${row}`).font = { bold: true };
      row++;

      Object.entries(data.summary).forEach(([key, value]) => {
        sheet.getCell(`A${row}`).value = key;
        sheet.getCell(`B${row}`).value = value as any;
        row++;
      });
    }

    // Auto-width columns
    sheet.columns = [{ width: 30 }, { width: 20 }, { width: 20 }, { width: 20 }];
  }

  private addActivitiesExcelSheets(workbook: ExcelJS.Workbook, data: any) {
    // By Type sheet
    if (data.byType?.length > 0) {
      const sheet = workbook.addWorksheet('Por Tipo');
      sheet.columns = [
        { header: 'Tipo', key: 'typeName', width: 30 },
        { header: 'Código', key: 'typeCode', width: 15 },
        { header: 'Total', key: 'count', width: 10 },
        { header: 'Aprobadas', key: 'approved', width: 12 },
        { header: 'Puntos', key: 'totalPoints', width: 12 },
      ];
      sheet.addRows(data.byType);
      this.styleHeader(sheet);
    }

    // Top Performers sheet
    if (data.topPerformers?.length > 0) {
      const sheet = workbook.addWorksheet('Top Activistas');
      sheet.columns = [
        { header: 'Nombre', key: 'fullName', width: 30 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Rol', key: 'role', width: 15 },
        { header: 'Actividades', key: 'activitiesCount', width: 12 },
        { header: 'Aprobadas', key: 'approvedCount', width: 12 },
        { header: 'Puntos', key: 'totalPoints', width: 12 },
      ];
      sheet.addRows(data.topPerformers);
      this.styleHeader(sheet);
    }
  }

  private addUsersExcelSheets(workbook: ExcelJS.Workbook, data: any) {
    // By Role sheet
    if (data.byRole?.length > 0) {
      const sheet = workbook.addWorksheet('Por Rol');
      sheet.columns = [
        { header: 'Rol', key: 'role', width: 20 },
        { header: 'Usuarios', key: 'count', width: 12 },
        { header: 'Puntos Totales', key: 'totalPoints', width: 15 },
        { header: 'Actividades', key: 'totalActivities', width: 12 },
      ];
      sheet.addRows(data.byRole);
      this.styleHeader(sheet);
    }

    // By Rank sheet
    if (data.byRank?.length > 0) {
      const sheet = workbook.addWorksheet('Por Rango');
      sheet.columns = [
        { header: 'Rango', key: 'rankName', width: 25 },
        { header: 'Código', key: 'rankCode', width: 15 },
        { header: 'Usuarios', key: 'count', width: 12 },
      ];
      sheet.addRows(data.byRank);
      this.styleHeader(sheet);
    }

    // Top Users sheet
    if (data.topUsers?.length > 0) {
      const sheet = workbook.addWorksheet('Top Usuarios');
      sheet.columns = [
        { header: 'Nombre', key: 'fullName', width: 30 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Rol', key: 'role', width: 15 },
        { header: 'Rango', key: 'rankName', width: 20 },
        { header: 'Puntos', key: 'points', width: 12 },
        { header: 'Actividades', key: 'totalActivities', width: 12 },
        { header: 'Racha', key: 'currentStreak', width: 10 },
      ];
      sheet.addRows(data.topUsers);
      this.styleHeader(sheet);
    }
  }

  private addTerritoriesExcelSheets(workbook: ExcelJS.Workbook, data: any) {
    if (data.territories?.length > 0) {
      const sheet = workbook.addWorksheet('Territorios');
      sheet.columns = [
        { header: 'Territorio', key: 'territoryName', width: 30 },
        { header: 'Tipo', key: 'territoryType', width: 15 },
        { header: 'Usuarios', key: 'userCount', width: 12 },
        { header: 'Actividades', key: 'totalActivities', width: 12 },
        { header: 'Aprobadas', key: 'approvedActivities', width: 12 },
        { header: 'Puntos', key: 'totalPoints', width: 12 },
      ];
      sheet.addRows(data.territories);
      this.styleHeader(sheet);
    }
  }

  private addGamificationExcelSheets(workbook: ExcelJS.Workbook, data: any) {
    // Points Distribution sheet
    if (data.pointsDistribution?.length > 0) {
      const sheet = workbook.addWorksheet('Distribución Puntos');
      sheet.columns = [
        { header: 'Rango', key: 'range', width: 20 },
        { header: 'Usuarios', key: 'count', width: 12 },
      ];
      sheet.addRows(data.pointsDistribution);
      this.styleHeader(sheet);
    }

    // Rank Distribution sheet
    if (data.rankDistribution?.length > 0) {
      const sheet = workbook.addWorksheet('Distribución Rangos');
      sheet.columns = [
        { header: 'Rango', key: 'rankName', width: 25 },
        { header: 'Código', key: 'rankCode', width: 15 },
        { header: 'Min Puntos', key: 'minPoints', width: 12 },
        { header: 'Max Puntos', key: 'maxPoints', width: 12 },
        { header: 'Usuarios', key: 'count', width: 12 },
      ];
      sheet.addRows(data.rankDistribution);
      this.styleHeader(sheet);
    }

    // Badge Stats sheet
    if (data.badgeStats?.length > 0) {
      const sheet = workbook.addWorksheet('Insignias');
      sheet.columns = [
        { header: 'Insignia', key: 'badgeName', width: 25 },
        { header: 'Código', key: 'badgeCode', width: 15 },
        { header: 'Descripción', key: 'description', width: 40 },
        { header: 'Otorgadas', key: 'earnedCount', width: 12 },
      ];
      sheet.addRows(data.badgeStats);
      this.styleHeader(sheet);
    }
  }

  private styleHeader(sheet: ExcelJS.Worksheet) {
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' },
    };
    headerRow.alignment = { horizontal: 'center' };
  }
}
