import js from '@eslint/js'
import hooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
import ts from 'typescript-eslint'

export default defineConfig(
  { ignores: ['.claude', 'capturas', 'dist', '.e2e-dist', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ts.configs.recommended,
  hooks.configs.flat.recommended,
  { files: ['public/*.js'], languageOptions: { globals: { document: 'readonly', localStorage: 'readonly', matchMedia: 'readonly' } } },
  { files: ['scripts/*.mjs'], languageOptions: { globals: { process: 'readonly', console: 'readonly', document: 'readonly', URL: 'readonly' } } },
)
