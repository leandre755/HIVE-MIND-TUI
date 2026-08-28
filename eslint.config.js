import js from '@eslint/js';
import { config as tseslintConfig, configs as tseslintConfigs } from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import { configs as sonarjsConfigs } from 'eslint-plugin-sonarjs';
import security from 'eslint-plugin-security';
import eslintConfigPrettier from 'eslint-config-prettier';

export default tseslintConfig(
  {
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
  },

  js.configs.recommended,
  ...tseslintConfigs.recommended,
  sonarjsConfigs.recommended,
  security.configs.recommended,

  {
    files: ['**/*.tsx', '**/*.jsx', 'src/**/*.ts', 'src/**/*.tsx'],
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    ignores: [
      '**/node_modules/**',
      'dist/**',
      'coverage/**',
      'session/**',
      'temp/**',
    ],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        process: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        exports: 'writable',
        module: 'readonly',
        require: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/ban-ts-comment': 'error',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          args: 'all',
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],
      'no-console': 'off',
      'prefer-const': 'error',
      'no-var': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-duplicate-imports': 'error',
      'no-warning-comments': [
        'error',
        {
          terms: ['todo', 'fixme', 'stub'],
          location: 'anywhere',
        },
      ],
    },
  },
  eslintConfigPrettier
);
