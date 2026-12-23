const reactNativeConfig = require('@react-native/eslint-config/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = [
  { ignores: ['**/node_modules/', 'lib/'] },
  ...reactNativeConfig,
  prettierRecommended,
  {
    rules: {
      // eslint-plugin-ft-flow does not support ESLint 9 and no file uses Flow.
      'ft-flow/define-flow-type': 'off',
      'ft-flow/use-flow-type': 'off',
      // The TypeScript config compiles JSX to `React.createElement`.
      'react/react-in-jsx-scope': 'warn',
      'prettier/prettier': [
        'error',
        {
          quoteProps: 'consistent',
          singleQuote: true,
          tabWidth: 2,
          trailingComma: 'es5',
          useTabs: false,
        },
      ],
    },
  },
];
