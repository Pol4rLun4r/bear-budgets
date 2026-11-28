import { Badge, Group, Paper, Text, Title } from "@mantine/core";
import { IconArrowUpRight } from "@tabler/icons-react";

import type { Release } from "../types/release";
import { formatReleaseMonth } from "../utils/date";

interface ReleaseCardProps {
    release: Release;
    releaseCount: number;
    onOpen: () => void;
}

export const ReleaseCard = ({ release, releaseCount, onOpen }: ReleaseCardProps) => (
    <section className="release-section" aria-labelledby="latest-title">
        <Group className="section-heading" justify="space-between" align="end">
            <div>
                <Text className="section-kicker">REGISTRO DE VERSÕES</Text>
                <Title order={2} id="latest-title">
                    O que há de novo
                </Title>
            </div>
            <Badge variant="default" radius="xl">
                {releaseCount} {releaseCount === 1 ? "atualização" : "atualizações"}
            </Badge>
        </Group>

        <Paper
            className="release-card"
            component="button"
            type="button"
            onClick={onOpen}
            withBorder
        >
            <div className="release-date" aria-hidden="true">
                <span className="date-day">{release.date.slice(-2)}</span>
                <span className="date-month">{formatReleaseMonth(release.date)}</span>
            </div>
            <div className="release-info">
                <Group className="release-labels" gap="xs">
                    <Badge variant="light" color="violet" size="xs">
                        VERSÃO {release.version}
                    </Badge>
                    <Badge
                        variant="light"
                        color={release.isDraft ? "orange" : "gray"}
                        size="xs"
                    >
                        {release.isDraft ? "RASCUNHO" : "Novidades e melhorias"}
                    </Badge>
                </Group>
                <Title order={3}>{release.title}</Title>
                <Text c="dimmed" size="sm">
                    {release.summary}
                </Text>
                <span className="read-link">Ler as novidades <IconArrowUpRight size={14} /></span>
            </div>
            <IconArrowUpRight className="card-arrow" size={19} aria-hidden />
        </Paper>
    </section>
);
