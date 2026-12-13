import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [react(), tailwindcss()],
    build: {
        target: 'es2022',
        chunkSizeWarningLimit: 1600,
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (id.includes('node_modules/three/')) return 'three';
                    if (id.includes('@react-three') || id.includes('postprocessing') || id.includes('n8ao')) return 'r3f';
                    if (id.includes('gsap') || id.includes('lenis')) return 'anim';
                }
            }
        }
    }
});
