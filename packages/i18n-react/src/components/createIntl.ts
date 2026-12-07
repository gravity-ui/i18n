import type React from 'react';

import {
    type LocalizedMessageDescriptor,
    clearCacheOnPlace,
    createExternalMessagesRegistry,
    getFallbackLocalesList,
    getFormatters,
    getIntlFormatters,
    isFallbackOnEmptyString,
    onErrorFactory,
    shouldFormatBySourceLocale,
    validateExternalFallbackLocales,
    validateLocale,
    withExternalLocales,
} from '@gravity-ui/i18n-core';
import {createIntl as coreCreateIntl, createIntlCache} from 'react-intl';

import type {IntlConfig, IntlShape, ResolvedIntlConfig} from '../types';

import {factoryCreateMessagesFunction} from './factoryCreateMessagesFunction';

export function createIntl<AvailableLocale extends string>(
    config: IntlConfig<AvailableLocale>,
): IntlShape<AvailableLocale> {
    let currentLocale = config.locale;

    const cache = createIntlCache();
    const externalMessages = createExternalMessagesRegistry();

    const createCoreIntl = (locale: string, intlCache = createIntlCache()) =>
        coreCreateIntl(
            {
                fallbackOnEmptyString: isFallbackOnEmptyString(config),
                ...config,
                locale,
                defaultLocale: locale,
                onError: onErrorFactory({onError: config.onError}),
            },
            intlCache,
        );

    const coreIntl = createCoreIntl(currentLocale, cache);

    const messageIntls = new Map([[currentLocale, coreIntl]]);

    const formatMessage = ((descriptor: LocalizedMessageDescriptor, ...rest: unknown[]) => {
        const sourceLocale = descriptor.locale;
        const messageLocale =
            sourceLocale && shouldFormatBySourceLocale(currentLocale, sourceLocale)
                ? sourceLocale
                : currentLocale;
        let targetIntl = messageIntls.get(messageLocale);
        if (!targetIntl) {
            targetIntl = createCoreIntl(messageLocale);
            messageIntls.set(messageLocale, targetIntl);
        }

        return (targetIntl.formatMessage as (...args: unknown[]) => unknown)(descriptor, ...rest);
    }) as typeof coreIntl.formatMessage;

    const resolvedIntlConfig: ResolvedIntlConfig<AvailableLocale> = {
        defaultRichTextElements: coreIntl.defaultRichTextElements,
        onError: coreIntl.onError,
        onWarn: coreIntl.onWarn,

        getLocale: () => currentLocale,

        formats: {
            number: coreIntl.formats.number,
        },
        defaultFormats: {
            number: coreIntl.defaultFormats.number,
        },

        escapeParameter: config.escapeParameter ?? false,

        allowedLocales: config.allowedLocales,
        fallbackLocales:
            config.fallbackLocales ??
            ({} as ResolvedIntlConfig<AvailableLocale>['fallbackLocales']),
        defaultFallback: config.defaultFallback ?? 'empty-string',
        disableUseLocaleLangAsFallback: config.disableUseLocaleLangAsFallback ?? false,
        getCurrentFallbackLocales: function () {
            return getFallbackLocalesList(
                currentLocale,
                withExternalLocales(this, externalMessages),
            );
        },

        textComponent: coreIntl.textComponent,
        wrapRichTextChunksInFragment: coreIntl.wrapRichTextChunksInFragment,
    };

    if (!validateLocale(currentLocale, resolvedIntlConfig)) {
        // TODO It crashes page, maybe other behavior
        // TODO Add message
        throw new Error('');
    }

    const createMessages = factoryCreateMessagesFunction(
        resolvedIntlConfig,
        {formatMessage},
        externalMessages,
    );

    const intlFormatters = getIntlFormatters<React.ReactNode>(coreIntl);
    const formatters = getFormatters(coreIntl.formatters);

    const setLocale = (locale: AvailableLocale | string) => {
        if (locale === currentLocale) {
            return;
        }

        if (!validateLocale(locale, withExternalLocales(resolvedIntlConfig, externalMessages))) {
            return;
        }

        validateExternalFallbackLocales(locale, resolvedIntlConfig, externalMessages);

        clearCacheOnPlace(cache);
        currentLocale = locale;
    };

    return {
        ...resolvedIntlConfig,
        ...intlFormatters,
        formatters,
        createMessages,
        useMessages: createMessages,
        setLocale,
        registerMessages: externalMessages.register,
    };
}
