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

    it('should warn about unknown fallback locales of a registered locale', () => {
        const warnings: string[] = [];
        const intl = createIntl({
            allowedLocales: ['ru', 'en'],
            defaultFallback: 'key',
            onWarn: (warning) => warnings.push(warning),
        });

        intl.registerMessages('kk', {InviteDialog: {}}, {fallbackLocales: ['rru', 'ru']});
        intl.getLocaleInstance('kk');

        expect(warnings).toEqual([
            'Unknown fallback locales for registered locale "kk": "rru". They are neither in config.allowedLocales nor registered.',
        ]);
    });
});
