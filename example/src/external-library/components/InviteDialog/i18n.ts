import {intl} from '../../intl';

export const {t} = intl.createMessages(
    {
        title: {
            ru: 'Пригласить пользователя',
            en: 'Invite a user',
        },
        send: {
            ru: 'Отправить приглашение',
            en: 'Send invitation',
        },
        cancel: {
            ru: 'Отменить',
            en: 'Cancel',
        },
    },
    {namespace: 'InviteDialog'},
);
