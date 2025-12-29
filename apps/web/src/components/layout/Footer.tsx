'use client';

import { Mail, Phone, Globe } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 py-4 px-6 mt-auto">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-600">
          <div className="text-center sm:text-left">
            <p className="font-medium text-gray-900">Soporte Técnico</p>
            <p className="text-gray-600">Ing. Elkin Liñan</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="mailto:mr.elkin@hotmail.com"
              className="flex items-center gap-2 hover:text-blue-600 transition-colors"
              title="Enviar email"
            >
              <Mail className="w-4 h-4" />
              <span className="hidden sm:inline">mr.elkin@hotmail.com</span>
            </a>

            <a
              href="https://wa.me/573124132002"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-green-600 transition-colors"
              title="Contactar por WhatsApp"
            >
              <Phone className="w-4 h-4" />
              <span className="hidden sm:inline">+57 312 413 2002</span>
            </a>

            <a
              href="https://www.kgbsystem.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-blue-600 transition-colors"
              title="Visitar sitio web"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">www.kgbsystem.com</span>
            </a>
          </div>

          <div className="text-center sm:text-right text-xs text-gray-500">
            <p>&copy; {new Date().getFullYear()} ArmaRedes</p>
            <p>@MrElkin</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
