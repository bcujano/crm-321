import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: ['ffmpeg-static'],
  // Mercado se dividió en tres pantallas propias. Los enlaces viejos siguen funcionando.
  async redirects() {
    return [
      { source: '/inteligencia', has: [{ type: 'query', key: 'h', value: 'estudio' }], destination: '/mercado/acm', permanent: false },
      { source: '/inteligencia', has: [{ type: 'query', key: 'h', value: 'avaluos' }], destination: '/mercado/avaluo', permanent: false },
      { source: '/inteligencia', has: [{ type: 'query', key: 'h', value: 'index' }], destination: '/mercado/index', permanent: false },
      { source: '/inteligencia', destination: '/mercado/avaluo', permanent: false },
      { source: '/valoracion', destination: '/mercado/avaluo', permanent: false },
    ]
  },
}

export default nextConfig
