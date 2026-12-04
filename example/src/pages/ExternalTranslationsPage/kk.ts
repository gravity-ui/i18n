import type {PartialTranslations} from '../../external-library/translations';

// The service owns this dictionary. It is partial: missing keys fall back to `ru`.
export const kk: PartialTranslations = {
    InviteDialog: {
        // Empty string means "not translated yet", the fallback is used
        title: '',
        send: 'Шақыру жіберу',
    },
};
