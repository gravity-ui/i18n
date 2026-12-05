import path from 'path';

import {RuleTester} from 'eslint';

import {rule} from '../restrict-i18n-imports';

const ruleTester = new RuleTester({languageOptions: {ecmaVersion: 2022, sourceType: 'module'}});

// A real file of this package: packages installed for it are found in its node_modules
const FILE = path.resolve(__dirname, '../../index.ts');

ruleTester.run('restrict-i18n-imports', rule, {
    valid: [
        {name: 'same directory', code: `import {t} from './i18n';`, filename: FILE},
        {
            name: 'alias from exclusions',
            code: `import {t} from '@shared/i18n';`,
            filename: FILE,
            options: [{exclusions: {aliases: ['@shared/i18n']}}],
        },
        {
            name: 'public entry of an installed package',
            code: `import {registerTranslations} from 'eslint/i18n';`,
            filename: FILE,
        },
        {
            name: 'public entry of an installed scoped package',
            code: `import {registerTranslations} from '@gravity-ui/i18n-cli/i18n';`,
            filename: FILE,
        },
    ],
    invalid: [
        {
            name: 'another level',
            code: `import {t} from '../i18n';`,
            filename: FILE,
            errors: 1,
        },
        {
            name: 'nested directory',
            code: `import {t} from './utils/i18n';`,
            filename: FILE,
            errors: 1,
        },
        {
            name: 'project alias that is not a package',
            code: `import {t} from '@shared/i18n';`,
            filename: FILE,
            errors: 1,
        },
        {
            name: 'path alias with a directory that is not a package',
            code: `import {t} from 'not-installed-package-name/i18n';`,
            filename: FILE,
            errors: 1,
        },
    ],
});
