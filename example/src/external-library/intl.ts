import {createIntl} from '@gravity-ui/i18n-react';

// The library owns only official locales. Everything else comes from outside.
export const allowedLocales = ['ru', 'en'] as const;

export const intl = createIntl({
    allowedLocales: [...allowedLocales],
    defaultFallback: 'key',
    locale: 'ru',
    onError: (error) => {
        console.error(error);
    },
});
