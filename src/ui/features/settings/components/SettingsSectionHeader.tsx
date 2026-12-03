import { Group, Stack, ThemeIcon, Title, Text } from '@mantine/core';
import type { SettingsCategory } from '../settings.data';
import classes from '../Settings.module.css';

interface SettingsSectionHeaderProps {
    category: SettingsCategory;
}

const SettingsSectionHeader = ({ category }: SettingsSectionHeaderProps) => (
    <Group className={classes.sectionHeading} align="flex-start" wrap="nowrap">
        <ThemeIcon className={classes.sectionIcon} variant="light" size={42} radius="md">
            {category.icon}
        </ThemeIcon>
        <Stack gap={4}>
            <Title order={3}>{category.label}</Title>
            <Text size="sm" c="dimmed">{category.description}</Text>
        </Stack>
    </Group>
);

export default SettingsSectionHeader;
