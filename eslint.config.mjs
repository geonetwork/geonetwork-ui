import nx from '@nx/eslint-plugin'
import eslintPluginNoOnlyTests from 'eslint-plugin-no-only-tests'

export default [
  {
    ignores: ['**/dist', '**/out-tsc', '**/tailwind.config.js'],
  },
  ...nx.configs['flat/base'],
  { plugins: { 'no-only-tests': eslintPluginNoOnlyTests } },
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [
            '^.+/jest.setup',
            '^.+/translations/.*.json$',
            '^.+/tools/e2e/.+$',
            '^.+/package.json',
          ],
          depConstraints: [
            {
              sourceTag: 'type:feature',
              onlyDependOnLibsWithTags: [
                'type:feature',
                'type:data-access',
                'type:ui',
                'type:util',
                'type:api',
              ],
              notDependOnLibsWithTags: ['scope:app-config'],
            },
            {
              sourceTag: 'type:data-access',
              onlyDependOnLibsWithTags: ['type:data-access'],
            },
            {
              sourceTag: 'type:ui',
              onlyDependOnLibsWithTags: [
                'type:ui',
                'scope:i18n',
                'scope:shared',
              ],
            },
            {
              sourceTag: 'type:util',
              onlyDependOnLibsWithTags: ['type:util'],
              notDependOnLibsWithTags: ['scope:app-config'],
            },
            {
              sourceTag: 'type:app',
              onlyDependOnLibsWithTags: [
                'type:feature',
                'type:data-access',
                'type:ui',
                'type:util',
                'type:api',
              ],
            },
            {
              sourceTag: 'type:api',
              onlyDependOnLibsWithTags: ['type:api', 'scope:shared'],
              notDependOnLibsWithTags: ['scope:app-config'],
            },
            {
              sourceTag: 'scope:webcomponents',
              onlyDependOnLibsWithTags: [
                'type:app',
                'type:feature',
                'type:data-access',
                'type:ui',
                'type:util',
                'type:api',
              ],
            },
          ],
        },
      ],
    },
  },
  ...nx.configs['flat/typescript'],
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-unused-expressions': [
        'error',
        {
          allowShortCircuit: true,
          allowTernary: true,
        },
      ],
    },
  },
  ...nx.configs['flat/javascript'],
  {
    files: ['**/*.js', '**/*.jsx'],
    rules: {
      '@typescript-eslint/no-unused-expressions': [
        'error',
        {
          allowShortCircuit: true,
          allowTernary: true,
        },
      ],
    },
  },
  {
    // Added to `recommended` by @eslint/js 10, not enabled yet
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      'preserve-caught-error': 'off',
    },
  },
  {
    files: ['**/*.ts', '**/*.js'],
    ignores: [
      '**/*.spec.ts',
      '**/*.stories.ts',
      '**/*.cy.ts',
      '**/*-e2e/**',
      '**/cypress/**',
      '**/common/fixtures/**',
      '**/*.config.{ts,js}',
    ],
    rules: {
      complexity: ['error', 15],
      'max-lines-per-function': [
        'error',
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
      'max-lines': [
        'error',
        { max: 500, skipBlankLines: true, skipComments: true },
      ],
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.cy.ts'],
    rules: {
      'no-only-tests/no-only-tests': 'error',
    },
  },
]

// Rules for the projects with Angular code, to add after the base config
export const angularConfig = ({ directivePrefix, componentPrefix }) => [
  ...nx.configs['flat/angular'],
  {
    files: ['**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        {
          type: 'attribute',
          prefix: directivePrefix,
          style: 'camelCase',
        },
      ],
      '@angular-eslint/component-selector': [
        'error',
        {
          type: 'element',
          prefix: componentPrefix,
          style: 'kebab-case',
        },
      ],
      '@angular-eslint/prefer-standalone': 'off',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    },
  },
  ...nx.configs['flat/angular-template'],
]
