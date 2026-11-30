import { useEffect, useState } from "react";
import {
    ActionIcon,
    Alert,
    Button,
    ColorInput,
    Group,
    Loader,
    Modal,
    Paper,
    Stack,
    Tabs,
    Text,
    TextInput,
    Textarea,
    Title,
    Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconEdit, IconRobot, IconTrash } from "@tabler/icons-react";
import { genericAiPrompt } from "@/features/budget/budgetForm/components/itemTable/header/actions/importItems/promptScripts.data";
import classes from "../Settings.module.css";

const errorMessage = (error: unknown) =>
    error instanceof Error ? error.message : "Tente novamente.";

const isValidTitle = (title: string) => {
    const trimmedTitle = title.trim();
    return trimmedTitle.length > 0 &&
        trimmedTitle.length <= 40 &&
        trimmedTitle.split(/\s+/).length <= 4;
};

const SettingsPromptScriptsPanel = () => {
    const [scripts, setScripts] = useState<CustomPromptScript[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [reloadCount, setReloadCount] = useState(0);
    const [formOpened, setFormOpened] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [title, setTitle] = useState("");
    const [color, setColor] = useState("#7950F2");
    const [prompt, setPrompt] = useState(genericAiPrompt);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        window.api.promptScripts.get().then((savedScripts) => {
            if (isMounted) {
                setScripts(savedScripts);
                setLoadError(null);
            }
        }).catch((error: unknown) => {
            if (isMounted) setLoadError(errorMessage(error));
        }).finally(() => {
            if (isMounted) setLoading(false);
        });

        return () => {
            isMounted = false;
        };
    }, [reloadCount]);

    const openCreateForm = () => {
        setEditingId(null);
        setTitle("");
        setColor("#7950F2");
        setPrompt(genericAiPrompt);
        setFormOpened(true);
    };

    const openEditForm = (script: CustomPromptScript) => {
        setEditingId(script.id);
        setTitle(script.title);
        setColor(script.color);
        setPrompt(script.prompt);
        setFormOpened(true);
    };

    const closeForm = () => {
        if (saving) return;
        setFormOpened(false);
    };

    const existingScript = scripts.find((script) => script.id === editingId);
    const isPromptChanged = editingId
        ? Boolean(existingScript && (
            existingScript.title !== title.trim() ||
            existingScript.color !== color.toUpperCase() ||
            existingScript.prompt !== prompt.trim()
        ))
        : prompt.trim() !== genericAiPrompt.trim();
    const canSave = !saving &&
        isValidTitle(title) &&
        /^#[0-9a-f]{6}$/i.test(color) &&
        prompt.trim().length > 0 &&
        prompt.trim().length <= 50000 &&
        isPromptChanged;

    const saveScript = async () => {
        if (!canSave) return;

        setSaving(true);
        try {
            const script = {
                title: title.trim(),
                color: color.toUpperCase(),
                prompt: prompt.trim(),
            };
            const savedScripts = editingId
                ? await window.api.promptScripts.update({ id: editingId, ...script })
                : await window.api.promptScripts.add(script);
            setScripts(savedScripts);
            setFormOpened(false);
            notifications.show({
                color: "green",
                title: editingId ? "Prompt atualizado" : "Prompt criado",
                message: `${script.title} já está disponível na importação de itens por texto.`,
            });
        } catch (error) {
            notifications.show({
                color: "red",
                title: "Não foi possível salvar o prompt",
                message: errorMessage(error),
            });
        } finally {
            setSaving(false);
        }
    };

    const removeScript = async (script: CustomPromptScript) => {
        if (saving) return;

        setSaving(true);
        try {
            setScripts(await window.api.promptScripts.remove(script.id));
            setDeletingId(null);
            notifications.show({
                color: "green",
                title: "Prompt removido",
                message: `${script.title} foi removido.`,
            });
        } catch (error) {
            notifications.show({
                color: "red",
                title: "Não foi possível remover o prompt",
                message: errorMessage(error),
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Tabs.Panel value="prompts" className={classes.panel}>
            <Stack gap="lg">
                <Stack gap={4}>
                    <Title order={3}>Prompts personalizados</Title>
                    <Text size="sm" c="dimmed">
                        Crie e organize prompts para preparar os dados da importação TXT. Eles são
                        salvos em um arquivo JSON separado das configurações e do banco de dados.
                    </Text>
                </Stack>

                <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                    <Group justify="space-between" align="center">
                        <Stack gap={4}>
                            <Title order={5}>Seus prompts</Title>
                            <Text size="sm" c="dimmed">
                                Um prompt genérico será preenchido como base ao criar um novo.
                            </Text>
                        </Stack>
                        <Button onClick={openCreateForm} disabled={loading || loadError !== null}>
                            Criar prompt
                        </Button>
                    </Group>

                    {loading ? (
                        <Group gap="xs" mt="md">
                            <Loader size="sm" />
                            <Text size="sm" c="dimmed">Carregando prompts…</Text>
                        </Group>
                    ) : loadError ? (
                        <Alert color="red" icon={<IconAlertCircle size={16} />} mt="md">
                            <Stack gap="xs">
                                <Text size="sm">{loadError}</Text>
                                <Button
                                    size="xs"
                                    variant="light"
                                    w="fit-content"
                                    onClick={() => {
                                        setLoading(true);
                                        setLoadError(null);
                                        setReloadCount((count) => count + 1);
                                    }}
                                >
                                    Tentar novamente
                                </Button>
                            </Stack>
                        </Alert>
                    ) : scripts.length === 0 ? (
                        <Text size="sm" c="dimmed" mt="md">
                            Nenhum prompt personalizado. Crie um para encontrá-lo junto aos prompts
                            de importação.
                        </Text>
                    ) : (
                        <Stack gap="xs" mt="md">
                            {scripts.map((script) => (
                                <Group key={script.id} justify="space-between" wrap="nowrap">
                                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                                        <Paper
                                            radius="md"
                                            p={8}
                                            style={{ backgroundColor: script.color, color: "white" }}
                                        >
                                            <IconRobot size={20} />
                                        </Paper>
                                        <Tooltip label={script.title} withArrow>
                                            <Text fw={600} size="sm" truncate>
                                                {script.title}
                                            </Text>
                                        </Tooltip>
                                    </Group>
                                    {deletingId === script.id ? (
                                        <Group gap="xs" wrap="nowrap">
                                            <Button
                                                size="xs"
                                                variant="default"
                                                disabled={saving}
                                                onClick={() => setDeletingId(null)}
                                            >
                                                Cancelar
                                            </Button>
                                            <Button
                                                size="xs"
                                                color="red"
                                                loading={saving}
                                                onClick={() => void removeScript(script)}
                                            >
                                                Excluir
                                            </Button>
                                        </Group>
                                    ) : (
                                        <Group gap="xs" wrap="nowrap">
                                            <ActionIcon
                                                variant="subtle"
                                                aria-label={`Editar ${script.title}`}
                                                disabled={saving}
                                                onClick={() => openEditForm(script)}
                                            >
                                                <IconEdit size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                variant="subtle"
                                                color="red"
                                                aria-label={`Excluir ${script.title}`}
                                                disabled={saving}
                                                onClick={() => setDeletingId(script.id)}
                                            >
                                                <IconTrash size={16} />
                                            </ActionIcon>
                                        </Group>
                                    )}
                                </Group>
                            ))}
                        </Stack>
                    )}
                </Paper>
            </Stack>

            <Modal
                opened={formOpened}
                onClose={closeForm}
                title={editingId ? "Editar prompt" : "Criar prompt"}
                size="xl"
                centered
                closeOnEscape={!saving}
                closeOnClickOutside={!saving}
            >
                <Stack gap="md">
                    <TextInput
                        label="Título"
                        description="Use até quatro palavras para evitar que o título quebre em várias linhas."
                        placeholder="Ex.: Lista do cliente"
                        value={title}
                        maxLength={40}
                        disabled={saving}
                        error={title.trim().length > 0 && !isValidTitle(title)
                            ? "O título pode ter no máximo quatro palavras."
                            : undefined}
                        onChange={(event) => setTitle(event.currentTarget.value)}
                    />
                    <ColorInput
                        label="Cor"
                        format="hex"
                        value={color}
                        disabled={saving}
                        withEyeDropper={false}
                        onChange={setColor}
                    />
                    <Textarea
                        label="Prompt"
                        description={!editingId && prompt.trim() === genericAiPrompt.trim()
                            ? "Edite o texto-base para habilitar o salvamento."
                            : "Revise as instruções que serão copiadas para a IA."}
                        value={prompt}
                        minRows={18}
                        maxRows={28}
                        autosize
                        maxLength={50000}
                        disabled={saving}
                        styles={{
                            input: {
                                fontFamily: "monospace",
                                fontSize: "var(--mantine-font-size-xs)",
                            },
                        }}
                        onChange={(event) => setPrompt(event.currentTarget.value)}
                    />
                    <Group justify="flex-end">
                        <Button variant="default" disabled={saving} onClick={closeForm}>
                            Cancelar
                        </Button>
                        <Button disabled={!canSave} loading={saving} onClick={() => void saveScript()}>
                            {editingId ? "Salvar alterações" : "Salvar prompt"}
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </Tabs.Panel>
    );
};

export default SettingsPromptScriptsPanel;
