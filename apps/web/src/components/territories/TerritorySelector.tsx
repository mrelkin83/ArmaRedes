'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { territoriesApi } from '@/lib/api';
import { ChevronDown, ChevronRight, MapPin, Check } from 'lucide-react';

interface TerritorySelectorProps {
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  multiSelect?: boolean;
  maxLevel?: 'DEPARTAMENTO' | 'MUNICIPIO' | 'COMUNA' | 'BARRIO';
}

export function TerritorySelector({
  selectedIds,
  onSelectionChange,
  multiSelect = true,
  maxLevel = 'BARRIO',
}: TerritorySelectorProps) {
  const { user } = useAuthStore();
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());

  // Fetch territory tree
  const { data: territoryTree, isLoading } = useQuery({
    queryKey: ['territories-tree', user?.campaignId],
    queryFn: () => territoriesApi.getTree(user!.campaignId!),
    enabled: !!user?.campaignId,
  });

  const toggleExpand = (territoryId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(territoryId)) {
      newExpanded.delete(territoryId);
    } else {
      newExpanded.add(territoryId);
    }
    setExpandedNodes(newExpanded);
  };

  const toggleSelect = (territoryId: string) => {
    if (multiSelect) {
      if (selectedIds.includes(territoryId)) {
        onSelectionChange(selectedIds.filter((id) => id !== territoryId));
      } else {
        onSelectionChange([...selectedIds, territoryId]);
      }
    } else {
      onSelectionChange([territoryId]);
    }
  };

  const shouldShowLevel = (type: string): boolean => {
    const levels = ['DEPARTAMENTO', 'MUNICIPIO', 'COMUNA', 'BARRIO'];
    const maxIndex = levels.indexOf(maxLevel);
    const currentIndex = levels.indexOf(type);
    return currentIndex <= maxIndex;
  };

  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-300 p-4">
        <p className="text-sm text-gray-500">Cargando territorios...</p>
      </div>
    );
  }

  if (!territoryTree || territoryTree.length === 0) {
    return (
      <div className="rounded-lg border border-gray-300 p-4">
        <p className="text-sm text-gray-500">No hay territorios disponibles</p>
        <p className="mt-1 text-xs text-gray-400">
          Importa los territorios de Colombia desde la página de Territorios
        </p>
      </div>
    );
  }

  return (
    <div className="max-h-96 overflow-y-auto rounded-lg border border-gray-300 p-2">
      {territoryTree.map((territory: any) => (
        <TerritoryNode
          key={territory.id}
          territory={territory}
          level={0}
          selectedIds={selectedIds}
          expandedNodes={expandedNodes}
          onToggleExpand={toggleExpand}
          onToggleSelect={toggleSelect}
          shouldShowLevel={shouldShowLevel}
        />
      ))}
    </div>
  );
}

interface TerritoryNodeProps {
  territory: any;
  level: number;
  selectedIds: string[];
  expandedNodes: Set<string>;
  onToggleExpand: (id: string) => void;
  onToggleSelect: (id: string) => void;
  shouldShowLevel: (type: string) => boolean;
}

function TerritoryNode({
  territory,
  level,
  selectedIds,
  expandedNodes,
  onToggleExpand,
  onToggleSelect,
  shouldShowLevel,
}: TerritoryNodeProps) {
  const isExpanded = expandedNodes.has(territory.id);
  const isSelected = selectedIds.includes(territory.id);
  const hasChildren = territory.children && territory.children.length > 0;

  if (!shouldShowLevel(territory.type)) {
    return null;
  }

  return (
    <div>
      <div
        className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-gray-100"
        style={{ paddingLeft: `${level * 20 + 8}px` }}
      >
        {/* Expand/Collapse Button */}
        {hasChildren ? (
          <button
            onClick={() => onToggleExpand(territory.id)}
            className="flex-shrink-0 text-gray-500 hover:text-gray-700"
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        ) : (
          <div className="w-4" />
        )}

        {/* Checkbox */}
        <button
          onClick={() => onToggleSelect(territory.id)}
          className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded border-2 ${
            isSelected
              ? 'border-blue-600 bg-blue-600'
              : 'border-gray-300 bg-white hover:border-blue-400'
          }`}
        >
          {isSelected && <Check className="h-3 w-3 text-white" />}
        </button>

        {/* Icon */}
        <MapPin className="h-4 w-4 flex-shrink-0 text-gray-400" />

        {/* Label */}
        <div className="flex-1 truncate">
          <span className="text-sm font-medium text-gray-900">{territory.name}</span>
          <span className="ml-2 text-xs text-gray-500">
            <TypeLabel type={territory.type} />
          </span>
          {territory.userCount > 0 && (
            <span className="ml-2 text-xs text-gray-400">
              ({territory.userCount} usuarios)
            </span>
          )}
        </div>
      </div>

      {/* Children */}
      {isExpanded && hasChildren && (
        <div>
          {territory.children.map((child: any) => (
            <TerritoryNode
              key={child.id}
              territory={child}
              level={level + 1}
              selectedIds={selectedIds}
              expandedNodes={expandedNodes}
              onToggleExpand={onToggleExpand}
              onToggleSelect={onToggleSelect}
              shouldShowLevel={shouldShowLevel}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TypeLabel({ type }: { type: string }) {
  const labels = {
    DEPARTAMENTO: 'Depto.',
    MUNICIPIO: 'Mun.',
    COMUNA: 'Com.',
    BARRIO: 'Bar.',
  };

  return <>{labels[type as keyof typeof labels] || type}</>;
}
