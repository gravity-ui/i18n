import {createIntl} from '../createIntl';

const createLibraryIntl = () =>
    createIntl({
        allowedLocales: ['ru', 'en', 'ru-kz'],
        fallbackLocales: {'ru-kz': 'ru'},
        defaultFallback: 'key',
        locale: 'ru',
    });

const tasksCount = {
    ru: '{count, plural, one {# задача} few {# задачи} many {# задач} other {# задачи}}',
    en: '{count, plural, one {# task} other {# tasks}}',
    'ru-kz': null,
};

describe('external messages', () => {
    it('should reject a locale that is neither allowed nor registered', () => {
        const intl = createIntl({
            allowedLocales: ['ru', 'en'],
            defaultFallback: 'key',
            locale: 'ru',
            onError: () => {},
        });

        intl.setLocale('kk');

        expect(intl.getLocale()).toBe('ru');
    });

    it('should use a registered translation for a locale outside of allowedLocales', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages(
            {
                send: {ru: 'Отправить', en: 'Send', 'ru-kz': null},
            },
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages(
            'kk',
            {InviteDialog: {send: 'Жіберу'}},
            {fallbackLocales: ['ru-kz', 'ru']},
        );
        intl.setLocale('kk');

        expect(intl.getLocale()).toBe('kk');
        expect(intl.getCurrentFallbackLocales()).toEqual(['ru-kz', 'ru']);
        expect(t('send')).toBe('Жіберу');
    });

    it('should fall back through the registered chain for a missing key', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages(
            {
                send: {ru: 'Отправить', en: 'Send', 'ru-kz': null},
                cancel: {ru: 'Отменить', en: 'Cancel', 'ru-kz': 'Болдырмау (ru-kz)'},
            },
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages('kk', {InviteDialog: {}}, {fallbackLocales: ['ru-kz', 'ru']});
        intl.setLocale('kk');

        expect(t('send')).toBe('Отправить');
        expect(t('cancel')).toBe('Болдырмау (ru-kz)');
    });

    it('should treat an empty external value as a missing translation', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages(
            {
                send: {ru: 'Отправить', en: 'Send', 'ru-kz': null},
                tasks: tasksCount,
            },
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages(
            'kk',
            {InviteDialog: {send: '', tasks: {}}},
            {fallbackLocales: ['ru']},
        );
        intl.setLocale('kk');

        expect(t('send')).toBe('Отправить');
        expect(t('tasks', {count: 5})).toBe('5 задач');
    });

    it('should format a fallback text by plural rules of its own language', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages({tasks: tasksCount}, {namespace: 'Tasks'});

        intl.registerMessages('kk', {}, {fallbackLocales: ['ru']});
        intl.setLocale('kk');

        expect(t('tasks', {count: 1})).toBe('1 задача');
        expect(t('tasks', {count: 5})).toBe('5 задач');
        expect(t('tasks', {count: 21})).toBe('21 задача');
    });

    it('should format a registered text by rules of the registered locale', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages({tasks: tasksCount}, {namespace: 'Tasks'});

        intl.registerMessages(
            'kk',
            {Tasks: {tasks: '{count, plural, one {one} other {other}}'}},
            {fallbackLocales: ['ru']},
        );
        intl.setLocale('kk');

        expect(t('tasks', {count: 1})).toBe('one');
        expect(t('tasks', {count: 21})).toBe('other');

        intl.setLocale('ru');
        expect(t('tasks', {count: 21})).toBe('21 задача');

        intl.setLocale('kk');
        expect(t('tasks', {count: 21})).toBe('other');
    });

    it('should merge repeated registrations', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages(
            {
                send: {ru: 'Отправить', en: 'Send', 'ru-kz': null},
                cancel: {ru: 'Отменить', en: 'Cancel', 'ru-kz': null},
            },
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages('kk', {InviteDialog: {send: 'Жіберу'}}, {fallbackLocales: ['ru']});
        intl.registerMessages('kk', {InviteDialog: {cancel: 'Болдырмау'}});
        intl.setLocale('kk');

        expect(t('send')).toBe('Жіберу');
        expect(t('cancel')).toBe('Болдырмау');
    });

    it('should pick up translations registered after the first read', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages(
            {send: {ru: 'Отправить', en: 'Send', 'ru-kz': null}},
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages('kk', {}, {fallbackLocales: ['ru']});
        intl.setLocale('kk');
        expect(t('send')).toBe('Отправить');

        intl.registerMessages('kk', {InviteDialog: {send: 'Жіберу'}});
        expect(t('send')).toBe('Жіберу');
    });

    it('should not match messages without namespace or with another namespace', () => {
        const intl = createLibraryIntl();
        const message = {send: {ru: 'Отправить', en: 'Send', 'ru-kz': null}};
        const {t: tWithoutNamespace} = intl.createMessages(message);
        const {t: tOther} = intl.createMessages(message, {namespace: 'Other'});

        intl.registerMessages('kk', {InviteDialog: {send: 'Жіберу'}}, {fallbackLocales: ['ru']});
        intl.setLocale('kk');

        expect(tWithoutNamespace('send')).toBe('Отправить');
        expect(tOther('send')).toBe('Отправить');
    });

    it('should let a service override a text of an official locale', () => {
        const intl = createLibraryIntl();
        const {t} = intl.createMessages(
            {send: {ru: 'Отправить', en: 'Send', 'ru-kz': null}},
            {namespace: 'InviteDialog'},
        );

        intl.registerMessages('ru', {InviteDialog: {send: 'Пригласить'}});

        expect(t('send')).toBe('Пригласить');
    });

    describe('fallbackLocales of a registered locale', () => {
        const createIntlWithWarnings = (
            defaultFallback: 'key' | 'en' = 'key',
        ): {intl: ReturnType<typeof createIntl<'ru' | 'en'>>; warnings: string[]} => {
            const warnings: string[] = [];
            const intl = createIntl<'ru' | 'en'>({
                allowedLocales: ['ru', 'en'],
                defaultFallback,
                locale: 'ru',
                onWarn: (warning) => warnings.push(warning),
            });

            return {intl, warnings};
        };

        it('should warn about locales that are neither allowed nor registered', () => {
            const {intl, warnings} = createIntlWithWarnings();
            const {t} = intl.createMessages(
                {send: {ru: 'Отправить', en: 'Send'}},
                {namespace: 'InviteDialog'},
            );

            intl.registerMessages('kk', {InviteDialog: {}}, {fallbackLocales: ['rru', 'en']});
            intl.setLocale('kk');

            expect(t('send')).toBe('Send');
            expect(warnings).toEqual([
                'Unknown fallback locales for registered locale "kk": "rru". They are neither in config.allowedLocales nor registered.',
            ]);
        });

        it('should warn when no usable fallback locale is left', () => {
            const {intl, warnings} = createIntlWithWarnings();

            intl.registerMessages('kk', {InviteDialog: {}}, {fallbackLocales: ['rru']});
            intl.setLocale('kk');

            expect(warnings).toHaveLength(2);
            expect(warnings[1]).toBe(
                'Registered locale "kk" has no fallback locales. Keys without translation use config.defaultFallback.',
            );
        });

        it('should warn when fallbackLocales are not passed and config has no fallback locale', () => {
            const {intl, warnings} = createIntlWithWarnings();

            intl.registerMessages('kk', {InviteDialog: {}});
            intl.setLocale('kk');

            expect(warnings).toEqual([
                'Registered locale "kk" has no fallback locales. Keys without translation use config.defaultFallback.',
            ]);
        });

        it('should use defaultFallback locale of the config when fallbackLocales are not passed', () => {
            const {intl, warnings} = createIntlWithWarnings('en');
            const {t} = intl.createMessages(
                {send: {ru: 'Отправить', en: 'Send'}},
                {namespace: 'InviteDialog'},
            );

            intl.registerMessages('kk', {InviteDialog: {}});
            intl.setLocale('kk');

            expect(t('send')).toBe('Send');
            expect(warnings).toEqual([]);
        });

        it('should accept another registered locale regardless of registration order', () => {
            const {intl, warnings} = createIntlWithWarnings();
            const {t} = intl.createMessages(
                {send: {ru: 'Отправить', en: 'Send'}, cancel: {ru: 'Отменить', en: 'Cancel'}},
                {namespace: 'InviteDialog'},
            );

            intl.registerMessages('uz', {InviteDialog: {}}, {fallbackLocales: ['kk', 'ru']});
            intl.registerMessages('kk', {InviteDialog: {send: 'Жіберу'}});
            intl.setLocale('uz');

            expect(t('send')).toBe('Жіберу');
            expect(t('cancel')).toBe('Отменить');
            expect(warnings).toEqual([]);
        });
    });
});
