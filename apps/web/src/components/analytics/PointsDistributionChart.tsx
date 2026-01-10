'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface PointsDistributionChartProps {
  data: Array<{
    range: string;
    count: number;
  }>;
}

export function PointsDistributionChart({ data }: PointsDistributionChartProps) {
  const chartData = data.map(item => ({
    rango: item.range,
    usuarios: item.count,
  }));

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">Distribución de Puntos</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="rango" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="usuarios" fill="#10b981" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
