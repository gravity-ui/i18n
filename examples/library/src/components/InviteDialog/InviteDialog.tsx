import {Button, Card, Flex, Text} from '@gravity-ui/uikit';

import {t} from './i18n';

export const InviteDialog = () => (
    <Card style={{padding: 16, width: 360}}>
        <Flex direction={'column'} gap={4}>
            <Text variant={'subheader-2'}>{t('title')}</Text>
            <Flex gap={2}>
                <Button view={'action'}>{t('send')}</Button>
                <Button>{t('cancel')}</Button>
            </Flex>
        </Flex>
    </Card>
);
