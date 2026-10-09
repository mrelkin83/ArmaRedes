module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    // Se incluye tsconfig.spec.json: con sólo tsconfig.json (que excluye
    // **/*.spec.ts) el linter fallaba con un error de parseo en cada test.
    project: ['tsconfig.json', 'tsconfig.spec.json'],
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js'],
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',

    // ignoreRestSiblings: el patron `const { password, ...resto } = user`
    // existe precisamente para descartar el campo; marcarlo como variable sin
    // usar era un falso positivo.
    // argsIgnorePattern: un parametro con prefijo `_` documenta que se acepta
    // de forma deliberada sin consumirse todavia.
    '@typescript-eslint/no-unused-vars': [
      'error',
      { ignoreRestSiblings: true, argsIgnorePattern: '^_' },
    ],
  },
};
