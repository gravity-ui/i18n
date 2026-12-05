import {config} from 'eslint-config/react-internal';
import i18nEslintPlugin from '@gravity-ui/eslint-plugin-i18n';

/** @type {import("eslint").Linter.Config} */
export default [
    ...config,
    {
        plugins: {
            'i18n-eslint-plugin': i18nEslintPlugin,
        },
        rules: {
            // Every message set of a library needs a public name
            'i18n-eslint-plugin/messages-namespace': 'error',
            'i18n-eslint-plugin/restrict-i18n-imports': 'error',
            'i18n-eslint-plugin/sort-message-locales': 'error',
            'i18n-eslint-plugin/string-literal-keys': [
                'error',
                {
                    i18nSpecifier: ['t'],
                    jsxI18nSpecifier: ['Message'],
                },
            ],
        },
    },
];
