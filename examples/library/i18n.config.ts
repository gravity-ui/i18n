import {defineConfig} from '@gravity-ui/i18n-cli/config';

// The library owns only official locales. Everything else comes from outside.
const config = defineConfig({
    allowedLocales: ['ru', 'en'] as const,
    defaultFallback: 'key',

    clientIntlModule: {
        path: 'src/intl.ts',
    },
});

export default config;
