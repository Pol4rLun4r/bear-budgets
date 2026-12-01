import {
    ActionIcon,
    Box,
    Button,
    CopyButton,
    Group,
    Modal,
    ScrollArea,
    Stack,
    Text,
    Textarea,
    Tooltip,
    UnstyledButton,
} from "@mantine/core"
import {
    IconArrowLeft,
    IconCheck,
    IconChevronDown,
    IconCopy,
    IconRobot,
} from "@tabler/icons-react"
import { useEffect, useState } from "react"
import { notifications } from "@mantine/notifications"
import { genericAiPrompt } from "./promptScripts.data"

const draftAiPrompt = `Você receberá um rascunho de uma lista de itens que um cliente enviou para orçamento. O conteúdo pode estar desorganizado, em texto livre, tabela, mensagem ou lista. Extraia somente os itens identificáveis e converta-os para o formato de importação abaixo.

Use exatamente esta ordem de 12 campos, separados por ponto e vírgula:
1. Descrição
2. Código interno
3. Código fabricante
4. Preço unitário
5. Quantidade
6. Margem
7. IPI (%)
8. ST (R$ ou %)
9. Frete de compra (R$)
10. Frete de envio (R$)
11. Valor extra (R$)
12. Desconto (R$ ou %)

Regras para interpretar o rascunho:
- Cada produto claramente identificável deve gerar uma linha. A quantidade pode aparecer junto à descrição ou ao código, por exemplo "3 unidades", "Qtd. 3" ou "3x"; nesse caso, coloque apenas o número no campo Quantidade.
- O rascunho pode informar descrição e quantidade, código e quantidade, descrição sem código ou apenas um código. Use os dados disponíveis e não exija que todos os campos estejam presentes.
- Se houver apenas um código sem indicar se é interno ou do fabricante, coloque-o em Código fabricante e, se Código interno estiver ausente, gere o Código interno removendo traços, pontos, espaços e outros caracteres separadores. Exemplo: "3WL1208-2CB66-1AA2" gera "3WL12082CB661AA2".
- Se o rascunho identificar explicitamente o código como interno, preencha Código interno e não o copie para Código fabricante. Se identificar explicitamente como código do fabricante, preencha Código fabricante e gere Código interno limpo somente quando não houver um código interno informado.
- Preserve descrições e códigos como recebidos, exceto pela remoção de separadores ao gerar o Código interno. Não use preço, marca ou especificações para inventar ou completar uma descrição.
- Não crie itens a partir de informações que não representem claramente um produto. Ignore totais, subtotais, observações gerais, dados de contato, condições comerciais e cabeçalhos.

Regras de saída:
- Gere uma linha por item, sem cabeçalho, numeração ou linhas em branco.
- Quando uma informação não estiver disponível, deixe o campo vazio, mantendo os separadores. O aplicativo usará quantidade 1, preço zero e margem padrão quando esses campos ficarem vazios.
- Descrição vazia só é permitida quando houver Código interno ou Código fabricante; o aplicativo preencherá a descrição com um desses códigos.
- Quantidade deve ser um número inteiro maior que zero. Preencha somente se estiver informada no rascunho; caso contrário, deixe vazia.
- Margem deve ser um número inteiro seguido de %. IPI é percentual: informe apenas o número ou acrescente %. ST e desconto podem ser percentuais (sempre termine com %) ou valores em reais (sem %).
- Preço, fretes e valor extra são valores monetários não negativos. Use no máximo duas casas decimais e sem separador de milhar, por exemplo 1234.56.
- Se um campo contiver ponto e vírgula, coloque-o entre aspas duplas. Dentro de campos entre aspas, represente uma aspa dupla com duas aspas duplas.
- Responda somente com as linhas prontas para importar. Não inclua explicações, títulos, cercas de código ou qualquer texto adicional.

Rascunho do cliente:
[COLE AQUI O TEXTO, A LISTA OU A MENSAGEM DO CLIENTE]`

const defaultPromptOptions = [
    {
        id: "generic",
        title: "Prompt genérico para IA",
        description: "Organize dados brutos na ordem aceita pelo importador.",
        prompt: genericAiPrompt,
        color: "#7950F2",
    },
    {
        id: "draft",
        title: "Prompt de rascunho",
        description: "Extraia descrição, código e quantidade de uma lista ou mensagem do cliente.",
        prompt: draftAiPrompt,
        color: "#7950F2",
    },
] as const

const ImportItemsOptionsModal = () => {
    const [opened, setOpened] = useState(false)
    const [customPrompts, setCustomPrompts] = useState<CustomPromptScript[]>([])
    const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const customPromptOptions = customPrompts.map((option) => ({
            ...option,
            id: `custom:${option.id}`,
            description: "Prompt personalizado.",
        }))
    const allPromptOptions = [...defaultPromptOptions, ...customPromptOptions]
    const selectedPrompt = allPromptOptions.find((option) => option.id === selectedPromptId)

    const renderPromptOption = (option: {
        id: string
        title: string
        description: string
        prompt: string
        color: string
    }) => (
        <Box
            key={option.id}
            p="sm"
            style={{
                border: "1px solid var(--mantine-color-default-border)",
                borderRadius: "var(--mantine-radius-lg)",
            }}
        >
            <Group justify="space-between" wrap="nowrap">
                <UnstyledButton
                    type="button"
                    onClick={() => setSelectedPromptId(option.id)}
                    style={{ flex: 1, minWidth: 0, textAlign: "left" }}
                >
                    <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                        <Box
                            p="xs"
                            style={{
                                display: "flex",
                                flexShrink: 0,
                                borderRadius: "var(--mantine-radius-md)",
                                color: "white",
                                background: option.color,
                            }}
                        >
                            <IconRobot size={20} />
                        </Box>
                        <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                            <Text fw={600} size="sm" lineClamp={1}>
                                {option.title}
                            </Text>
                            <Tooltip label={option.description} withArrow multiline maw={420}>
                                <Text size="xs" c="dimmed" lineClamp={1}>
                                    {option.description}
                                </Text>
                            </Tooltip>
                        </Stack>
                    </Group>
                </UnstyledButton>
                <CopyButton value={option.prompt} timeout={1500}>
                    {({ copied, copy }) => (
                        <Tooltip
                            label={copied ? "Prompt copiado" : "Copiar prompt"}
                            withArrow
                        >
                            <ActionIcon
                                type="button"
                                variant="light"
                                color={copied ? "teal" : "violet"}
                                aria-label={`Copiar ${option.title}`}
                                onClick={copy}
                            >
                                {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                            </ActionIcon>
                        </Tooltip>
                    )}
                </CopyButton>
            </Group>
        </Box>
    )

    useEffect(() => {
        if (!opened) return

        let isMounted = true
        window.api.promptScripts.get().then((scripts) => {
            if (isMounted) {
                setCustomPrompts(scripts)
                setLoadError(null)
            }
        }).catch((error: unknown) => {
            if (!isMounted) return
            const message = error instanceof Error ? error.message : "Tente novamente."
            setLoadError(message)
            notifications.show({
                color: "red",
                title: "Não foi possível carregar os prompts",
                message,
            })
        })

        return () => {
            isMounted = false
        }
    }, [opened])

    const handleClose = () => {
        setOpened(false)
        setSelectedPromptId(null)
    }

    return (
        <>
            <Button
                variant="default"
                color="violet"
                size="sm"
                radius="lg"
                leftSection={<IconChevronDown size={16} />}
                onClick={() => setOpened(true)}
            >
                Prompts
            </Button>

            <Modal
                opened={opened}
                onClose={handleClose}
                title={selectedPrompt?.title ?? "Prompts de importação"}
                size="md"
            >
                {selectedPrompt ? (
                    <Stack gap="md">
                        <Text size="sm" c="dimmed">
                            Copie este prompt para uma IA e substitua o campo indicado pelos dados
                            brutos dos itens. Revise o resultado antes de colar no importador.
                        </Text>
                        <Textarea
                            value={selectedPrompt.prompt}
                            readOnly
                            autosize
                            minRows={10}
                            maxRows={16}
                            radius="lg"
                            styles={{
                                input: {
                                    fontFamily: "monospace",
                                    fontSize: "var(--mantine-font-size-xs)",
                                },
                            }}
                        />
                        <Group justify="space-between">
                            <Button
                                variant="default"
                                radius="lg"
                                leftSection={<IconArrowLeft size={16} />}
                                onClick={() => setSelectedPromptId(null)}
                            >
                                Voltar aos prompts
                            </Button>
                            <CopyButton value={selectedPrompt.prompt} timeout={1500}>
                                {({ copied, copy }) => (
                                    <Button
                                        variant="light"
                                        color={copied ? "teal" : "violet"}
                                        radius="lg"
                                        leftSection={copied
                                            ? <IconCheck size={16} />
                                            : <IconCopy size={16} />}
                                        onClick={copy}
                                    >
                                        {copied ? "Prompt copiado" : "Copiar prompt"}
                                    </Button>
                                )}
                            </CopyButton>
                        </Group>
                    </Stack>
                ) : (
                    <Stack gap="sm">
                        <Text size="sm" c="dimmed">
                            Escolha uma ferramenta para ajudar a preparar seus dados antes de importar.
                        </Text>
                        {loadError && (
                            <Text size="sm" c="red">
                                Os prompts personalizados não puderam ser carregados.
                            </Text>
                        )}
                        <ScrollArea h={300} type="auto" offsetScrollbars scrollbars="y">
                            <Stack gap="sm" pr="xs">
                                <Text fw={600} size="sm">Padrão</Text>
                                {defaultPromptOptions.map(renderPromptOption)}

                                <Text fw={600} size="sm" mt="xs">Personalizados</Text>
                                {customPromptOptions.length === 0 ? (
                                    <Text size="sm" c="dimmed">
                                        Nenhum prompt personalizado criado.
                                    </Text>
                                ) : customPromptOptions.map(renderPromptOption)}
                            </Stack>
                        </ScrollArea>
                    </Stack>
                )}
            </Modal>
        </>
    )
}

export default ImportItemsOptionsModal
