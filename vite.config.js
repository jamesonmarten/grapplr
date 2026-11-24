import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // NEXT_PUBLIC_SUPABASE_* are the public vars the Vercel Supabase integration creates.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_SUPABASE_'],
  // api.js uses top-level await to pick the data adapter
  build: { target: 'es2022' },
})
