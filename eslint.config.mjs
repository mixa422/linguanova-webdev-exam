import js from '@eslint/js';
import globals from 'globals';

const shared = {
  'js/config.js': 'APP_CONFIG',
  'js/api.js': 'ApiClient',
  'js/notifications.js': 'Notifications',
  'js/pricing.js': 'Pricing',
  'js/map.js': 'ResourcesMap'
};

export default [
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: {
        ...globals.browser,
        bootstrap: 'readonly',
        L: 'readonly',
        ...Object.fromEntries(Object.values(shared).map((name) => [name, 'readonly']))
      }
    },
    rules: {
      ...js.configs.recommended.rules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      eqeqeq: 'error',
      semi: ['error', 'always'],
      quotes: ['error', 'single']
    }
  },
  // These classic scripts define globals used by subsequent script tags.
  // Do not declare each exported name twice or count it as unused locally.
  ...Object.entries(shared).map(([file, name]) => ({
    files: [file],
    languageOptions: { globals: { [name]: 'off' } },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^' + name + '$' }]
    }
  }))
];
