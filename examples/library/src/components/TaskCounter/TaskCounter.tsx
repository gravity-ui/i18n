import {Flex, Text} from '@gravity-ui/uikit';

import {t} from './i18n';

export const TaskCounter = () => (
    <Flex direction={'column'} gap={1}>
        {[1, 2, 5, 21].map((count) => (
            <Text key={count}>{t('tasks', {count})}</Text>
        ))}
    </Flex>
);
