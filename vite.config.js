import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { portfolio } from './src/data/portfolio.js'

const title = `${portfolio.name} | ${portfolio.role}`

/** Fills in the page title and link preview from the portfolio data. */
const pageDetails = {
  name: 'page-details',
  transformIndexHtml: () => [
    { tag: 'title', children: title, injectTo: 'head' },
    { tag: 'meta', attrs: { name: 'description', content: portfolio.description }, injectTo: 'head' },
    { tag: 'meta', attrs: { property: 'og:title', content: title }, injectTo: 'head' },
    { tag: 'meta', attrs: { property: 'og:description', content: portfolio.description }, injectTo: 'head' },
  ],
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    pageDetails,
  ],
})
