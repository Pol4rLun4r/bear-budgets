import {
    Alert,
    Button,
    Group,
    Loader,
    Modal,
    PasswordInput,
    Stack,
    Text,
} from "@mantine/core";
import { IconAlertTriangle, IconInfoCircle } from "@tabler/icons-react";

interface SettingsTransferModalProps {
    action: "export" | "import" | null;
    available: boolean;
    password: string;
    passwordConfirmation: string;
    transferring: boolean;
    onClose: () => void;
    onPasswordChange: (password: string) => void;
    onPasswordConfirmationChange: (password: string) => void;
    onSubmit: () => void;
}

const SettingsTransferModal = ({
    action,
    available,
    password,
    passwordConfirmation,
    transferring,
    onClose,
    onPasswordChange,
    onPasswordConfirmationChange,
    onSubmit,
}: SettingsTransferModalProps) => (
    <Modal
        opened={action !== null}
        onClose={onClose}
        title={action === "export"
            ? "Exportar para outro computador"
            : "Importar de outro computador"}
        centered
        size="sm"
        closeOnClickOutside={!transferring}
        closeOnEscape={!transferring}
    >
        <Stack gap="md">
            {!available && (
                <Alert color="gray" icon={<IconInfoCircle size={18} />}>
                    Prévia visual: a transferência não está disponível neste modo. Você pode
                    conferir os campos e a aparência, mas não será criado nem importado nenhum
                    arquivo.
                </Alert>
            )}
            {transferring && (
                <Group
                    gap="sm"
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                >
                    <Loader size="sm" aria-hidden="true" />
                    <Text size="sm">
                        {action === "export"
                            ? "Preparando o arquivo de transferência. Isso pode levar alguns instantes."
                            : "Validando e preparando a importação. Isso pode levar alguns instantes."}
                    </Text>
                </Group>
            )}
            {action === "export" ? (
                <>
                    <Text size="sm">
                        Crie uma senha temporária com pelo menos 12 caracteres. Ela será
                        necessária para abrir o arquivo no computador novo.
                    </Text>
                    <Alert color="orange" icon={<IconAlertTriangle size={18} />}>
                        O banco será protegido pela senha, mas os arquivos dos anexos serão
                        incluídos sem criptografia. Guarde o arquivo de transferência em um
                        local seguro.
                    </Alert>
                    <PasswordInput
                        label="Senha de transferência"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => onPasswordChange(event.currentTarget.value)}
                    />
                    <PasswordInput
                        label="Confirme a senha"
                        autoComplete="new-password"
                        value={passwordConfirmation}
                        onChange={(event) =>
                            onPasswordConfirmationChange(event.currentTarget.value)
                        }
                    />
                </>
            ) : (
                <>
                    <Alert color="orange" icon={<IconAlertTriangle size={18} />}>
                        A importação substituirá os orçamentos e itens deste computador.
                        Um backup local será criado antes. Os dados do computador antigo
                        não serão alterados. Os arquivos dos anexos estão sem criptografia
                        dentro do arquivo de transferência.
                    </Alert>
                    <PasswordInput
                        label="Senha de transferência"
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => onPasswordChange(event.currentTarget.value)}
                    />
                </>
            )}
            <Group grow gap="sm">
                <Button
                    variant="default"
                    fullWidth
                    disabled={transferring}
                    onClick={onClose}
                >
                    Cancelar
                </Button>
                <Button
                    fullWidth
                    loading={transferring}
                    disabled={
                        !available ||
                        password.length < 12 ||
                        (action === "export" && password !== passwordConfirmation)
                    }
                    color={action === "import" ? "teal" : "violet"}
                    variant={action === "export" ? "light" : "filled"}
                    onClick={onSubmit}
                >
                    {action === "export" ? "Escolher destino" : "Escolher arquivo"}
                </Button>
            </Group>
        </Stack>
    </Modal>
);

export default SettingsTransferModal;
