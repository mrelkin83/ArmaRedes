'use client';

import { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useMyTree } from '@/hooks/useGenealogy';
import type { TreeNode } from '@/lib/api/genealogy';
import { Loader2, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

/**
 * 🔴 CONTRATO TÉCNICO: Árbol de Poder
 * MÓDULO CENTRAL - Visualización genealógica interactiva
 */

interface PowerTreeProps {
  maxDepth?: number;
  width?: number;
  height?: number;
}

interface D3TreeNode extends d3.HierarchyPointNode<TreeNode> {
  _children?: this[];
}

export function PowerTree({ maxDepth = 5, width = 1200, height = 800 }: PowerTreeProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);
  const { data, isLoading, error } = useMyTree(maxDepth);

  useEffect(() => {
    if (!data || !svgRef.current) return;

    // Limpiar SVG anterior
    d3.select(svgRef.current).selectAll('*').remove();

    // Configuración
    const margin = { top: 20, right: 120, bottom: 20, left: 120 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    // SVG principal
    const svg = d3
      .select(svgRef.current)
      .attr('width', width)
      .attr('height', height);

    // Grupo principal con zoom
    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 3])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom as any);

    // Tree layout
    const treeLayout = d3.tree<TreeNode>().size([innerHeight, innerWidth]);

    // Convertir datos a jerarquía D3
    const root = d3.hierarchy(data) as D3TreeNode;

    // Colapsar nodos después del nivel 2 por defecto
    root.descendants().forEach((d: D3TreeNode) => {
      if ((d.depth || 0) > 2 && d.children) {
        d._children = d.children as D3TreeNode[];
        d.children = undefined;
      }
    });

    // Aplicar layout
    treeLayout(root);

    // Función para actualizar el árbol
    function update(source: D3TreeNode) {
      const nodes = root.descendants() as D3TreeNode[];
      const links = root.links();

      // Normalizar profundidad
      nodes.forEach((d) => {
        d.y = (d.depth || 0) * 180;
      });

      // Enlaces (líneas)
      const link = g
        .selectAll<SVGPathElement, d3.HierarchyPointLink<TreeNode>>('.link')
        .data(links, (d: any) => d.target.data.id);

      // Enlaces - Enter
      const linkEnter = link
        .enter()
        .append('path')
        .attr('class', 'link')
        .attr('fill', 'none')
        .attr('stroke', '#cbd5e1')
        .attr('stroke-width', 2)
        .attr('d', (d) => {
          const o = { x: source.x || 0, y: source.y || 0 };
          return diagonal(o, o);
        });

      // Enlaces - Update
      link
        .merge(linkEnter)
        .transition()
        .duration(500)
        .attr('d', (d) => diagonal(d.source as any, d.target as any));

      // Enlaces - Exit
      link
        .exit()
        .transition()
        .duration(500)
        .attr('d', (d) => {
          const o = { x: source.x || 0, y: source.y || 0 };
          return diagonal(o, o);
        })
        .remove();

      // Nodos
      const node = g
        .selectAll<SVGGElement, D3TreeNode>('.node')
        .data(nodes, (d: any) => d.data.id);

      // Nodos - Enter
      const nodeEnter = node
        .enter()
        .append('g')
        .attr('class', 'node')
        .attr('transform', (d) => `translate(${source.y || 0},${source.x || 0})`)
        .on('click', (event, d) => {
          event.stopPropagation();
          toggle(d);
          setSelectedNode(d.data);
        });

      // Círculos de nodos
      nodeEnter
        .append('circle')
        .attr('r', 0)
        .attr('fill', (d) => {
          if (d.depth === 0) return '#2563eb'; // Azul para raíz
          return d._children ? '#10b981' : '#fff'; // Verde si tiene hijos colapsados, blanco si no
        })
        .attr('stroke', (d) => {
          const role = d.data.role;
          if (role === 'ADMIN') return '#dc2626';
          if (role === 'LEADER') return '#f59e0b';
          if (role === 'COORDINATOR') return '#8b5cf6';
          return '#64748b';
        })
        .attr('stroke-width', 3)
        .style('cursor', 'pointer');

      // Nombres de nodos
      nodeEnter
        .append('text')
        .attr('dy', '.35em')
        .attr('x', (d) => ((d.children || d._children) ? -13 : 13))
        .attr('text-anchor', (d) => ((d.children || d._children) ? 'end' : 'start'))
        .text((d) => d.data.fullName)
        .style('fill-opacity', 0)
        .style('font-size', '12px')
        .style('font-weight', '500');

      // Puntos debajo del nombre
      nodeEnter
        .append('text')
        .attr('dy', '1.5em')
        .attr('x', (d) => ((d.children || d._children) ? -13 : 13))
        .attr('text-anchor', (d) => ((d.children || d._children) ? 'end' : 'start'))
        .text((d) => `${d.data.points} pts • ${d.data.totalDescendants} desc`)
        .style('fill-opacity', 0)
        .style('font-size', '10px')
        .style('fill', '#64748b');

      // Nodos - Update
      const nodeUpdate = nodeEnter.merge(node);

      nodeUpdate
        .transition()
        .duration(500)
        .attr('transform', (d) => `translate(${d.y},${d.x})`);

      nodeUpdate
        .select('circle')
        .transition()
        .duration(500)
        .attr('r', 10)
        .attr('fill', (d) => {
          if (d.depth === 0) return '#2563eb';
          return d._children ? '#10b981' : '#fff';
        });

      nodeUpdate.selectAll('text').transition().duration(500).style('fill-opacity', 1);

      // Nodos - Exit
      const nodeExit = node
        .exit()
        .transition()
        .duration(500)
        .attr('transform', (d) => `translate(${source.y || 0},${source.x || 0})`)
        .remove();

      nodeExit.select('circle').attr('r', 0);
      nodeExit.selectAll('text').style('fill-opacity', 0);
    }

    // Función para expandir/colapsar
    function toggle(d: D3TreeNode) {
      if (d.children) {
        d._children = d.children;
        d.children = undefined;
      } else {
        d.children = d._children;
        d._children = undefined;
      }
      update(d);
    }

    // Función para dibujar líneas curvas
    function diagonal(s: any, d: any) {
      return `M ${s.y} ${s.x}
              C ${(s.y + d.y) / 2} ${s.x},
                ${(s.y + d.y) / 2} ${d.x},
                ${d.y} ${d.x}`;
    }

    // Dibujar árbol inicial
    update(root);

    // Centrar en el nodo raíz
    const initialTransform = d3.zoomIdentity.translate(margin.left, height / 2);
    svg.call(zoom.transform as any, initialTransform);
  }, [data, width, height]);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center rounded-lg border border-gray-200 bg-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-2 text-sm text-gray-600">Cargando árbol genealógico...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <p className="text-red-800">Error al cargar el árbol genealógico</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between rounded-lg bg-white p-4 shadow">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Árbol de Poder</h2>
          <p className="text-sm text-gray-600">
            Haz clic en los nodos para expandir/colapsar ramas
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => {
              const svg = d3.select(svgRef.current);
              const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.1, 3]);
              svg.transition().duration(300).call(zoom.scaleBy as any, 1.2);
            }}
            className="rounded-lg border border-gray-300 p-2 hover:bg-gray-50"
            title="Acercar"
          >
            <ZoomIn className="h-5 w-5 text-gray-600" />
          </button>
          <button
            onClick={() => {
              const svg = d3.select(svgRef.current);
              const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.1, 3]);
              svg.transition().duration(300).call(zoom.scaleBy as any, 0.8);
            }}
            className="rounded-lg border border-gray-300 p-2 hover:bg-gray-50"
            title="Alejar"
          >
            <ZoomOut className="h-5 w-5 text-gray-600" />
          </button>
          <button
            onClick={() => {
              const svg = d3.select(svgRef.current);
              const zoom = d3.zoom<SVGSVGElement, unknown>().scaleExtent([0.1, 3]);
              const transform = d3.zoomIdentity.translate(120, height / 2).scale(1);
              svg.transition().duration(500).call(zoom.transform as any, transform);
            }}
            className="rounded-lg border border-gray-300 p-2 hover:bg-gray-50"
            title="Resetear vista"
          >
            <Maximize2 className="h-5 w-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow">
        <svg ref={svgRef} className="w-full" style={{ minHeight: `${height}px` }} />
      </div>

      {/* Legend */}
      <div className="rounded-lg bg-white p-4 shadow">
        <h3 className="mb-3 text-sm font-semibold text-gray-900">Leyenda</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full border-4 border-red-600 bg-white" />
            <span className="text-sm text-gray-600">Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full border-4 border-amber-500 bg-white" />
            <span className="text-sm text-gray-600">Líder</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full border-4 border-purple-600 bg-white" />
            <span className="text-sm text-gray-600">Coordinador</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full border-4 border-slate-500 bg-white" />
            <span className="text-sm text-gray-600">Usuario</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-green-500" />
            <span className="text-sm text-gray-600">Con hijos colapsados</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-blue-600" />
            <span className="text-sm text-gray-600">Nodo raíz (tú)</span>
          </div>
        </div>
      </div>

      {/* Selected Node Info */}
      {selectedNode && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
          <h3 className="mb-2 font-semibold text-blue-900">Nodo Seleccionado</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="text-blue-700">Nombre:</span>{' '}
              <span className="font-medium text-blue-900">{selectedNode.fullName}</span>
            </div>
            <div>
              <span className="text-blue-700">Rol:</span>{' '}
              <span className="font-medium text-blue-900">{selectedNode.role}</span>
            </div>
            <div>
              <span className="text-blue-700">Puntos:</span>{' '}
              <span className="font-medium text-blue-900">{selectedNode.points}</span>
            </div>
            <div>
              <span className="text-blue-700">Nivel:</span>{' '}
              <span className="font-medium text-blue-900">{selectedNode.hierarchyLevel}</span>
            </div>
            <div>
              <span className="text-blue-700">Descendientes:</span>{' '}
              <span className="font-medium text-blue-900">{selectedNode.totalDescendants}</span>
            </div>
            <div>
              <span className="text-blue-700">Hijos Directos:</span>{' '}
              <span className="font-medium text-blue-900">{selectedNode.directChildren}</span>
            </div>
          </div>
        </div>
      )}

      {/* Technical Contract Notice */}
      <div className="rounded-lg bg-blue-50 p-4">
        <p className="text-sm text-blue-900">
          <strong>🔴 Contrato Técnico:</strong> Este árbol muestra tu estructura genealógica{' '}
          <strong>inmutable</strong>. Cada conexión es permanente y no puede modificarse.
        </p>
      </div>
    </div>
  );
}
