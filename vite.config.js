import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      port: 1573,
    },
    define: {
      __AZURE_ENDPOINT__: JSON.stringify(env.VITE_AZURE_OPENAI_ENDPOINT || ''),
      __AZURE_KEY__: JSON.stringify(env.VITE_AZURE_OPENAI_KEY || ''),
      __AZURE_DEPLOYMENT__: JSON.stringify(env.VITE_AZURE_OPENAI_DEPLOYMENT || ''),
      __AZURE_API_VERSION__: JSON.stringify(env.VITE_AZURE_OPENAI_API_VERSION || ''),
      __ANTHROPIC_ENDPOINT__: JSON.stringify(env.ANTHROPIC_ENDPOINT || ''),
      __ANTHROPIC_KEY__: JSON.stringify(env.ANTHROPIC_API_KEY || ''),
      __ANTHROPIC_DEPLOYMENT__: JSON.stringify(env.ANTHROPIC_OPUS_DEPLOYMENT || ''),
    },
  }
})
