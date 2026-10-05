// Servidor local para pruebas de Academy SIN Pixel real ni WhatsApp a dirección.
// Uso: node scripts/academy-pruebas/dev-seguro.mjs  (puerto 3322) · en launch.json: «crm-321-seguro».
import { spawn } from 'node:child_process'

const env = { ...process.env, ACADEMY_PIXEL_ID: '', META_TEST_EVENT_CODE: '', DIRECCION_TELEFONO: '+593000000000', ACADEMY_PROBAR_ESTILOS: '1' }
const p = spawn('npx', ['next', 'dev', '--turbopack', '-p', '3322'], { env, stdio: 'inherit', shell: true })
p.on('exit', c => process.exit(c ?? 0))
