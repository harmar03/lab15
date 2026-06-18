import { defineConfig } from 'vitest/config'
import { createRequire } from 'node:module'

// Vite no incluye 'sqlite' en su lista de built-ins (añadido en Node 22.5).
// El plugin intercepta la importacion y la reescribe como modulo virtual
// que exporta el modulo nativo en tiempo de ejecucion.
const VIRTUAL = '\0virtual:node-sqlite'

const nodeBuiltinPlugin = {
  name: 'node-sqlite-external',
  enforce: 'pre',
  resolveId(id) {
    if (id === 'node:sqlite' || id === 'sqlite') return VIRTUAL
  },
  load(id) {
    if (id === VIRTUAL) {
      return `
        import { createRequire } from 'node:module';
        const _require = createRequire(import.meta.url);
        const _m = _require('node:sqlite');
        export const DatabaseSync = _m.DatabaseSync;
        export const StatementSync  = _m.StatementSync;
      `
    }
  }
}

export default defineConfig({
  plugins: [nodeBuiltinPlugin],
  test: {
    environment: 'node',
    pool: 'forks',
    env: {
      DB_PATH: ':memory:'
    }
  }
})
