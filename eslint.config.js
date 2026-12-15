import sonarjs from 'eslint-plugin-sonarjs';
import unicorn from 'eslint-plugin-unicorn';
import aiFeedback from './index.js';

export default [
    // .claude/ holds skills copied from other projects. They are tools, not plugin code.
    { ignores: ['tests/fixtures/', '.claude/'] },
    sonarjs.configs.recommended,
    {
        ...unicorn.configs.recommended,
        rules: {
            ...unicorn.configs.recommended.rules,
            // The ESLint AST uses null.
            'unicorn/no-null': 'off',
            // The repository writes one-line /** */ comments.
            'unicorn/single-line-block-comment-style': 'off',
            'unicorn/no-asterisk-prefix-in-documentation-comments': 'off',
            // A rule file name is its rule ID, such as no-env-in-test.
            'unicorn/name-replacements': ['error', { checkFilenames: false }],
            // readability/name-before-use asks for a named callback, such as rows.filter(isOpen). This rule forbids that.
            'unicorn/no-array-callback-reference': 'off',
        },
    },
    aiFeedback.configs['writing-tests-info'],
    aiFeedback.configs.readability,
];
