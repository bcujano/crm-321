'use client'

import { Building2, MapPin, Bed, Bath, Car, DollarSign } from 'lucide-react'

const PROPERTIES = [
  {
    id: '1', ref: 'EHO7295836', tipo: 'Casa', ubicacion: 'Los Chillos',
    direccion: 'Conjunto Rincon del Bosque', m2_construidos: 190, m2_terreno: 180,
    dormitorios: 4, banos: 3, parqueaderos: 4, precio: 94000, estado: 'disponible',
  },
  {
    id: '2', ref: 'EHO7310610', tipo: 'Casa', ubicacion: 'Los Chillos',
    direccion: 'Urb. Prados de la Hacienda', m2_construidos: 247.5, m2_terreno: 184.98,
    dormitorios: 5, banos: 3, parqueaderos: 2, precio: 209950, estado: 'disponible',
  },
  {
    id: '3', ref: 'EHO7312001', tipo: 'Casa', ubicacion: 'Los Chillos',
    direccion: 'Urb. Prados de la Hacienda', m2_construidos: 190.5, m2_terreno: 148.85,
    dormitorios: 4, banos: 3, parqueaderos: 2, precio: 172000, estado: 'disponible',
  },
]

const PROJECTS = [
  { nombre: 'Gasolinera Platinum 2', tipo: 'Comercial', ubicacion: 'Riobamba - Via a Guano', m2: 210, precio_m2: 400, estado: 'Completado', desc: 'Contenedores. Oficinas para gasolinera.' },
  { nombre: 'Gas Plaza', tipo: 'Comercial', ubicacion: 'Riobamba - Centro', m2: 1230, precio_m2: 408, estado: 'Completado', desc: 'Contenedores. Plaza comercial con locales.' },
  { nombre: 'Hamburguesas La Madre', tipo: 'Comercial', ubicacion: 'Riobamba', m2: 120, precio_m2: 387, estado: 'Completado', desc: 'Container. Local de hamburguesas.' },
]

export default function PropertiesPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Propiedades e Inventario</h1>
        <p className="text-sm text-text-muted mt-1">
          Propiedades disponibles y portafolio de proyectos
        </p>
      </div>

      <h2 className="text-lg font-bold mb-4">Inventario Activo</h2>
      <div className="grid grid-cols-3 gap-4 mb-8">
        {PROPERTIES.map((prop) => (
          <div key={prop.id} className="bg-white rounded-xl border border-border overflow-hidden">
            <div className="h-32 bg-gradient-to-br from-primary-light to-primary flex items-center justify-center">
              <Building2 size={40} className="text-white/30" />
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-text-muted">{prop.ref}</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-50 text-green-600">
                  {prop.estado}
                </span>
              </div>
              <h3 className="font-semibold">{prop.tipo} - {prop.direccion}</h3>
              <p className="text-xs text-text-muted flex items-center gap-1 mt-1">
                <MapPin size={12} /> {prop.ubicacion}
              </p>

              <div className="flex items-center gap-4 mt-3 text-xs text-text-muted">
                <span className="flex items-center gap-1"><Bed size={12} /> {prop.dormitorios}</span>
                <span className="flex items-center gap-1"><Bath size={12} /> {prop.banos}</span>
                <span className="flex items-center gap-1"><Car size={12} /> {prop.parqueaderos}</span>
                <span>{prop.m2_construidos}m2</span>
              </div>

              <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-lg font-bold">${prop.precio.toLocaleString()}</span>
                <span className="text-xs text-text-muted">
                  ${Math.round(prop.precio / prop.m2_construidos)}/m2
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-bold mb-4">Portafolio de Proyectos</h2>
      <div className="bg-white rounded-xl border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="text-xs text-text-muted border-b border-border">
              <th className="text-left px-4 py-3 font-medium">Proyecto</th>
              <th className="text-left px-4 py-3 font-medium">Tipo</th>
              <th className="text-left px-4 py-3 font-medium">Ubicación</th>
              <th className="text-right px-4 py-3 font-medium">m2</th>
              <th className="text-right px-4 py-3 font-medium">$/m2</th>
              <th className="text-left px-4 py-3 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody>
            {PROJECTS.map((proj) => (
              <tr key={proj.nombre} className="border-b border-border last:border-0 hover:bg-surface-alt">
                <td className="px-4 py-3">
                  <p className="text-sm font-medium">{proj.nombre}</p>
                  <p className="text-xs text-text-muted">{proj.desc}</p>
                </td>
                <td className="px-4 py-3 text-sm">{proj.tipo}</td>
                <td className="px-4 py-3 text-sm text-text-muted">{proj.ubicacion}</td>
                <td className="px-4 py-3 text-sm text-right">{proj.m2}</td>
                <td className="px-4 py-3 text-sm text-right font-medium">${proj.precio_m2}</td>
                <td className="px-4 py-3">
                  <span className="text-xs font-medium px-2 py-1 rounded-full bg-green-50 text-green-600">
                    {proj.estado}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
