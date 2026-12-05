import type {Messages} from '@gravity-ui/i18n-types';
import {
    type CreateMessagesOptions,
    type ExternalMessagesRegistry,
    factoryCreateMessagesFunction as coreFactoryCreateMessagesFunction,
} from '@gravity-ui/i18n-core';
import type {IntlFormatters} from 'react-intl';

import type {ResolvedIntlConfig} from '../types';

import {factoryCreateMessageFunctions} from './factoryCreateMessageFunctions';

export function factoryCreateMessagesFunction<AvailableLocale extends string>(
    config: ResolvedIntlConfig<AvailableLocale>,
    intlFormatters: Pick<IntlFormatters<React.ReactNode>, 'formatMessage'>,
    externalMessages?: ExternalMessagesRegistry,
) {
    return function createMessages<K extends string>(
        msgs: Messages<AvailableLocale, K>,
        options?: CreateMessagesOptions,
    ) {
        const coreCreateMessages = coreFactoryCreateMessagesFunction(config, externalMessages);
        const messages = coreCreateMessages(msgs, options);
        const createMessageFunctions = factoryCreateMessageFunctions(config, intlFormatters);

        return {
            messages,
            ...createMessageFunctions(messages),
        };
    };
}
