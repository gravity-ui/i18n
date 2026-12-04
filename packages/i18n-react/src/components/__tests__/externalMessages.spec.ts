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
            {Tasks: {tasks: '{count, plural, one {# тапсырма} other {# тапсырма}}'}},
            {fallbackLocales: ['ru']},
        );
        intl.setLocale('kk');

        expect(t('tasks', {count: 5})).toBe('5 тапсырма');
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
});
