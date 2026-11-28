import { Center, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconNews, IconSparkles } from "@tabler/icons-react";

interface UnavailableReleasePageProps {
    version: string;
}

export const UnavailableReleasePage = ({ version }: UnavailableReleasePageProps) => (
    <main className="unavailable-release">
        <Center>
            <Paper className="unavailable-card" withBorder>
                <div className="unavailable-illustration" aria-hidden="true">
                    <span className="unavailable-orbit unavailable-orbit-outer" />
                    <span className="unavailable-orbit unavailable-orbit-inner" />
                    <ThemeIcon className="unavailable-icon" variant="light" color="violet" radius="xl" size={76}>
                        <IconNews size={36} stroke={1.5} />
                    </ThemeIcon>
                    <ThemeIcon className="unavailable-sparkle" variant="filled" color="dark" radius="xl" size={30}>
                        <IconSparkles size={16} />
                    </ThemeIcon>
                </div>
                <Stack align="center" gap="sm">
                    <Text className="unavailable-version" size="sm">VERSÃO {version}</Text>
                    <Title order={2} ta="center">Essa novidade está sendo preparada</Title>
                    <Text c="dimmed" ta="center">
                        A página desta atualização ainda não foi publicada. Tente novamente em alguns instantes.
                    </Text>
                </Stack>
            </Paper>
        </Center>
    </main>
);
