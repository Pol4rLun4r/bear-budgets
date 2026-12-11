import { useEffect, useRef, useState } from 'react';

// global style
import './global.css'

// mantine
import { Button, Center, Loader, Stack, Text, useMantineColorScheme } from '@mantine/core';
import { notifications } from '@mantine/notifications';

// components
import MantineProvider from './MantineProvider'
import AppLayout from './layout/@AppLayout';
import StartupAfterimage, { STARTUP_AFTERIMAGE_DURATION_MS } from './StartupAfterimage';
import AutomaticUpdateOverlay from '@/features/update/AutomaticUpdateOverlay';
import AutomaticUpdatePreview from '@/features/update/AutomaticUpdatePreview';
import StartupAfterimagePreview from '@/features/update/StartupAfterimagePreview';
import { useAppUpdate } from '@/hooks/useAppUpdate';

// redux
import { useAppDispatch, useAppSelector } from './reduxHooks';
import { loadSettings } from '@/features/settings/store/settings.slice';
import { loadQuotationStatusAliases } from '@/features/budget/store/quotationStatusAliases.slice';

// styles
import classes from './App.module.css';

const STARTUP_AFTERIMAGE_DELAY_MS = 100;

const App = () => {
    const previewUpdate = import.meta.env.DEV &&
        new URLSearchParams(window.location.search).has('preview-update');
    const previewAfterimage = import.meta.env.DEV &&
        new URLSearchParams(window.location.search).has('preview-afterimage');

    if (previewUpdate) return <AutomaticUpdatePreview />;
    if (previewAfterimage) return <StartupAfterimagePreview />;

    return <Application />;
};

const Application = () => {
    const dispatch = useAppDispatch();
    const loadStatus = useAppSelector((state) => state.settings.loadStatus);
    const loadError = useAppSelector((state) => state.settings.loadError);
    const aliasesLoadStatus = useAppSelector(
        (state) => state.quotationStatusAliases.loadStatus,
    );
    const update = useAppUpdate();
    const [dismissedUpdateError, setDismissedUpdateError] = useState<AppUpdateState | null>(null);
    const [startupAfterimageVisible, setStartupAfterimageVisible] = useState(false);
    const startupAfterimageRequested = useRef(false);

    const blockingUpdate = update.automatic === true &&
        ['checking', 'downloading', 'downloaded', 'preparing', 'installing', 'finalizing']
            .includes(update.status);
    const showingUpdateError = update.automatic === true &&
        update.status === 'error' &&
        dismissedUpdateError !== update;

    useEffect(() => {
        if (loadStatus === 'idle') {
            void dispatch(loadSettings());
        }
    }, [dispatch, loadStatus]);

    useEffect(() => {
        if (aliasesLoadStatus === 'idle') {
            void dispatch(loadQuotationStatusAliases());
        }
    }, [aliasesLoadStatus, dispatch]);

    useEffect(() => {
        if (
            loadStatus !== 'loaded' ||
            aliasesLoadStatus !== 'loaded' ||
            startupAfterimageRequested.current
        ) return;
        startupAfterimageRequested.current = true;

        let cancelled = false;
        let delayTimer: number | undefined;
        const showAfterDelay = () => {
            delayTimer = window.setTimeout(() => {
                if (!cancelled) setStartupAfterimageVisible(true);
            }, STARTUP_AFTERIMAGE_DELAY_MS);
        };

        if (import.meta.env.DEV) {
            showAfterDelay();
            return () => {
                cancelled = true;
                if (delayTimer !== undefined) window.clearTimeout(delayTimer);
            };
        }

        window.api.settings.consumeStartupAfterimage()
            .then((result) => {
                if (!cancelled && result?.triggered) showAfterDelay();
            })
            .catch((error: unknown) => {
                if (cancelled) return;
                notifications.show({
                    title: 'Não foi possível carregar o efeito de inicialização',
                    message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                    color: 'red',
                    position: 'bottom-right',
                });
            });

        return () => {
            cancelled = true;
            if (delayTimer !== undefined) window.clearTimeout(delayTimer);
        };
    }, [aliasesLoadStatus, loadStatus]);

    useEffect(() => {
        if (!startupAfterimageVisible) return;

        const timer = window.setTimeout(
            () => setStartupAfterimageVisible(false),
            STARTUP_AFTERIMAGE_DURATION_MS,
        );
        return () => window.clearTimeout(timer);
    }, [startupAfterimageVisible]);

    return (
        <MantineProvider>
            <SettingsColorScheme />
            <div
                className={classes.applicationContent}
                inert={blockingUpdate || showingUpdateError}
                aria-hidden={blockingUpdate || showingUpdateError}
            >
                {loadStatus === 'loaded' ? (
                    <AppLayout />
                ) : loadStatus === 'error' ? (
                    <Center h="100vh">
                        <Stack align="center" gap="sm">
                            <Text c="red" role="alert">
                                Não foi possível carregar as configurações: {loadError}
                            </Text>
                            <Button onClick={() => void dispatch(loadSettings())}>
                                Tentar novamente
                            </Button>
                        </Stack>
                    </Center>
                ) : (
                    <Center h="100vh">
                        <Loader aria-label="Carregando configurações" />
                    </Center>
                )}
            </div>
            <StartupAfterimage visible={startupAfterimageVisible} />
            {(blockingUpdate || showingUpdateError) && (
                <AutomaticUpdateOverlay
                    update={update}
                    onContinue={() => setDismissedUpdateError(update)}
                />
            )}
        </MantineProvider>
    )
}

const SettingsColorScheme = () => {
    const colorScheme = useAppSelector(
        (state) => state.settings.value?.appearance.colorScheme ?? 'auto',
    );
    const { setColorScheme } = useMantineColorScheme();

    useEffect(() => {
        setColorScheme(colorScheme);
    }, [colorScheme, setColorScheme]);

    return null;
};

export default App;