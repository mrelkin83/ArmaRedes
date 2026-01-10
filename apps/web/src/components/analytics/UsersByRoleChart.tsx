'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface UsersByRoleChartProps {
  data: Array<{
    role: string;
    count: number;
  }>;
}

const ROLE_LABELS: Record<string, string> = {
  CAMPAIGN_ADMIN: 'Admin',
  COMANDO_CENTRAL: 'Comando',
  LIDER_NODO: 'Líder',
  COORDINADOR: 'Coordinador',
  ACTIVISTA: 'Activista',
  TESTIGO_ELECTORAL: 'Testigo',
  AUDITOR: 'Auditor',
};

export function UsersByRoleChart({ data }: UsersByRoleChartProps) {
  const chartData = data.map(item => ({
    rol: ROLE_LABELS[item.role] || item.role,
    usuarios: item.count,
  }));

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">Usuarios por Rol</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="rol" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="usuarios" fill="#3b82f6" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
