import {RuleTester} from 'eslint';

import {getNamespaceByFilename, rule} from '../messages-namespace';

const ruleTester = new RuleTester({languageOptions: {ecmaVersion: 2022, sourceType: 'module'}});

const I18N_FILE = '/project/src/components/InviteDialog/i18n.ts';
const OTHER_FILE = '/project/src/components/InviteDialog/InviteDialog.tsx';

const matchersOptions = [
    {
        namespaceMatchers: [
            /src\/units\/([^/]+)\/components\/([^/]+)/,
            String.raw`src/components/([^/]+)`,
        ],
    },
];

ruleTester.run('messages-namespace', rule, {
    valid: [
        {
            name: 'namespace is set',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: 'InviteDialog'});`,
            filename: I18N_FILE,
        },
        {
            name: 'namespace differs from the file path - it is a public contract, not checked',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: 'Invite'});`,
            filename: I18N_FILE,
        },
        {
            name: 'not i18n.ts - ignored',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}});`,
            filename: OTHER_FILE,
        },
        {
            name: 'another call - ignored',
            code: `export const x = other.createMessages({send: {ru: '', en: ''}});`,
            filename: I18N_FILE,
        },
    ],
    invalid: [
        {
            name: 'no second argument - namespace from the directory name',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}});`,
            output: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: 'InviteDialog'});`,
            filename: I18N_FILE,
            errors: [{messageId: 'missingNamespace'}],
        },
        {
            name: 'multiline call with trailing comma',
            code: `
export const {t} = intl.createMessages(
    {
        send: {ru: '', en: ''},
    },
);
`,
            output: `
export const {t} = intl.createMessages(
    {
        send: {ru: '', en: ''},
    }, {namespace: 'InviteDialog'},
);
`,
            filename: I18N_FILE,
            errors: [{messageId: 'missingNamespace'}],
        },
        {
            name: 'empty options object',
            code: `export const {t} = createMessages({send: {ru: '', en: ''}}, {});`,
            output: `export const {t} = createMessages({send: {ru: '', en: ''}}, {namespace: 'InviteDialog'});`,
            filename: I18N_FILE,
            errors: [{messageId: 'missingNamespace'}],
        },
        {
            name: 'options object with other properties',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {foo: 1});`,
            output: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: 'InviteDialog', foo: 1});`,
            filename: I18N_FILE,
            errors: [{messageId: 'missingNamespace'}],
        },
        {
            name: 'namespace from matchers, groups are joined',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}});`,
            output: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: 'billing.InviteDialog'});`,
            filename: '/project/src/units/billing/components/InviteDialog/i18n.ts',
            options: matchersOptions,
            errors: [{messageId: 'missingNamespace'}],
        },
        {
            name: 'string pattern in matchers',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}});`,
            output: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: 'InviteDialog'});`,
            filename: I18N_FILE,
            options: matchersOptions,
            errors: [{messageId: 'missingNamespace'}],
        },
        {
            name: 'no matcher matched - no fix',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}});`,
            output: null,
            filename: '/project/src/pages/Main/i18n.ts',
            options: matchersOptions,
            errors: [{messageId: 'cannotBuildNamespace'}],
        },
        {
            name: 'namespace is not a string literal',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: NAME});`,
            output: null,
            filename: I18N_FILE,
            errors: [{messageId: 'notStringLiteral'}],
        },
        {
            name: 'empty namespace',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, {namespace: ''});`,
            output: null,
            filename: I18N_FILE,
            errors: [{messageId: 'notStringLiteral'}],
        },
        {
            name: 'options are not an object literal',
            code: `export const {t} = intl.createMessages({send: {ru: '', en: ''}}, options);`,
            output: null,
            filename: I18N_FILE,
            errors: [{messageId: 'notStringLiteral'}],
        },
    ],
});

describe('getNamespaceByFilename', () => {
    it('should use the directory name by default', () => {
        expect(getNamespaceByFilename('C:\\project\\src\\Form\\i18n.ts', undefined, '.')).toBe(
            'Form',
        );
    });

    it('should join capture groups with the separator', () => {
        expect(
            getNamespaceByFilename(
                '/p/src/units/a/components/B/i18n.ts',
                [/units\/(\w+)\/components\/(\w+)/],
                '/',
            ),
        ).toBe('a/B');
    });
});
