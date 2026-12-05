import {createIntl} from '@gravity-ui/i18n-react';

import i18nConfig from '../i18n.config';

const {allowedLocales, defaultFallback} = i18nConfig;

export const intl = createIntl({
    allowedLocales: [...allowedLocales],
    defaultFallback,
    locale: 'ru',
    onError: (error) => {
        console.error(error);
    },
});
