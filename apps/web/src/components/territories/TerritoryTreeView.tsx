'use client';

import { useState, useEffect } from 'react';
import { territoriesApi } from '@/lib/api';
import { toast } from 'sonner';
import { ChevronDown, ChevronRight, MapPin, Edit, Trash2, Loader2 } from 'lucide-react';

interface Territory {
  id: string;
  name: string;
  code?: string;
  type: string;
  children?: Territory[];
  _count?: {
    children: number;
    users: number;
  };
}

interface TerritoryTreeViewProps {
  campaignId: string;
  onEdit: (territory: any) => void;
  onDelete: (territory: any) => void;
}

const TERRITORY_TYPE_COLORS: Record<string, string> = {
  DEPARTAMENTO: 'bg-purple-100 text-purple-700',
  MUNICIPIO: 'bg-blue-100 text-blue-700',
  COMUNA: 'bg-green-100 text-green-700',
  BARRIO: 'bg-orange-100 text-orange-700',
};

const TERRITORY_TYPE_LABELS: Record<string, string> = {
  DEPARTAMENTO: 'Departamento',
  MUNICIPIO: 'Municipio',
  COMUNA: 'Comuna',
  BARRIO: 'Barrio',
};

export default function TerritoryTreeView({
  campaignId,
  onEdit,
  onDelete,
}: TerritoryTreeViewProps) {
  const [tree, setTree] = useState<Territory[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTree();
  }, [campaignId]);

  const loadTree = async () => {
    try {
      setLoading(true);
      const data = await territoriesApi.getTree(campaignId);
      setTree(data);
    } catch (error) {
      console.error('Error loading territory tree:', error);
      toast.error('Error al cargar el árbol de territorios');
    } finally {
      setLoading(false);
    }
  };

  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const expandAll = () => {
    const allIds = new Set<string>();
    const collectIds = (nodes: Territory[]) => {
      nodes.forEach((node) => {
        if (node.children && node.children.length > 0) {
          allIds.add(node.id);
          collectIds(node.children);
        }
      });
    };
    collectIds(tree);
    setExpandedNodes(allIds);
  };

  const collapseAll = () => {
    setExpandedNodes(new Set());
  };

  const renderNode = (node: Territory, level: number = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);

    return (
      <div key={node.id} className="select-none">
        <div
          className="flex items-center gap-2 py-2 px-3 hover:bg-gray-50 rounded-lg group"
          style={{ marginLeft: `${level * 24}px` }}
        >
          {/* Expand/Collapse Button */}
          <button
            onClick={() => hasChildren && toggleNode(node.id)}
            className={`flex-shrink-0 ${hasChildren ? 'cursor-pointer' : 'cursor-default'}`}
            disabled={!hasChildren}
          >
            {hasChildren ? (
              isExpanded ? (
                <ChevronDown className="h-4 w-4 text-gray-600" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-600" />
              )
            ) : (
              <div className="h-4 w-4" />
            )}
          </button>

          {/* Icon */}
          <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />

          {/* Name */}
          <span className="font-medium text-gray-900 flex-1">{node.name}</span>

          {/* Code */}
          {node.code && (
            <span className="text-xs font-mono text-gray-500">{node.code}</span>
          )}

          {/* Type Badge */}
          <span
            className={`px-2 py-1 text-xs font-medium rounded-full ${
              TERRITORY_TYPE_COLORS[node.type] || 'bg-gray-100 text-gray-700'
            }`}
          >
            {TERRITORY_TYPE_LABELS[node.type] || node.type}
          </span>

          {/* Counts */}
          <div className="flex gap-3 text-sm text-gray-600">
            <span title="Hijos">
              {node._count?.children || 0} 👶
            </span>
            <span title="Usuarios">
              {node._count?.users || 0} 👤
            </span>
          </div>

          {/* Actions */}
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(node)}
              className="p-1 text-primary-600 hover:bg-primary-50 rounded"
              title="Editar"
            >
              <Edit className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(node)}
              className="p-1 text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
              title="Eliminar"
              disabled={
                (node._count?.children || 0) > 0 || (node._count?.users || 0) > 0
              }
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <div>{node.children!.map((child) => renderNode(child, level + 1))}</div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 flex justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (tree.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">No hay territorios para mostrar</p>
        <p className="text-sm text-gray-400 mt-2">
          Importa territorios de Colombia o crea uno nuevo
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Controls */}
      <div className="border-b border-gray-200 px-4 py-3 flex justify-between items-center">
        <h3 className="font-semibold text-gray-900">Árbol Territorial</h3>
        <div className="flex gap-2">
          <button
            onClick={expandAll}
            className="text-sm px-3 py-1 text-primary-600 hover:bg-primary-50 rounded"
          >
            Expandir Todo
          </button>
          <button
            onClick={collapseAll}
            className="text-sm px-3 py-1 text-gray-600 hover:bg-gray-100 rounded"
          >
            Colapsar Todo
          </button>
        </div>
      </div>

      {/* Tree */}
      <div className="p-4 max-h-[600px] overflow-y-auto">
        {tree.map((node) => renderNode(node))}
      </div>
    </div>
  );
}
