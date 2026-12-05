import React from 'react';

import {Flex, Text} from '@gravity-ui/uikit';
import {ExampleSection} from 'components/ExampleSection';

import {InviteDialog, TaskCounter} from 'example-library';
import {getLang, locales, registerTranslations, setLang} from 'example-library/i18n';

import {kk} from './kk';

// The service registers its language once, before render
registerTranslations('kk', kk, {fallbackLocales: ['ru']});

// Locales of the library plus the one brought by the service
const langs = [...locales, 'kk'];

export const ExternalTranslationsPage = () => {
    const [lang, setLangState] = React.useState(getLang());

    return (
        <Flex direction={'column'} gap={10}>
            <Flex gap={4} justifyContent={'center'} alignItems={'center'}>
                <Text>Library lang:</Text>
                {langs.map((item) => (
                    <button
                        key={item}
                        style={{border: lang === item ? '1px solid white' : undefined}}
                        onClick={() => {
                            setLang(item);
                            setLangState(getLang());
                        }}
                    >
                        {item}
                    </button>
                ))}
            </Flex>
            {/* Library texts are read on render, so remount the library components on lang change */}
            <React.Fragment key={lang}>
                <ExampleSection label={'Partial dictionary, fallback to ru'}>
                    <InviteDialog />
                </ExampleSection>
                <ExampleSection label={'Fallback plural by rules of ru'}>
                    <TaskCounter />
                </ExampleSection>
            </React.Fragment>
        </Flex>
    );
};
