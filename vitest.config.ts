import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
  test: {
    include: ['src/**/*.test.ts'],
    env: { NEXT_PUBLIC_SUPABASE_URL: 'https://prueba.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'prueba' },
  },
})
