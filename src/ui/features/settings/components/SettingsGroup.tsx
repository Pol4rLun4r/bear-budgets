import type { ReactNode } from 'react';
import { Group, Paper, Stack, Text, Title } from '@mantine/core';
import classes from '../Settings.module.css';

interface SettingsGroupProps {
    title: string;
    description: string;
    icon: ReactNode;
    children: ReactNode;
}

const SettingsGroup = ({
    title,
    description,
    children,
}: SettingsGroupProps) => (
    <Stack className={classes.settingsGroup} gap="sm">
            <Group className={classes.settingsGroupHeading} align="flex-start" gap="sm" wrap="nowrap">
                <Stack gap={2}>
                    <Title order={5}>{title}</Title>
                    <Text size="sm" c="dimmed">{description}</Text>
                </Stack>
            </Group>
            <Paper withBorder radius="lg" p="lg">
                {children}
            </Paper>
    </Stack>
);

export default SettingsGroup;
