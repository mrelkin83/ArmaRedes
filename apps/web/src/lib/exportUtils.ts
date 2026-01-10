import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

// Export data to Excel
export function exportToExcel(data: any[], filename: string, sheetName: string = 'Data') {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

// Export leaderboard to PDF
export function exportLeaderboardToPDF(data: any[], campaignName: string = 'Campaña') {
  const doc = new jsPDF();

  // Title
  doc.setFontSize(18);
  doc.text('Tabla de Clasificación', 14, 20);

  // Campaign info
  doc.setFontSize(11);
  doc.text(`Campaña: ${campaignName}`, 14, 28);
  doc.text(`Fecha: ${new Date().toLocaleDateString('es-ES')}`, 14, 34);

  // Table
  const tableData = data.map((entry) => [
    entry.rank,
    entry.fullName,
    entry.role,
    entry.points.toLocaleString(),
    entry.totalActivities,
    `${entry.currentStreak} días`,
  ]);

  autoTable(doc, {
    head: [['Rank', 'Usuario', 'Rol', 'Puntos', 'Actividades', 'Racha']],
    body: tableData,
    startY: 40,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [59, 130, 246] }, // blue-600
  });

  doc.save(`leaderboard-${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export analytics overview to PDF
export function exportAnalyticsToPDF(
  overview: any,
  userStats: any,
  activityStats: any,
  campaignName: string = 'Campaña'
) {
  const doc = new jsPDF();

  // Title
  doc.setFontSize(20);
  doc.text('Reporte de Analíticas', 14, 20);

  // Campaign info
  doc.setFontSize(12);
  doc.text(`Campaña: ${campaignName}`, 14, 30);
  doc.text(`Fecha: ${new Date().toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })}`, 14, 37);

  // Overview section
  doc.setFontSize(14);
  doc.text('Resumen General', 14, 50);

  doc.setFontSize(11);
  doc.text(`Total de Usuarios: ${overview.totalUsers}`, 20, 58);
  doc.text(`Usuarios Activos (30 días): ${overview.activeUsers}`, 20, 65);
  doc.text(`Total de Actividades: ${overview.totalActivities}`, 20, 72);
  doc.text(`Total de Puntos: ${overview.totalPoints.toLocaleString()}`, 20, 79);
  doc.text(`Promedio de Puntos: ${overview.averagePoints}`, 20, 86);

  // Users by role
  if (userStats?.byRole && userStats.byRole.length > 0) {
    doc.setFontSize(14);
    doc.text('Usuarios por Rol', 14, 100);

    const roleData = userStats.byRole.map((item: any) => [
      getRoleLabel(item.role),
      item.count,
    ]);

    autoTable(doc, {
      head: [['Rol', 'Cantidad']],
      body: roleData,
      startY: 105,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Activities by status
  if (activityStats?.byStatus && activityStats.byStatus.length > 0) {
    const currentY = (doc as any).lastAutoTable.finalY || 140;

    doc.setFontSize(14);
    doc.text('Actividades por Estado', 14, currentY + 10);

    const statusData = activityStats.byStatus.map((item: any) => [
      getStatusLabel(item.status),
      item.count,
    ]);

    autoTable(doc, {
      head: [['Estado', 'Cantidad']],
      body: statusData,
      startY: currentY + 15,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [59, 130, 246] },
    });
  }

  // Top performers
  if (activityStats?.topPerformers && activityStats.topPerformers.length > 0) {
    const currentY = (doc as any).lastAutoTable.finalY || 180;

    // Check if we need a new page
    if (currentY > 240) {
      doc.addPage();
      doc.setFontSize(14);
      doc.text('Top Performers', 14, 20);

      const performerData = activityStats.topPerformers.slice(0, 10).map((p: any) => [
        p.fullName,
        p.activityCount,
        p.totalPoints.toLocaleString(),
      ]);

      autoTable(doc, {
        head: [['Usuario', 'Actividades', 'Puntos']],
        body: performerData,
        startY: 25,
        styles: { fontSize: 10 },
        headStyles: { fillColor: [59, 130, 246] },
      });
    } else {
      doc.setFontSize(14);
      doc.text('Top Performers', 14, currentY + 10);

      const performerData = activityStats.topPerformers.slice(0, 10).map((p: any) => [
        p.fullName,
        p.activityCount,
        p.totalPoints.toLocaleString(),
      ]);

      autoTable(doc, {
        head: [['Usuario', 'Actividades', 'Puntos']],
        body: performerData,
        startY: currentY + 15,
        styles: { fontSize: 10 },
        headStyles: { fillColor: [59, 130, 246] },
      });
    }
  }

  doc.save(`analytics-${new Date().toISOString().split('T')[0]}.pdf`);
}

// Export users to Excel
export function exportUsersToExcel(users: any[], filename: string = 'usuarios') {
  const data = users.map((user) => ({
    'Nombre Completo': user.fullName,
    'Email': user.email,
    'Teléfono': user.phone,
    'Documento': user.documentNumber,
    'Rol': getRoleLabel(user.role),
    'Estado': getStatusLabel(user.status),
    'Puntos': user.points,
    'Actividades': user.totalActivities,
    'Racha Actual': user.currentStreak,
    'Racha Máxima': user.longestStreak,
    'Fecha Creación': new Date(user.createdAt).toLocaleDateString('es-ES'),
  }));

  exportToExcel(data, filename, 'Usuarios');
}

// Export activities to Excel
export function exportActivitiesToExcel(activities: any[], filename: string = 'actividades') {
  const data = activities.map((activity) => ({
    'Título': activity.title,
    'Categoría': activity.category,
    'Estado': getStatusLabel(activity.status),
    'Puntos': activity.points,
    'Usuario': activity.user?.fullName || 'N/A',
    'Fecha Creación': new Date(activity.createdAt).toLocaleDateString('es-ES'),
    'Fecha Aprobación': activity.approvedAt
      ? new Date(activity.approvedAt).toLocaleDateString('es-ES')
      : 'N/A',
  }));

  exportToExcel(data, filename, 'Actividades');
}

// Helper functions
function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    CAMPAIGN_ADMIN: 'Admin de Campaña',
    COMANDO_CENTRAL: 'Comando Central',
    LIDER_NODO: 'Líder de Nodo',
    COORDINADOR: 'Coordinador',
    ACTIVISTA: 'Activista',
    TESTIGO_ELECTORAL: 'Testigo Electoral',
    AUDITOR: 'Auditor',
  };
  return labels[role] || role;
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    ACTIVE: 'Activo',
    INACTIVE: 'Inactivo',
    DELETED: 'Eliminado',
    PENDING: 'Pendiente',
    APPROVED: 'Aprobado',
    REJECTED: 'Rechazado',
    IN_REVIEW: 'En Revisión',
  };
  return labels[status] || status;
}
