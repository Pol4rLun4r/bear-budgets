import { Anchor, Badge, Group, Text, Title } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";

import { MarkdownContent } from "../components/MarkdownContent";
import type { Release } from "../types/release";

interface ReleasePageProps {
    release: Release;
    onBack: () => void;
}

export const ReleasePage = ({ release, onBack }: ReleasePageProps) => (
    <main className="release-page">
        <Group className="article-topline" justify="space-between">
            <Anchor
                component="button"
                type="button"
                className="back-link"
                onClick={onBack}
                underline="never"
            >
                <IconArrowLeft size={15} />
                Todas as novidades
            </Anchor>
            <Badge variant="light" color={release.isDraft ? "orange" : "violet"}>
                {release.isDraft ? "RASCUNHO · PRÉVIA" : `VERSÃO ${release.version}`}
            </Badge>
        </Group>

        <article>
            <Group className="article-meta" gap="xs">
                {!release.isDraft && <span className="live-dot" />}
                <Text size="sm">
                    {release.isDraft ? `Prévia da versão ${release.version}` : `Versão ${release.version}`}
                </Text>
                <span className="meta-separator">·</span>
                <Text size="sm">{release.dateLabel}</Text>
            </Group>

            <Title order={1} className="article-title">
                {release.title}
            </Title>
            <Text className="article-intro">{release.summary}</Text>
            <MarkdownContent content={release.content} />
        </article>
    </main>
);
