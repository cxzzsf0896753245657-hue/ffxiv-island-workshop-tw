import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import wasmPack from 'vite-plugin-wasm-pack';

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  build: {
    minify: true,
    assetsInlineLimit: 0, // 圖示都輸出成獨立檔案：用到才下載，也能被瀏覽器快取
    rollupOptions: {
      input: {
        main: 'index.html',
        ngld: 'ngld.html',
      },
    },
  },
  plugins: [
    wasmPack('../mji-craftwork'),
    vue({
      template: {
        compilerOptions: {
          isCustomElement: tag => tag === "icon",
        }
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  define: {
    BUILD_TIMESTAMP: new Date().getTime(),
  }
})
