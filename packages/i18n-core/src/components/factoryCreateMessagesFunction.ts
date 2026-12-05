import {memoize} from '@formatjs/fast-memoize';
import {type MessageDescriptor, MissingTranslationError} from '@formatjs/intl';

import type {MessageValue, Messages, MultiLocaleMessage} from '@gravity-ui/i18n-types';
import {ResolvedIntlConfigWithLocale} from '../types';
import {getFallbackLocalesList} from '../utils/fallbacks';
import type {ExternalMessagesRegistry} from '../utils/externalMessages';
import {withExternalLocales} from '../utils/externalMessages';
import {isLegacyPlural, convertLegacyPluralToICU} from '@gravity-ui/i18n-types';

/**
 * Descriptor that remembers which locale the text was taken from.
 * `locale` is set only when the text exists (not for 'key' / 'empty-string' fallbacks).
 */
export type LocalizedMessageDescriptor = MessageDescriptor & {
    locale?: string;
};

export interface CreateMessagesOptions {
    /**
     * Public name of the message set. Translations registered from outside are matched
     * by `namespace` + key, so it must be unique within the intl instance.
     */
    namespace?: string;
}

const isMessageDefined = (message: MessageValue | undefined): message is MessageValue => {
    return message !== null && typeof message !== 'undefined';
};

export function factoryCreateMessagesFunction<TBase, AvailableLocale extends string>(
    config: Pick<
        ResolvedIntlConfigWithLocale<TBase, AvailableLocale>,
        | 'getLocale'
        | 'fallbackLocales'
        | 'disableUseLocaleLangAsFallback'
        | 'allowedLocales'
        | 'defaultFallback'
    >,
    externalMessages?: ExternalMessagesRegistry,
) {
    return function createMessages<K extends string>(
        msgs: Messages<AvailableLocale, K>,
        options?: CreateMessagesOptions,
    ): Record<K, LocalizedMessageDescriptor> {
        const namespace = options?.namespace;

        // TODO Optimize?
        const getMessageDescriptor = memoize(
            ({
                key,
                message,
                currentLocale,
            }: {
                key: string | symbol;
                message: Messages<AvailableLocale, K>[K];
                currentLocale: string;
                // Not used in the body: makes the cache key depend on registered external messages
                externalMessagesVersion: number;
            }) => {
                const messages = message as MultiLocaleMessage<AvailableLocale>;

                // External translation wins over the package one, then the package text
                const getMessage = (locale: string): MessageValue | undefined => {
                    const externalMessage =
                        namespace && externalMessages
                            ? externalMessages.get(locale, namespace, String(key))
                            : undefined;

                    return externalMessage ?? messages?.[locale as AvailableLocale];
                };

                let sourceLocale: string | undefined = currentLocale;
                let defaultMessage: MessageValue | undefined = getMessage(currentLocale);

                if (!isMessageDefined(defaultMessage)) {
                    // TODO make cache
                    const fallbackLocales = getFallbackLocalesList(
                        currentLocale,
                        withExternalLocales(config, externalMessages),
                    );
                    sourceLocale = fallbackLocales.find((locale) =>
                        isMessageDefined(getMessage(locale)),
                    );
                    if (sourceLocale) {
                        defaultMessage = getMessage(sourceLocale);
                    }
                }

                if (!isMessageDefined(defaultMessage)) {
                    if (config.defaultFallback === 'key') {
                        defaultMessage = String(key);
                    } else if (config.defaultFallback === 'empty-string') {
                        defaultMessage = '';
                    } else {
                        throw new MissingTranslationError(
                            {
                                id: String(key),
                            },
                            config.getLocale(),
                        );
                    }
                }

                if (!defaultMessage) {
                    defaultMessage = '';
                }

                if (isLegacyPlural(defaultMessage)) {
                    defaultMessage = convertLegacyPluralToICU(defaultMessage);
                }

                const id = message?.meta?.id || defaultMessage || String(key);

                const descriptor: LocalizedMessageDescriptor = {
                    // TODO Think about what to put to error. Use defaultMessage as ID?
                    id,
                    defaultMessage,
                } as MessageDescriptor;

                // Without external messages the descriptor keeps its previous shape
                if (sourceLocale && sourceLocale !== currentLocale) {
                    descriptor.locale = sourceLocale;
                }

                return descriptor;
            },
        );

        return new Proxy({} as Record<K, LocalizedMessageDescriptor>, {
            get(_target, key) {
                const baseMsg = msgs[key as K];

                if (typeof baseMsg === 'undefined') {
                    const id = String(key);

                    if (config.defaultFallback === 'key') {
                        return {
                            id,
                            defaultMessage: id,
                        };
                    }

                    if (config.defaultFallback === 'empty-string') {
                        return {
                            id,
                            defaultMessage: '',
                        };
                    }

                    throw new MissingTranslationError({id}, config.getLocale());
                }

                return getMessageDescriptor({
                    key,
                    message: baseMsg,
                    currentLocale: config.getLocale(),
                    externalMessagesVersion: externalMessages?.getVersion() ?? 0,
                });
            },
        });
    };
}
