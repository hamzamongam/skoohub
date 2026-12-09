import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import viteTsConfigPaths from 'vite-tsconfig-paths'
import { nitro } from 'nitro/vite'
import tailwindcss from '@tailwindcss/vite'
const config = defineConfig({
  plugins: [
    tanstackStart(),
    // this is the plugin that enables path aliases
    viteTsConfigPaths({
      projects: ['./tsconfig.json'],
    }),
    nitro(),
    tailwindcss(),
    viteReact(),
    // @vitejs/plugin-react v6 dropped its `babel` option; the React Compiler
    // now runs through @rolldown/plugin-babel with the official preset.
    babel({ presets: [reactCompilerPreset()] }),
  ],
  optimizeDeps: {
    exclude: ['tanstack-start-injected-head-scripts'],
  },
})

export default config
