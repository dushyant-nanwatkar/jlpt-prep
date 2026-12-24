import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  cacheDir: 'node_modules/.vite-studio',
  server: {
<<<<<<< HEAD
    port: 5174,
    host: true
=======
    port: 5173,
    host: true,
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/JLPT/**'],
    },
    watch: { ignored: ['**/JLPT/**'] },
>>>>>>> 964f8435ec26af7559eb48d4678a110145fbe030
  }
});
