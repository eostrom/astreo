import {defineConfig, globalIgnores} from 'eslint/config'
import typescriptEslint from '@typescript-eslint/eslint-plugin'
import astro from 'eslint-plugin-astro'
import globals from 'globals'
import * as parser from 'astro-eslint-parser'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import js from '@eslint/js'
import {FlatCompat} from '@eslint/eslintrc'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const compat = new FlatCompat({
  baseDirectory: __dirname,
  recommendedConfig: js.configs.recommended,
  allConfig: js.configs.all
})

export default defineConfig([
  globalIgnores(['**/dist', '.astro']),
  ...astro.configs['flat/recommended'],
  // Scope the a11y rules to Astro files; the preset's final config has no
  // `files` entry and would otherwise run JSX-oriented rules on plain JS/TS.
  ...astro.configs['flat/jsx-a11y-recommended'].map((config) => ({
    ...config,
    files: config.files ?? ['**/*.astro']
  })),
  {
    extends: compat.extends(
      'eslint:recommended',
      'plugin:@typescript-eslint/recommended',
      'prettier'
    ),

    plugins: {
      '@typescript-eslint': typescriptEslint,
    },

    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node
      },

      ecmaVersion: 'latest',
      sourceType: 'module',

      parserOptions: {
        parser: '@typescript-eslint/parser'
      }
    }
  }, {
    files: ['**/.eslintrc.{js,cjs}'],

    languageOptions: {
      globals: {
        ...globals.node
      },

      ecmaVersion: 5,
      sourceType: 'commonjs'
    }
  }, {
    files: ['**/*.astro'],

    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        {varsIgnorePattern: '^Props$'}
      ]
    },

    languageOptions: {
      parser: parser,
      ecmaVersion: 5,
      sourceType: 'script',

      parserOptions: {
        parser: '@typescript-eslint/parser',
        extraFileExtensions: ['.astro']
      }
    }
  }
])