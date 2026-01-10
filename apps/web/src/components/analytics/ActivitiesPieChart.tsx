'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

interface ActivitiesPieChartProps {
  data: Record<string, number>;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const CATEGORY_LABELS: Record<string, string> = {
  RECLUTAMIENTO: 'Reclutamiento',
  CAPACITACION: 'Capacitación',
  MOVILIZACION: 'Movilización',
  COMUNICACION: 'Comunicación',
  EVENTO: 'Evento',
  OTRO: 'Otro',
};

export function ActivitiesPieChart({ data }: ActivitiesPieChartProps) {
  const chartData = Object.entries(data).map(([category, value]) => ({
    name: CATEGORY_LABELS[category] || category,
    value,
  }));

  return (
    <div className="rounded-lg bg-white p-6 shadow">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">Actividades por Categoría</h3>
      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
            outerRadius={80}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
