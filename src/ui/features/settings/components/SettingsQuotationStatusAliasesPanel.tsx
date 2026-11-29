import { useState } from "react";

import {
    Alert,
    Badge,
    Button,
    Group,
    Loader,
    Paper,
    Stack,
    Tabs,
    Text,
    TextInput,
    Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle } from "@tabler/icons-react";

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import {
    loadQuotationStatusAliases,
    setQuotationStatusAlias,
} from "@/features/budget/store/quotationStatusAliases.slice";
import { quotationStatusOptions } from "@/features/budget/quotationStatus";

import classes from "../Settings.module.css";

const statusOptions = Object.values(quotationStatusOptions);

const SettingsQuotationStatusAliasesPanel = () => {
    const dispatch = useAppDispatch();
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const loadStatus = useAppSelector((state) => state.quotationStatusAliases.loadStatus);
    const loadError = useAppSelector((state) => state.quotationStatusAliases.loadError);
    const pendingWrites = useAppSelector(
        (state) => state.quotationStatusAliases.pendingWrites,
    );
    const [draft, setDraft] = useState<Partial<Record<QuotationStatus, string>>>({});

    const saveAlias = async (status: QuotationStatus) => {
        try {
            const alias = (draft[status] ?? aliases[status] ?? "").trim() || null;
            await dispatch(setQuotationStatusAlias({
                status,
                alias,
            })).unwrap();
            setDraft((current) => {
                const next = { ...current };
                delete next[status];
                return next;
            });
            notifications.show({
                color: "green",
                title: alias ? "Apelido salvo" : "Nome padrão restaurado",
                message: alias
                    ? "O nome do status foi atualizado nos orçamentos."
                    : "A cor voltou a usar o nome padrão nos orçamentos.",
            });
        } catch (error) {
            notifications.show({
                color: "red",
                title: "Não foi possível salvar o apelido",
                message: error instanceof Error ? error.message : "Tente novamente.",
            });
        }
    };

    return (
        <Tabs.Panel value="status-aliases" className={classes.panel}>
            <Stack gap="lg">
                <Stack gap={4}>
                    <Title order={3}>Apelidos dos status</Title>
                    <Text size="sm" c="dimmed">
                        Personalize os nomes das cores usados para identificar os status
                        dos orçamentos. Sem apelido, o nome da cor é exibido.
                        Os apelidos ficam em um arquivo JSON separado e não são salvos no banco de dados.
                    </Text>
                </Stack>

                {loadStatus === "error" && (
                    <Alert color="red" icon={<IconAlertCircle size={16} />}>
                        <Stack gap="xs">
                            <Text size="sm">{loadError}</Text>
                            <Button
                                size="xs"
                                variant="light"
                                w="fit-content"
                                onClick={() => void dispatch(loadQuotationStatusAliases())}
                            >
                                Tentar novamente
                            </Button>
                        </Stack>
                    </Alert>
                )}

                {loadStatus === "loading" ? (
                    <Group gap="xs">
                        <Loader size="sm" />
                        <Text size="sm" c="dimmed">Carregando apelidos…</Text>
                    </Group>
                ) : (
                    statusOptions.map((option) => {
                        const alias = draft[option.value] ?? aliases[option.value] ?? "";
                        const hasSavedAlias = aliases[option.value] !== undefined;
                        return (
                            <Paper
                                key={option.value}
                                className={classes.exampleCard}
                                radius="lg"
                                p="md"
                                withBorder
                            >
                                <Group align="flex-end" wrap="wrap">
                                    <Stack gap={4} style={{ flex: "1 1 14rem" }}>
                                        <Text size="sm" fw={500}>Cor padrão</Text>
                                        <Badge color={option.color} variant="light" w="fit-content">
                                            {option.label}
                                        </Badge>
                                    </Stack>
                                    <TextInput
                                        label={`Apelido para ${option.label}`}
                                        placeholder={option.label}
                                        value={alias}
                                        maxLength={80}
                                        disabled={pendingWrites > 0 || loadStatus !== "loaded"}
                                        style={{ flex: "1 1 14rem" }}
                                        onChange={(event) => {
                                            const value = event.currentTarget.value;
                                            setDraft((current) => ({
                                                ...current,
                                                [option.value]: value,
                                            }));
                                        }}
                                    />
                                    <Button
                                        onClick={() => void saveAlias(option.value)}
                                        loading={pendingWrites > 0}
                                        disabled={
                                            loadStatus !== "loaded" ||
                                            pendingWrites > 0 ||
                                            alias.trim() === (aliases[option.value] ?? "")
                                        }
                                    >
                                        {alias.trim() || !hasSavedAlias
                                            ? "Salvar apelido"
                                            : "Restaurar nome"}
                                    </Button>
                                </Group>
                            </Paper>
                        );
                    })
                )}
            </Stack>
        </Tabs.Panel>
    );
};

export default SettingsQuotationStatusAliasesPanel;
