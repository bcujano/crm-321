'use client'

import { Database, Webhook, Bell, Shield } from 'lucide-react'
import Atajos from '@/components/Atajos'
import LlavesIA from '@/components/LlavesIA'
import ConexionMeta from '@/components/suscripcion/ConexionMeta'
import AgenteWhatsApp from '@/components/suscripcion/AgenteWhatsApp'

export default function SettingsPage() {
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Configuración</h1>
        <p className="text-sm text-text-muted mt-1">
          Configuración del sistema CRM 321
        </p>
      </div>

      <Atajos items={[{ href: '/admin', label: 'Equipo y accesos' }, { href: '/registro-reuniones', label: 'Registro de reuniones' }]} />

      <LlavesIA />
      <ConexionMeta />
      <AgenteWhatsApp />

      <div className="space-y-6 max-w-2xl">
        {/* Supabase */}
        <div className="bg-white rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <Database size={20} className="text-accent" />
            <h3 className="font-semibold">Base de Datos (Supabase)</h3>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Supabase URL</label>
              <input
                type="text"
                placeholder="https://tu-proyecto.supabase.co"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Anon Key</label>
              <input
                type="password"
                placeholder="tu-anon-key"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <p className="text-xs text-text-muted">
              Configura en el archivo .env.local. Crea un proyecto gratis en supabase.com
            </p>
          </div>
        </div>

        {/* n8n Webhook */}
        <div className="bg-white rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <Webhook size={20} className="text-accent" />
            <h3 className="font-semibold">Integración n8n</h3>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Webhook URL</label>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 text-sm bg-surface-alt rounded-lg font-mono">
                  https://tu-dominio.com/api/webhook
                </code>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Webhook Secret</label>
              <input
                type="password"
                placeholder="tu-secreto"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent/20"
              />
            </div>
            <div className="bg-surface-alt rounded-lg p-3">
              <p className="text-xs font-medium mb-2">Endpoints disponibles para n8n:</p>
              <div className="space-y-1 text-xs font-mono text-text-muted">
                <p>POST /api/webhook — action: new_lead, update_lead, log_activity, follow_up_sent</p>
                <p>GET /api/webhook?type=pending_follow_ups — Leads con seguimiento pendiente</p>
                <p>GET /api/webhook?type=hot_leads — Leads calientes</p>
                <p>GET /api/leads — Lista de leads con filtros</p>
                <p>POST /api/leads — Crear lead</p>
                <p>GET /api/dashboard — Métricas del dashboard</p>
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-white rounded-xl p-6 border border-border">
          <div className="flex items-center gap-3 mb-4">
            <Bell size={20} className="text-accent" />
            <h3 className="font-semibold">Notificaciones</h3>
          </div>
          <div className="space-y-3">
            <label className="flex items-center justify-between">
              <span className="text-sm">Notificar seguimientos pendientes</span>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-accent" />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-sm">Notificar leads calientes sin contacto</span>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-accent" />
            </label>
            <label className="flex items-center justify-between">
              <span className="text-sm">Resumen diario por WhatsApp</span>
              <input type="checkbox" className="w-4 h-4 accent-accent" />
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
