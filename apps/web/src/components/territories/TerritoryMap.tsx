'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Maximize2, Minimize2 } from 'lucide-react';

// Mapbox access token - Should be in environment variables
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || '';

interface Territory {
  id: string;
  name: string;
  code: string;
  type: string;
  metadata?: {
    latitude?: number;
    longitude?: number;
    latitud?: number;
    longitud?: number;
    population?: number;
    surface?: number;
  };
  parent?: {
    name: string;
  };
}

interface TerritoryMapProps {
  territories: Territory[];
  selectedTerritory?: Territory | null;
  onTerritoryClick?: (territory: Territory) => void;
  height?: string;
}

export default function TerritoryMap({
  territories,
  selectedTerritory,
  onTerritoryClick,
  height = '600px',
}: TerritoryMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    // Check if Mapbox token is available
    if (!MAPBOX_TOKEN) {
      console.warn('Mapbox access token not found. Please add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN to your .env file');
      return;
    }

    mapboxgl.accessToken = MAPBOX_TOKEN;

    // Colombia center coordinates
    const colombiaCenter: [number, number] = [-74.2973, 4.5709];

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: colombiaCenter,
      zoom: 5,
    });

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');

    // Add fullscreen control
    map.current.addControl(new mapboxgl.FullscreenControl(), 'top-right');

    map.current.on('load', () => {
      setMapLoaded(true);
    });

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Update markers when territories change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Clear existing markers
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];

    // Filter territories with valid coordinates
    const territoriesWithCoords = territories.filter((territory) => {
      const lat = territory.metadata?.latitude || territory.metadata?.latitud;
      const lng = territory.metadata?.longitude || territory.metadata?.longitud;
      return lat && lng && !isNaN(lat) && !isNaN(lng);
    });

    if (territoriesWithCoords.length === 0) return;

    // Create bounds to fit all markers
    const bounds = new mapboxgl.LngLatBounds();

    // Add markers for each territory
    territoriesWithCoords.forEach((territory) => {
      const lat = territory.metadata?.latitude || territory.metadata?.latitud!;
      const lng = territory.metadata?.longitude || territory.metadata?.longitud!;

      // Create marker element
      const markerEl = document.createElement('div');
      markerEl.className = 'territory-marker';
      markerEl.style.width = '30px';
      markerEl.style.height = '30px';
      markerEl.style.cursor = 'pointer';

      // Determine color based on type
      const color = getMarkerColor(territory.type);

      // Create custom marker with icon
      const marker = new mapboxgl.Marker({
        element: markerEl,
        color: color,
      })
        .setLngLat([lng, lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 25 }).setHTML(`
            <div style="padding: 8px; min-width: 200px;">
              <h3 style="font-weight: 600; font-size: 14px; margin-bottom: 4px;">${territory.name}</h3>
              <p style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">
                <strong>Código:</strong> ${territory.code}
              </p>
              <p style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">
                <strong>Tipo:</strong> ${getTypeLabel(territory.type)}
              </p>
              ${territory.parent ? `<p style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">
                <strong>Padre:</strong> ${territory.parent.name}
              </p>` : ''}
              ${territory.metadata?.population ? `<p style="font-size: 12px; color: #6b7280; margin-bottom: 4px;">
                <strong>Población:</strong> ${territory.metadata.population.toLocaleString()}
              </p>` : ''}
              ${territory.metadata?.surface ? `<p style="font-size: 12px; color: #6b7280;">
                <strong>Superficie:</strong> ${territory.metadata.surface.toLocaleString()} km²
              </p>` : ''}
            </div>
          `)
        )
        .addTo(map.current!);

      // Add click listener
      markerEl.addEventListener('click', () => {
        if (onTerritoryClick) {
          onTerritoryClick(territory);
        }
      });

      markers.current.push(marker);
      bounds.extend([lng, lat]);
    });

    // Fit map to bounds
    if (territoriesWithCoords.length > 0) {
      map.current.fitBounds(bounds, {
        padding: 50,
        maxZoom: 12,
      });
    }
  }, [territories, mapLoaded, onTerritoryClick]);

  // Highlight selected territory
  useEffect(() => {
    if (!map.current || !selectedTerritory) return;

    const lat = selectedTerritory.metadata?.latitude || selectedTerritory.metadata?.latitud;
    const lng = selectedTerritory.metadata?.longitude || selectedTerritory.metadata?.longitud;

    if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
      map.current.flyTo({
        center: [lng, lat],
        zoom: 10,
        duration: 2000,
      });

      // Open popup for selected territory
      const marker = markers.current.find((m) => {
        const markerLngLat = m.getLngLat();
        return markerLngLat.lng === lng && markerLngLat.lat === lat;
      });

      if (marker) {
        marker.togglePopup();
      }
    }
  }, [selectedTerritory]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  if (!MAPBOX_TOKEN) {
    return (
      <div
        className="flex items-center justify-center rounded-lg bg-gray-100 border-2 border-dashed border-gray-300"
        style={{ height }}
      >
        <div className="text-center p-6">
          <MapPin className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <p className="text-gray-600 font-medium mb-2">Mapa no disponible</p>
          <p className="text-sm text-gray-500 max-w-md">
            Para visualizar el mapa, configura <code className="bg-gray-200 px-2 py-1 rounded">NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code> en tu archivo .env
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      <div
        ref={mapContainer}
        className="rounded-lg overflow-hidden shadow-lg"
        style={{ height: isFullscreen ? '100vh' : height }}
      />
      <button
        onClick={toggleFullscreen}
        className="absolute top-4 left-4 bg-white p-2 rounded-md shadow-md hover:bg-gray-50 z-10"
        title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
      >
        {isFullscreen ? (
          <Minimize2 className="h-5 w-5 text-gray-600" />
        ) : (
          <Maximize2 className="h-5 w-5 text-gray-600" />
        )}
      </button>
    </div>
  );
}

function getMarkerColor(type: string): string {
  const colors: Record<string, string> = {
    DEPARTAMENTO: '#3B82F6', // blue-500
    MUNICIPIO: '#10B981', // green-500
    COMUNA: '#8B5CF6', // purple-500
    BARRIO: '#F59E0B', // yellow-500
  };
  return colors[type] || '#6B7280'; // gray-500
}

function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    DEPARTAMENTO: 'Departamento',
    MUNICIPIO: 'Municipio',
    COMUNA: 'Comuna',
    BARRIO: 'Barrio',
  };
  return labels[type] || type;
}
