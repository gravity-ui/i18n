/// <reference types="intl-messageformat" />
import type {IntlFormattersFull} from '@gravity-ui/i18n-core';
import type {Messages} from '@gravity-ui/i18n-types';
import {
    type CreateMessagesOptions,
    type ExternalMessagesRegistry,
    factoryCreateMessagesFunction as coreFactoryCreateMessagesFunction,
    factoryCreateMessageFunctions,
} from '@gravity-ui/i18n-core';

import type {ResolvedIntlConfigWithLocale} from '../types';

export function factoryCreateMessagesFunction<AvailableLocale extends string>(
    config: ResolvedIntlConfigWithLocale<AvailableLocale>,
    intlFormatters: Pick<IntlFormattersFull<string>, 'formatMessage'>,
    externalMessages?: ExternalMessagesRegistry,
) {
    return function createMessages<K extends string>(
        msgs: Messages<AvailableLocale, K>,
        options?: CreateMessagesOptions,
    ) {
        const coreCreateMessages = coreFactoryCreateMessagesFunction(config, externalMessages);
        const messages = coreCreateMessages(msgs, options);
        const createMessageFunctions = factoryCreateMessageFunctions(intlFormatters, {
            escapeParameter: config.escapeParameter,
        });

        return createMessageFunctions(messages);
    };
}
