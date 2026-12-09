import { useState } from 'react';
import { Button, Group, Modal } from '@mantine/core';
import { useAppSelector } from '@/app/reduxHooks';
import SettingsTabs from './components/SettingsTabs';
import type { SettingsCategory } from './settings.data';

interface SettingsModalProps {
    opened: boolean;
    onClose: () => void;
    title?: string;
    categories?: SettingsCategory[];
    initialCategory?: string;
    focused?: boolean;
    growToContent?: boolean;
}

const SettingsModal = ({
    opened,
    onClose,
    title = 'Configurações',
    categories,
    initialCategory,
    focused = false,
    growToContent = false,
}: SettingsModalProps) => {
    const [hasChanges, setHasChanges] = useState(false);
    const [discardConfirmationOpened, setDiscardConfirmationOpened] = useState(false);
    const saving = useAppSelector((state) => state.settings.pendingWrites > 0);

    const requestClose = () => {
        if (saving) return;
        if (hasChanges) {
            setDiscardConfirmationOpened(true);
            return;
        }
        onClose();
    };

    const discardChangesAndClose = () => {
        setDiscardConfirmationOpened(false);
        setHasChanges(false);
        onClose();
    };

    return (
        <>
            <Modal
                opened={opened}
                onClose={requestClose}
                closeOnEscape={!saving}
                closeOnClickOutside={!saving}
                title={title}
                closeButtonProps={{
                    "aria-label": "Fechar configurações",
                    disabled: saving,
                }}
                centered={focused}
                size={focused ? 'min(94vw, 760px)' : '90vw'}
                styles={{
                    content: {
                        height: growToContent
                            ? 'auto'
                            : focused ? 'min(74vh, 680px)' : '90vh',
                        maxHeight: growToContent
                            ? 'var(--modal-content-max-height)'
                            : focused ? '84vh' : '90vh',
                        display: 'flex',
                        flexDirection: 'column',
                    },
                    body: {
                        flex: growToContent ? '0 1 auto' : '1 1 auto',
                        minHeight: 0,
                        overflow: 'hidden',
                    },
                }}
            >
                {opened && (
                    <SettingsTabs
                        onDirtyChange={setHasChanges}
                        categories={categories}
                        initialCategory={initialCategory}
                        focused={focused}
                        growToContent={growToContent}
                    />
                )}
            </Modal>
            <Modal
                opened={discardConfirmationOpened}
                onClose={() => setDiscardConfirmationOpened(false)}
                title="Descartar alterações?"
                centered
                size="md"
            >
                <Group justify="center" wrap="nowrap">
                    <Button
                        variant="default"
                        onClick={() => setDiscardConfirmationOpened(false)}
                    >
                        Não, continuar editando
                    </Button>
                    <Button color="red" onClick={discardChangesAndClose}>
                        Sim, sair sem salvar
                    </Button>
                </Group>
            </Modal>
        </>
    );
};

export default SettingsModal;
