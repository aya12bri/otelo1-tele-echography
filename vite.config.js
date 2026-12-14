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
                // dot-separated names (changed from name-hash) so browsers that cached a bad answer get fresh URLs
                entryFileNames: 'assets/[name].[hash].js',
                chunkFileNames: 'assets/[name].[hash].js',
                assetFileNames: 'assets/[name].[hash][extname]',
                manualChunks(id) {
                    if (id.includes('node_modules/three/')) return 'three';
                    if (id.includes('@react-three') || id.includes('postprocessing') || id.includes('n8ao')) return 'r3f';
                    if (id.includes('gsap') || id.includes('lenis')) return 'anim';
                }
            }
        }
    }
});
