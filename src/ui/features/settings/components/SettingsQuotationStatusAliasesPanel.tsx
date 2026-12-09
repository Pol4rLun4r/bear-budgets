import { useState } from "react";

import {
    Alert,
    Badge,
    Button,
    Group,
    Loader,
    ScrollArea,
    Stack,
    Tabs,
    Text,
    TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconTag } from "@tabler/icons-react";

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import {
    loadQuotationStatusAliases,
    setQuotationStatusAlias,
} from "@/features/budget/store/quotationStatusAliases.slice";
import { quotationStatusOptions } from "@/features/budget/quotationStatus";
import SettingsSectionHeader from "./SettingsSectionHeader";
import SettingsGroup from "./SettingsGroup";
import { getSettingsCategory } from "../settings.data";

import classes from "../Settings.module.css";

const statusOptions = Object.values(quotationStatusOptions);

const SettingsQuotationStatusAliasesPanel = ({
    focused = false,
    growToContent = false,
}: {
    focused?: boolean;
    growToContent?: boolean;
}) => {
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

    const aliasFields = (
        <Stack gap={0}>
            {statusOptions.map((option, index) => {
                const alias = draft[option.value] ?? aliases[option.value] ?? "";
                const hasSavedAlias = aliases[option.value] !== undefined;

                return (
                    <div
                        key={option.value}
                        className={index === 0 ? undefined : classes.optionDivider}
                    >
                        <Group
                            className={classes.statusAliasRow}
                            align="flex-end"
                            wrap="wrap"
                        >
                            <Stack gap={4} style={{ flex: "1 1 10rem" }}>
                                <Text size={focused ? "md" : "sm"} fw={500}>Cor padrão</Text>
                                <Badge
                                    color={option.color}
                                    variant="light"
                                    size={focused ? "lg" : "md"}
                                    w="fit-content"
                                >
                                    {option.label}
                                </Badge>
                            </Stack>
                            <TextInput
                                label={`Apelido para ${option.label}`}
                                placeholder={option.label}
                                value={alias}
                                maxLength={80}
                                disabled={pendingWrites > 0 || loadStatus !== "loaded"}
                                size={focused ? "md" : "sm"}
                                style={{ flex: "2 1 14rem" }}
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
                    </div>
                );
            })}
        </Stack>
    );

    return (
        <Tabs.Panel
            value="status-aliases"
            className={focused
                ? `${classes.interfacePanel} ${classes.focusedInterfacePanel}${growToContent ? ` ${classes.growToContentInterfacePanel}` : ''}`
                : classes.panel}
        >
            {!focused && (
                <Stack gap="lg">
                    <SettingsSectionHeader category={getSettingsCategory("status-aliases")} />
                </Stack>
            )}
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
            ) : focused ? (
                growToContent ? (
                    <ScrollArea.Autosize
                        w="100%"
                        style={{
                            maxHeight: "calc(var(--modal-content-max-height) - 6rem)",
                        }}
                        type="auto"
                        scrollbars="y"
                        offsetScrollbars="y"
                        scrollbarSize={6}
                        overscrollBehavior="contain"
                    >
                        {aliasFields}
                    </ScrollArea.Autosize>
                ) : (
                    <ScrollArea
                        className={classes.interfaceScrollArea}
                        viewportProps={{ className: classes.focusedScrollArea }}
                        type="auto"
                        scrollbars="y"
                        offsetScrollbars="y"
                        scrollbarSize={6}
                        overscrollBehavior="contain"
                    >
                        {aliasFields}
                    </ScrollArea>
                )
            ) : (
                <SettingsGroup
                    title="Nomes dos status"
                    description="Personalize o nome de cada cor; deixe o campo vazio para usar o nome padrão."
                    icon={<IconTag size={18} stroke={1.6} />}
                >
                    {aliasFields}
                </SettingsGroup>
            )}
        </Tabs.Panel>
    );
};

export default SettingsQuotationStatusAliasesPanel;
