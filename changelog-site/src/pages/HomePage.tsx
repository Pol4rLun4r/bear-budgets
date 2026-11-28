import { Badge, Button, Group, Image, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconArrowUpRight, IconSparkles } from "@tabler/icons-react";

import { ReleaseCard } from "../components/ReleaseCard";
import type { Release } from "../types/release";

interface HomePageProps {
    releases: Release[];
    onOpenRelease: (release: Release) => void;
}

const budgetPreview = `${import.meta.env.BASE_URL}images/budget-preview.svg`;

export const HomePage = ({ releases, onOpenRelease }: HomePageProps) => {
    const latestRelease = releases[0];

    return (
        <main>
            <section className="hero">
                <Stack className="hero-copy" gap="lg">
                    <Badge
                        className="eyebrow"
                        variant="light"
                        color="violet"
                        leftSection={<IconSparkles size={13} />}
                        radius="sm"
                    >
                        DIÁRIO DE ATUALIZAÇÕES
                    </Badge>

                    <Title order={1} className="hero-title">
                        Seu trabalho.
                        <br />
                        <span>Novidades em dia.</span>
                    </Title>

                    <Text className="hero-description">
                        Veja o que mudou no Bear Budgets e descubra como cada atualização pode ajudar
                        no seu dia a dia.
                    </Text>

                    <Button
                        className="hero-button"
                        color="violet"
                        rightSection={<IconArrowUpRight size={17} />}
                        onClick={() => onOpenRelease(latestRelease)}
                    >
                        Conheça a versão {latestRelease.version}
                    </Button>

                    <Group className="hero-meta" gap="xs">
                        <span className="live-dot" />
                        <Text size="xs">Versão mais recente</Text>
                        <span className="meta-separator">·</span>
                        <Text size="xs">{latestRelease.dateLabel}</Text>
                    </Group>
                </Stack>

                <div className="hero-art-wrap">
                    <Image
                        className="hero-art"
                        src={budgetPreview}
                        alt="Ilustração de um orçamento do Bear Budgets com desconto aplicado"
                    />
                    <span className="art-caption">ORÇAMENTOS MAIS FLEXÍVEIS</span>
                </div>
            </section>

            <ReleaseCard
                release={latestRelease}
                releaseCount={releases.length}
                onOpen={() => onOpenRelease(latestRelease)}
            />

            <Paper className="note-banner" withBorder>
                <ThemeIcon variant="light" color="violet" radius="xl" size="md">
                    <IconSparkles size={16} />
                </ThemeIcon>
                <Text size="sm">
                    <strong>Conteúdo fora do aplicativo.</strong> Textos e imagens ficam hospedados
                    neste site e podem ser atualizados sem aumentar o instalador.
                </Text>
            </Paper>
        </main>
    );
};
