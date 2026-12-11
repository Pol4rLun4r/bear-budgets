import { useEffect, useState } from "react";

import { Button, Container, Group, Paper, Stack, Text, Title } from "@mantine/core";

import MantineProvider from "@/app/MantineProvider";
import {
    AfterimageArtwork,
    STARTUP_AFTERIMAGE_DURATION_MS,
} from "@/app/StartupAfterimage";

import classes from "@/app/StartupAfterimage.module.css";

const StartupAfterimagePreview = () => {
    const [playing, setPlaying] = useState(true);

    useEffect(() => {
        if (!playing) return;

        const timer = window.setTimeout(
            () => setPlaying(false),
            STARTUP_AFTERIMAGE_DURATION_MS,
        );
        return () => window.clearTimeout(timer);
    }, [playing]);

    return (
        <MantineProvider>
            <main className={classes.previewRoot}>
                <Container size="sm">
                    <Stack gap="lg">
                        <div>
                            <Text size="xs" fw={700} tt="uppercase" c="teal">
                                Simulação visual
                            </Text>
                            <Title order={1} mt="xs">Vinheta de inicialização</Title>
                            <Text c="dimmed" mt="xs">
                                A imagem aparece sobre o conteúdo por menos de um segundo, sem
                                bloquear cliques.
                            </Text>
                        </div>

                        <Paper className={classes.previewStage} radius="lg" withBorder>
                            <AfterimageArtwork preview animate={playing} />
                            <Paper className={classes.mockWindow} radius="lg">
                                <Stack gap="md">
                                    <Group justify="space-between">
                                        <Text fw={700}>Resumo do orçamento</Text>
                                        <Text size="xs" c="teal">ABERTO</Text>
                                    </Group>
                                    <div className={classes.mockLine} />
                                    <div className={`${classes.mockLine} ${classes.mockLineShort}`} />
                                    <Text size="sm" c="dimmed">R$ 2.480,00</Text>
                                </Stack>
                            </Paper>
                        </Paper>

                        <Group justify="space-between" align="center">
                            <Text size="sm" c="dimmed">
                                {playing
                                    ? `Efeito em execução (${STARTUP_AFTERIMAGE_DURATION_MS} ms)`
                                    : "Prévia encerrada"}
                            </Text>
                            <Button
                                color="teal"
                                disabled={playing}
                                onClick={() => setPlaying(true)}
                            >
                                Reproduzir simulação
                            </Button>
                        </Group>
                    </Stack>
                </Container>
            </main>
        </MantineProvider>
    );
};

export default StartupAfterimagePreview;
