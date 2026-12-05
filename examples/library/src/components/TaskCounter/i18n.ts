import {intl} from '../../intl';

export const {t} = intl.createMessages(
    {
        tasks: {
            ru: '{count, plural, one {# задача} few {# задачи} many {# задач} other {# задачи}}',
            en: '{count, plural, one {# task} other {# tasks}}',
        },
    },
    {namespace: 'TaskCounter'},
);
