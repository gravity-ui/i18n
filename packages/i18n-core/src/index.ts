export {createIntl, createIntlCache} from '@formatjs/intl';

export {memoize} from '@formatjs/fast-memoize';

export type {
    ResolvedIntlConfig,
    ResolvedIntlConfigWithLocale,
    IntlFormattersFull,
    IntlFormatters,
    CustomFormats,
    Formatters,
} from './types';

export {onErrorFactory} from './utils/onErrorFactory';
export {clearCacheOnPlace} from './utils/cache';
export {validateLocale} from './utils/locale';
export {getFallbackLocalesList, isFallbackOnEmptyString} from './utils/fallbacks';
export {getIntlFormatters, getFormatters} from './utils/baseTypes';

export {factoryCreateMessageFunctions} from './components/factoryCreateMessageFunctions';
export {factoryCreateMessagesFunction} from './components/factoryCreateMessagesFunction';
export type {
    CreateMessagesOptions,
    LocalizedMessageDescriptor,
} from './components/factoryCreateMessagesFunction';

export {
    createExternalMessagesRegistry,
    isExternalMessageDefined,
    shouldFormatBySourceLocale,
    validateExternalFallbackLocales,
    withExternalLocales,
} from './utils/externalMessages';
export type {
    ExternalMessages,
    ExternalMessagesRegistry,
    RegisterMessagesOptions,
} from './utils/externalMessages';

export {TECH_LOCALE} from '@gravity-ui/i18n-types';
