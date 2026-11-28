import { Anchor, Loader, Stack, Text } from "@mantine/core";
import { useEffect, useState } from "react";

import classes from "../ChangeLog.module.css";

const CHANGELOG_SITE_URL = "https://pol4rlun4r.github.io/bear-budgets/";

interface ChangeLogModalContentProps {
    version?: string;
    loadError: boolean;
}

const getReleaseUrl = (version: string) => {
    const url = new URL(`changelogs/${encodeURIComponent(version)}/`, CHANGELOG_SITE_URL);
    url.searchParams.set("embed", "1");

    return url.toString();
};

export const ChangeLogModalContent = ({ version, loadError }: ChangeLogModalContentProps) => {
    const releaseUrl = version ? getReleaseUrl(version) : undefined;
    const [loadedUrl, setLoadedUrl] = useState<string>();
    const [timedOutUrl, setTimedOutUrl] = useState<string>();

    useEffect(() => {
        if (!releaseUrl || loadedUrl === releaseUrl) return;

        const timeout = window.setTimeout(() => setTimedOutUrl(releaseUrl), 15_000);
        return () => window.clearTimeout(timeout);
    }, [loadedUrl, releaseUrl]);

    return (
        <div className={classes.remoteContent}>
            {releaseUrl ? (
                <iframe
                    key={releaseUrl}
                    className={classes.remoteFrame}
                    src={releaseUrl}
                    title={`Novidades da versão ${version}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                    onLoad={() => setLoadedUrl(releaseUrl)}
                />
            ) : (
                <Stack className={classes.remoteMessage} align="center" justify="center" gap="sm">
                    {loadError ? (
                        <>
                            <Text ta="center">Não foi possível identificar a versão atual das novidades.</Text>
                            <Anchor href={CHANGELOG_SITE_URL} target="_blank" rel="noreferrer">
                                Abrir novidades no navegador
                            </Anchor>
                        </>
                    ) : (
                        <>
                            <Loader color="violet" size="sm" />
                            <Text c="dimmed">Carregando novidades…</Text>
                        </>
                    )}
                </Stack>
            )}
            {releaseUrl && loadedUrl !== releaseUrl && (
                <Stack className={classes.remoteOverlay} align="center" justify="center" gap="sm" role="status">
                    {timedOutUrl === releaseUrl ? (
                        <>
                            <Text ta="center">As novidades ainda não carregaram. Verifique sua conexão.</Text>
                            <Anchor href={releaseUrl} target="_blank" rel="noreferrer">
                                Abrir novidades no navegador
                            </Anchor>
                        </>
                    ) : (
                        <>
                            <Loader color="violet" size="sm" />
                            <Text c="dimmed">Carregando novidades…</Text>
                        </>
                    )}
                </Stack>
            )}
        </div>
    );
};
