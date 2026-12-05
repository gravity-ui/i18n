import type {MessageValue, PluralValue} from '@gravity-ui/i18n-types';

import type {ResolvedIntlConfig} from '../types';

import {getFallbackLocalesList} from './fallbacks';

/**
 * Translations registered from outside of the package that owns the messages.
 * Shape: `{[namespace]: {[key]: value}}`.
 */
export type ExternalMessages = Record<string, Record<string, MessageValue | undefined> | undefined>;

export interface RegisterMessagesOptions {
    /**
     * Where to look for a text when the registered locale has no translation for a key.
     * Checked in order, each locale is looked up in external messages first, then in package messages.
     */
    fallbackLocales?: string[];
}

export interface ExternalMessagesRegistry {
    register: (
        locale: string,
        messages: ExternalMessages,
        options?: RegisterMessagesOptions,
    ) => void;
    get: (locale: string, namespace: string, key: string) => MessageValue | undefined;
    getLocales: () => string[];
    getFallbackLocales: () => Record<string, string[]>;
    /** Changes on every registration, used to invalidate caches. */
    getVersion: () => number;
}

/**
 * External dictionaries are partial by design: an empty string or a plural without forms
 * means "not translated yet", not "show nothing".
 */
export const isExternalMessageDefined = (
    message: MessageValue | undefined,
): message is string | PluralValue => {
    if (message === null || typeof message === 'undefined') {
        return false;
    }

    if (typeof message === 'string') {
        return message !== '';
    }

    return Object.values(message).some((form) => typeof form === 'string' && form !== '');
};

export function createExternalMessagesRegistry(): ExternalMessagesRegistry {
    const messagesByLocale = new Map<string, Record<string, Record<string, MessageValue>>>();
    const fallbackLocalesByLocale = new Map<string, string[]>();
    let version = 0;

    return {
        register(locale, messages, options) {
            const localeMessages = messagesByLocale.get(locale) ?? {};

            for (const [namespace, keys] of Object.entries(messages)) {
                if (!keys) {
                    continue;
                }

                const namespaceMessages = localeMessages[namespace] ?? {};

                for (const [key, value] of Object.entries(keys)) {
                    if (typeof value !== 'undefined') {
                        namespaceMessages[key] = value;
                    }
                }

                localeMessages[namespace] = namespaceMessages;
            }

            messagesByLocale.set(locale, localeMessages);

            if (options?.fallbackLocales) {
                fallbackLocalesByLocale.set(locale, options.fallbackLocales);
            }

            version += 1;
        },
        get(locale, namespace, key) {
            const value = messagesByLocale.get(locale)?.[namespace]?.[key];

            return isExternalMessageDefined(value) ? value : undefined;
        },
        getLocales() {
            return Array.from(messagesByLocale.keys());
        },
        getFallbackLocales() {
            return Object.fromEntries(fallbackLocalesByLocale);
        },
        getVersion() {
            return version;
        },
    };
}

type LocalesConfig<AvailableLocale extends string> = Pick<
    ResolvedIntlConfig<never, AvailableLocale>,
    'allowedLocales' | 'fallbackLocales'
>;

/**
 * Makes locales registered from outside visible to locale validation and fallback resolution:
 * they become allowed and get their own fallback chain.
 */
export function withExternalLocales<
    AvailableLocale extends string,
    Config extends LocalesConfig<AvailableLocale>,
>(config: Config, registry?: ExternalMessagesRegistry): Config {
    if (!registry) {
        return config;
    }

    const externalLocales = registry.getLocales() as AvailableLocale[];

    if (externalLocales.length === 0) {
        return config;
    }

    return {
        ...config,
        allowedLocales: Array.from(new Set([...config.allowedLocales, ...externalLocales])),
        fallbackLocales: {
            ...config.fallbackLocales,
            ...registry.getFallbackLocales(),
        },
    };
}

/**
 * Checks the fallback chain of a locale registered from outside. A typo in `fallbackLocales`
 * is silent otherwise: unknown locales are skipped and untranslated keys go to `defaultFallback`.
 * Called when the locale is selected, not when it is registered, so the order of registrations
 * does not matter.
 */
export function validateExternalFallbackLocales<AvailableLocale extends string>(
    locale: string,
    config: Pick<
        ResolvedIntlConfig<never, AvailableLocale>,
        | 'allowedLocales'
        | 'fallbackLocales'
        | 'onWarn'
        | 'disableUseLocaleLangAsFallback'
        | 'defaultFallback'
    >,
    registry: ExternalMessagesRegistry,
) {
    const externalLocales = registry.getLocales();

    if (!externalLocales.includes(locale)) {
        return;
    }

    const knownLocales = new Set<string>([...config.allowedLocales, ...externalLocales]);
    const unknownLocales = (registry.getFallbackLocales()[locale] ?? []).filter(
        (fallbackLocale) => !knownLocales.has(fallbackLocale),
    );

    if (unknownLocales.length > 0) {
        config.onWarn?.(
            `Unknown fallback locales for registered locale "${locale}": ${unknownLocales
                .map((unknownLocale) => `"${unknownLocale}"`)
                .join(', ')}. They are neither in config.allowedLocales nor registered.`,
        );
    }

    const usableFallbackLocales = getFallbackLocalesList(
        locale,
        withExternalLocales(config, registry),
    ).filter((fallbackLocale) => knownLocales.has(fallbackLocale));

    if (usableFallbackLocales.length === 0) {
        config.onWarn?.(
            `Registered locale "${locale}" has no fallback locales. Keys without translation use config.defaultFallback.`,
        );
    }
}

const getLanguage = (locale: string) => {
    try {
        return new Intl.Locale(locale).language;
    } catch {
        return undefined;
    }
};

/**
 * A text taken from another language must be formatted by the rules of that language,
 * otherwise plural forms are picked by the wrong rules (ru text with kk rules gives "5 задачи").
 * Regional variants of the same language (ru-kz -> ru) keep formatting of the current locale.
 */
export const shouldFormatBySourceLocale = (currentLocale: string, sourceLocale?: string) => {
    if (!sourceLocale || sourceLocale === currentLocale) {
        return false;
    }

    const currentLanguage = getLanguage(currentLocale);
    const sourceLanguage = getLanguage(sourceLocale);

    return Boolean(currentLanguage && sourceLanguage && currentLanguage !== sourceLanguage);
};
