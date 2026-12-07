import type {FallbackLocales, Messages} from '@gravity-ui/i18n-types';
import {
    type CreateMessagesOptions,
    type LocalizedMessageDescriptor,
    createExternalMessagesRegistry,
    createIntl as coreCreateIntl,
    createIntlCache,
    shouldFormatBySourceLocale,
    withExternalLocales,
    getFallbackLocalesList,
    getFormatters,
    getIntlFormatters,
    isFallbackOnEmptyString,
    memoize,
    onErrorFactory,
    validateExternalFallbackLocales,
    validateLocale,
} from '@gravity-ui/i18n-core';

import type {
    IntlConfig,
    IntlShape,
    IntlShapeWithLocale,
    ResolvedIntlConfigWithLocale,
} from '../types';

import {factoryCreateMessagesFunction} from './factoryCreateMessagesFunction';

export function createIntl<AvailableLocale extends string>(
    config: IntlConfig<AvailableLocale>,
): IntlShape<AvailableLocale> {
    const intlShapeConfig: Omit<
        IntlShape<AvailableLocale>,
        'getLocaleInstance' | 'createMessages' | 'registerMessages'
    > = {
        allowedLocales: config.allowedLocales,
        disableUseLocaleLangAsFallback: config.disableUseLocaleLangAsFallback ?? false,
        fallbackLocales: config.fallbackLocales ?? ({} as FallbackLocales<AvailableLocale>),
        defaultFallback: config.defaultFallback ?? 'empty-string',
        escapeParameter: config.escapeParameter ?? false,
    };

    const externalMessages = createExternalMessagesRegistry();

    const createMessages = <K extends string>(
        messages: Messages<AvailableLocale, K>,
        options?: CreateMessagesOptions,
    ) => ({
        messages,
        options,
    });

    const createCoreIntl = memoize((locale: string) =>
        coreCreateIntl(
            {
                fallbackOnEmptyString: isFallbackOnEmptyString(config),
                ...config,
                ...intlShapeConfig,
                locale,
                defaultLocale: locale,
                onError: onErrorFactory({onError: config.onError}),
            },
            createIntlCache(),
        ),
    );

    const getLocaleInstance = memoize(
        (locale: AvailableLocale | string): IntlShapeWithLocale<AvailableLocale> => {
            const coreIntl = createCoreIntl(locale);

            // A text taken from another language is formatted by the rules of that language
            const formatMessage = ((descriptor: LocalizedMessageDescriptor, ...rest: unknown[]) => {
                const targetIntl =
                    descriptor.locale && shouldFormatBySourceLocale(locale, descriptor.locale)
                        ? createCoreIntl(descriptor.locale)
                        : coreIntl;

                return (targetIntl.formatMessage as (...args: unknown[]) => unknown)(
                    descriptor,
                    ...rest,
                );
            }) as typeof coreIntl.formatMessage;

            const resolvedIntlConfig: ResolvedIntlConfigWithLocale<AvailableLocale> = {
                defaultRichTextElements: coreIntl.defaultRichTextElements,
                onError: coreIntl.onError,
                onWarn: coreIntl.onWarn,

                getLocale: () => locale,

                formats: {
                    number: coreIntl.formats.number,
                },
                defaultFormats: {
                    number: coreIntl.defaultFormats.number,
                },

                escapeParameter: intlShapeConfig.escapeParameter,

                allowedLocales: config.allowedLocales,
                fallbackLocales: config.fallbackLocales ?? ({} as FallbackLocales<AvailableLocale>),
                defaultFallback: config.defaultFallback ?? 'empty-string',
                disableUseLocaleLangAsFallback: config.disableUseLocaleLangAsFallback ?? false,
                getCurrentFallbackLocales: function () {
                    return getFallbackLocalesList(
                        locale,
                        withExternalLocales(this, externalMessages),
                    );
                },
            };

            if (
                !validateLocale(locale, withExternalLocales(resolvedIntlConfig, externalMessages))
            ) {
                // TODO It crashes page, maybe other behavior
                // TODO Add message
                throw new Error('');
            }

            validateExternalFallbackLocales(locale, resolvedIntlConfig, externalMessages);

            const intlFormatters = getIntlFormatters(coreIntl);
            const formatters = getFormatters(coreIntl.formatters);

            const useMessages = factoryCreateMessagesFunction(
                resolvedIntlConfig,
                {formatMessage},
                externalMessages,
            );

            return {
                ...resolvedIntlConfig,
                ...intlFormatters,
                formatters,
                useMessages,
            };
        },
    );

    return {
        ...intlShapeConfig,
        getLocaleInstance,
        createMessages,
        registerMessages: externalMessages.register,
    };
}
