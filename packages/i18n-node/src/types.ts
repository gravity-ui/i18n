import type {
    CreateMessagesOptions,
    ExternalMessagesRegistry,
    IntlFormatters as CoreIntlFormatters,
    ResolvedIntlConfig as CoreResolvedIntlConfig,
    ResolvedIntlConfigWithLocale as CoreResolvedIntlConfigWithLocale,
    Formatters,
} from '@gravity-ui/i18n-core';
import type {Messages} from '@gravity-ui/i18n-types';

import type {factoryCreateMessagesFunction} from './components/factoryCreateMessagesFunction';

export type ResolvedIntlConfig<AvailableLocale extends string> = CoreResolvedIntlConfig<
    string,
    AvailableLocale
>;

export type ResolvedIntlConfigWithLocale<AvailableLocale extends string> =
    CoreResolvedIntlConfigWithLocale<string, AvailableLocale>;

export type DefaultIntlConfig<AvailableLocale extends string> = Pick<
    ResolvedIntlConfig<AvailableLocale>,
    | 'formats'
    | 'defaultFormats'
    | 'onError'
    | 'fallbackLocales'
    | 'defaultFallback'
    | 'disableUseLocaleLangAsFallback'
    | 'escapeParameter'
>;

export type IntlConfig<AvailableLocale extends string> = Omit<
    ResolvedIntlConfig<AvailableLocale>,
    keyof DefaultIntlConfig<AvailableLocale>
> &
    Partial<DefaultIntlConfig<AvailableLocale>>;

export type IntlFormatters = CoreIntlFormatters<string>;

export interface IntlShapeWithLocale<AvailableLocale extends string>
    extends Readonly<ResolvedIntlConfigWithLocale<AvailableLocale>>,
        IntlFormatters {
    formatters: Formatters;
    useMessages: ReturnType<typeof factoryCreateMessagesFunction<AvailableLocale>>;
}

export interface IntlShape<AvailableLocale extends string>
    extends Readonly<
        Pick<
            ResolvedIntlConfig<AvailableLocale>,
            | 'allowedLocales'
            | 'disableUseLocaleLangAsFallback'
            | 'fallbackLocales'
            | 'defaultFallback'
            | 'escapeParameter'
        >
    > {
    createMessages: <K extends string>(
        messages: Messages<AvailableLocale, K>,
        options?: CreateMessagesOptions,
    ) => {
        messages: Messages<AvailableLocale, K>;
        /** Pass it to `useMessages` as the second argument */
        options?: CreateMessagesOptions;
    };
    /**
     * Registers translations for messages used with `namespace`.
     * Call it before the first `getLocaleInstance` for this locale.
     */
    registerMessages: ExternalMessagesRegistry['register'];
    getLocaleInstance: (locale: AvailableLocale | string) => IntlShapeWithLocale<AvailableLocale>;
}
