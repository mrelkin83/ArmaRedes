'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { networkApi } from '@/lib/api-extended';
import { useAuthStore } from '@/store/authStore';

export default function RedPage() {
  const { user } = useAuthStore();
  const [selectedUserId, setSelectedUserId] = useState(user?.id || '');
  const [maxDepth, setMaxDepth] = useState(3);

  // Fetch network stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['network-stats', selectedUserId],
    queryFn: () => networkApi.getStats(selectedUserId),
    enabled: !!selectedUserId,
  });

  // Fetch direct recruits
  const { data: directRecruits, isLoading: recruitsLoading } = useQuery({
    queryKey: ['direct-recruits', selectedUserId],
    queryFn: () => networkApi.getDirectRecruits(selectedUserId),
    enabled: !!selectedUserId,
  });

  // Fetch downline
  const { data: downline } = useQuery({
    queryKey: ['downline', selectedUserId, maxDepth],
    queryFn: () => networkApi.getDownline(selectedUserId, maxDepth),
    enabled: !!selectedUserId,
  });

  // Fetch upline
  const { data: upline } = useQuery({
    queryKey: ['upline', selectedUserId],
    queryFn: () => networkApi.getUpline(selectedUserId),
    enabled: !!selectedUserId,
  });

  // Fetch network tree
  const { data: tree } = useQuery({
    queryKey: ['network-tree', selectedUserId, maxDepth],
    queryFn: () => networkApi.getTree(selectedUserId, maxDepth),
    enabled: !!selectedUserId,
  });

  const isLoading = statsLoading || recruitsLoading;

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-gray-200 rounded"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Mi Red</h1>
        <p className="text-gray-600">Jerarquía de reclutamiento y network</p>
      </div>

      {/* Network Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Reclutados Directos</p>
            <p className="text-3xl font-bold">{stats.directRecruits || 0}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Red Total (Downline)</p>
            <p className="text-3xl font-bold">{stats.totalDownline || 0}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Usuarios Activos</p>
            <p className="text-3xl font-bold">{stats.activeDownline || 0}</p>
            <p className="text-sm text-gray-600 mt-1">Últimos 30 días</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-sm text-gray-600">Profundidad</p>
            <p className="text-3xl font-bold">{stats.uplineDepth || 0}</p>
            <p className="text-sm text-gray-600 mt-1">Niveles arriba</p>
          </div>
        </div>
      )}

      {/* Depth Distribution */}
      {stats?.depthDistribution && stats.depthDistribution.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Distribución por Nivel</h2>
          <div className="space-y-3">
            {stats.depthDistribution.map((level: any) => (
              <div key={level.level} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>Nivel {level.level}</span>
                  <span className="font-semibold">{level.count} personas</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{
                      width: `${(level.count / Math.max(...stats.depthDistribution.map((l: any) => l.count))) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upline Chain */}
      {upline && upline.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Mi Línea Ascendente (Upline)</h2>
          <div className="flex flex-col space-y-2">
            {upline.map((person: any, index: number) => (
              <div
                key={person.id}
                className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                style={{ marginLeft: `${index * 20}px` }}
              >
                <span className="text-sm font-semibold text-gray-500">Nivel {person.depth}</span>
                <div className="flex-1">
                  <p className="font-semibold">{person.fullName}</p>
                  <p className="text-sm text-gray-600">{person.email}</p>
                </div>
                <span className="text-sm text-gray-500">{person.role}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Direct Recruits */}
      {directRecruits && directRecruits.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Reclutados Directos ({directRecruits.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Nombre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Rol
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Puntos
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Actividades
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Fecha
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {directRecruits.map((recruit: any) => (
                  <tr key={recruit.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap font-medium">{recruit.fullName}</td>
                    <td className="px-6 py-4">{recruit.email}</td>
                    <td className="px-6 py-4">{recruit.role}</td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-blue-600">{recruit.points}</span>
                    </td>
                    <td className="px-6 py-4">{recruit.totalActivities}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(recruit.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Network Tree Visualization */}
      {tree && (
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Árbol de Red</h2>
            <div className="flex gap-2">
              <select
                value={maxDepth}
                onChange={(e) => setMaxDepth(Number(e.target.value))}
                className="border rounded px-3 py-2"
              >
                <option value={1}>1 nivel</option>
                <option value={2}>2 niveles</option>
                <option value={3}>3 niveles</option>
                <option value={4}>4 niveles</option>
                <option value={5}>5 niveles</option>
              </select>
            </div>
          </div>

          {/* Render tree recursively */}
          <TreeNode node={tree} depth={0} />
        </div>
      )}

      {/* Downline List */}
      {downline && downline.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-bold mb-4">Toda la Red Descendente ({downline.length})</h2>
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Nivel
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Nombre
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Rol
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Puntos
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {downline.map((person: any) => (
                  <tr key={person.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-500">Nivel {person.depth}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-medium">{person.fullName}</td>
                    <td className="px-6 py-4">{person.email}</td>
                    <td className="px-6 py-4">{person.role}</td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-blue-600">{person.points}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// Recursive component to render tree nodes
function TreeNode({ node, depth }: { node: any; depth: number }) {
  const [isExpanded, setIsExpanded] = useState(depth < 2);

  if (!node) return null;

  return (
    <div className="ml-6">
      <div className="flex items-center gap-2 py-2">
        {node.children && node.children.length > 0 && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-500 hover:text-gray-700"
          >
            {isExpanded ? '▼' : '▶'}
          </button>
        )}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex-1">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-semibold">{node.fullName}</p>
              <p className="text-sm text-gray-600">{node.email}</p>
              <p className="text-xs text-gray-500 mt-1">{node.role}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-blue-600">{node.points} pts</p>
              <p className="text-xs text-gray-600">{node.totalActivities} actividades</p>
              {node.recruitsCount > 0 && (
                <p className="text-xs text-gray-600 mt-1">{node.recruitsCount} reclutados</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {isExpanded && node.children && node.children.length > 0 && (
        <div className="border-l-2 border-gray-200 ml-2">
          {node.children.map((child: any) => (
            <TreeNode key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
