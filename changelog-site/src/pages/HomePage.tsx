import { Anchor, Badge, Button, Group, Image, Modal, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { IconArrowUpRight, IconSparkles } from "@tabler/icons-react";
import { useState } from "react";

import { ReleaseCard } from "../components/ReleaseCard";
import { ReleaseList } from "../components/ReleaseList";
import type { Release } from "../types/release";

interface HomePageProps {
    releases: Release[];
    onOpenRelease: (release: Release) => void;
    onOpenArchive: () => void;
}

const budgetPreview = `${import.meta.env.BASE_URL}images/budget-preview-page.png`;

export const HomePage = ({ releases, onOpenRelease, onOpenArchive }: HomePageProps) => {
    const latestRelease = releases[0];
    const previousReleases = releases.slice(1, 3);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);

    return (
        <>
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
                            {latestRelease.isDraft ? "Ver prévia" : "Conheça a versão"}{" "}
                            {latestRelease.version}
                        </Button>

                        <Group className="hero-meta" gap="xs">
                            {!latestRelease.isDraft && <span className="live-dot" />}
                            <Text size="xs">
                                {latestRelease.isDraft ? "Rascunho para revisão" : "Versão mais recente"}
                            </Text>
                            <span className="meta-separator">·</span>
                            <Text size="xs">{latestRelease.dateLabel}</Text>
                        </Group>
                    </Stack>

                    <div className="hero-art-wrap">
                        <button
                            type="button"
                            className="hero-art-button"
                            aria-label="Ampliar imagem de um orçamento do Bear Budgets com desconto aplicado"
                            onClick={() => setIsPreviewOpen(true)}
                        >
                            <Image className="hero-art" src={budgetPreview} alt="" />
                        </button>
                        <span className="art-caption">ORÇAMENTOS MAIS FLEXÍVEIS</span>
                    </div>
                </section>

                <ReleaseCard
                    release={latestRelease}
                    releaseCount={releases.length}
                    onOpen={() => onOpenRelease(latestRelease)}
                />

                {previousReleases.length > 0 && (
                    <section className="archive-section" aria-labelledby="archive-title">
                        <Group className="section-heading" justify="space-between" align="end">
                            <div>
                                <Text className="section-kicker">ARQUIVO</Text>
                                <Title order={2} id="archive-title">
                                    Versões anteriores
                                </Title>
                            </div>
                            <Badge variant="default" radius="xl">
                                {Math.min(releases.length, 3)} registros recentes
                            </Badge>
                        </Group>

                        <ReleaseList
                            releases={previousReleases}
                            onOpenRelease={onOpenRelease}
                        />
                        <Anchor
                            component="button"
                            type="button"
                            className="archive-all-link"
                            onClick={onOpenArchive}
                            underline="never"
                        >
                            Ver todos os registros
                            <IconArrowUpRight size={15} />
                        </Anchor>
                    </section>
                )}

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
            <Modal
                opened={isPreviewOpen}
                onClose={() => setIsPreviewOpen(false)}
                title="Prévia do Bear Budgets"
                centered
                size="min(94vw, 1400px)"
                className="image-preview-modal"
                overlayProps={{ backgroundOpacity: 0.82, blur: 4 }}
            >
                <Image
                    src={budgetPreview}
                    alt="Prévia de um orçamento do Bear Budgets com desconto aplicado"
                    className="image-preview"
                    w="auto"
                    fit="contain"
                />
            </Modal>
        </>
    );
};
