import { Badge, Group, Paper, Text, Title } from "@mantine/core";
import { IconArrowUpRight } from "@tabler/icons-react";

import type { Release } from "../types/release";

interface ReleaseListProps {
    releases: Release[];
    onOpenRelease: (release: Release) => void;
}

export const ReleaseList = ({ releases, onOpenRelease }: ReleaseListProps) => (
    <div className="archive-list">
        {releases.map((release) => (
            <Paper
                key={release.version}
                className="archive-release-card"
                component="button"
                type="button"
                onClick={() => onOpenRelease(release)}
                withBorder
            >
                <div className="archive-release-version" aria-hidden="true">
                    {release.version}
                </div>
                <div className="archive-release-info">
                    <Group className="archive-release-meta" gap="xs">
                        <Badge
                            variant="light"
                            color={release.isDraft ? "orange" : "violet"}
                            size="xs"
                        >
                            {release.isDraft ? "RASCUNHO" : "VERSÃO"}
                        </Badge>
                        <Text size="xs" c="dimmed">{release.dateLabel}</Text>
                    </Group>
                    <Title order={3}>{release.title}</Title>
                    <Text size="sm" c="dimmed">{release.summary}</Text>
                </div>
                <IconArrowUpRight className="card-arrow" size={19} aria-hidden />
            </Paper>
        ))}
    </div>
);
