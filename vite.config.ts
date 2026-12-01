import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

const api = { target: 'http://localhost:3001' }

export default defineConfig({
    plugins: [react()],
    server: {
        port: 3000,
        proxy: { '/list': api, '/picklist': api, '/lottery': api, '/test': api },
    },
    build: { outDir: 'build' },
    test: { include: ['src/**/*.test.{ts,tsx}'] }, // keep vitest out of back/ (jest)
})
