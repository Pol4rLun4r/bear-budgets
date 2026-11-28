import { Anchor, Badge, Group, Text, Title } from "@mantine/core";
import { IconArrowLeft } from "@tabler/icons-react";

import { ReleaseList } from "../components/ReleaseList";
import type { Release } from "../types/release";

interface AllReleasesPageProps {
    releases: Release[];
    onOpenRelease: (release: Release) => void;
    onBack: () => void;
}

export const AllReleasesPage = ({
    releases,
    onOpenRelease,
    onBack,
}: AllReleasesPageProps) => (
    <main className="all-releases-page">
        <Group className="article-topline" justify="space-between">
            <Anchor
                component="button"
                type="button"
                className="back-link"
                onClick={onBack}
                underline="never"
            >
                <IconArrowLeft size={15} />
                Início
            </Anchor>
            <Badge variant="light" color="violet">
                {releases.length} {releases.length === 1 ? "REGISTRO" : "REGISTROS"}
            </Badge>
        </Group>

        <section aria-labelledby="all-releases-title">
            <Text className="section-kicker">ARQUIVO COMPLETO</Text>
            <Title order={1} id="all-releases-title" className="article-title">
                Todas as versões
            </Title>
            <Text className="article-intro">
                Consulte as novidades e melhorias de cada versão do Bear Budgets.
            </Text>
            <ReleaseList releases={releases} onOpenRelease={onOpenRelease} />
        </section>
    </main>
);
