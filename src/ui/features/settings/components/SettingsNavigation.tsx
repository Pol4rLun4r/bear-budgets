import { Group, Stack, Tabs, Text, Title } from '@mantine/core';
import type { SettingsCategory } from '../settings.data';
import classes from '../Settings.module.css';

interface SettingsNavigationProps {
    categories: SettingsCategory[];
}

const SettingsNavigation = ({ categories }: SettingsNavigationProps) => (
    <Stack className={classes.navigationContainer} gap="md">
        <Stack className={classes.navigationHeader} gap={4}>
            <Title order={3}>Configurações</Title>
            <Text size="xs" c="dimmed">Personalize o Bear Budgets</Text>
        </Stack>
        <div className={classes.navigationScrollArea}>
            <Tabs.List className={classes.navigation} aria-label="Categorias de configuração">
                {[...new Set(categories.map(({ group }) => group))].map((group) => (
                    <div key={group} className={classes.navigationGroup} role="presentation">
                        <Text className={classes.navigationGroupLabel}>{group}</Text>
                        {categories
                            .filter((category) => category.group === group)
                            .map((category) => (
                                <Tabs.Tab
                                    key={category.value}
                                    value={category.value}
                                    disabled={category.disabled}
                                    className={classes.navigationTab}
                                >
                                    <Group gap="sm" wrap="nowrap">
                                        {category.icon}
                                        {category.label}
                                    </Group>
                                </Tabs.Tab>
                            ))}
                    </div>
                ))}
            </Tabs.List>
        </div>
    </Stack>
);

export default SettingsNavigation;
