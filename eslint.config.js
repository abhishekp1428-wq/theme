import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
export default [
 { ignores: ['dist/**','node_modules/**','public/themes/**','src/themes/generated/**'] },
 { files: ['**/*.{js,mjs,ts,tsx}'], languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' }, globals: { ...globals.browser, ...globals.node } }, plugins: { '@typescript-eslint': tsPlugin, 'react-hooks': reactHooks }, rules: { ...tsPlugin.configs.recommended.rules, 'no-unused-vars':'off', '@typescript-eslint/no-unused-vars':['error',{argsIgnorePattern:'^_'}], 'react-hooks/rules-of-hooks':'error', 'react-hooks/exhaustive-deps':'warn' } }
];
