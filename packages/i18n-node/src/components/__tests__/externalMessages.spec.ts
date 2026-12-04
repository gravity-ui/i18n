import {createIntl} from '../createIntl';

describe('external messages', () => {
    it('should use registered translations and format fallback by its own language', () => {
        const intl = createIntl({
            allowedLocales: ['ru', 'en'],
            defaultFallback: 'key',
        });

        const {messages, options} = intl.createMessages(
            {
                send: {ru: 'Отправить', en: 'Send'},
                tasks: {
                    ru: '{count, plural, one {# задача} few {# задачи} many {# задач} other {# задачи}}',
                    en: '{count, plural, one {# task} other {# tasks}}',
                },
            },
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages('kk', {InviteDialog: {send: 'Жіберу'}}, {fallbackLocales: ['ru']});

        const {t} = intl.getLocaleInstance('kk').useMessages(messages, options);

        expect(t('send')).toBe('Жіберу');
        expect(t('tasks', {count: 5})).toBe('5 задач');

        const {t: tRu} = intl.getLocaleInstance('ru').useMessages(messages, options);

        expect(tRu('send')).toBe('Отправить');
    });
});
