import {
    Box,
    Button,
    CopyButton,
    Group,
    Modal,
    Stack,
    Text,
    Textarea,
    UnstyledButton,
} from "@mantine/core"
import {
    IconArrowLeft,
    IconCheck,
    IconChevronDown,
    IconChevronRight,
    IconCopy,
    IconRobot,
} from "@tabler/icons-react"
import { useState } from "react"

const genericAiPrompt = `Você receberá dados brutos de itens para orçamento. Organize as informações de cada item no formato de importação abaixo para que possam ser coladas em um aplicativo.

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

Regras:
- Gere uma linha por item, sem cabeçalho, numeração ou linhas em branco.
- Preserve os dados recebidos. Não invente, calcule nem deduza valores ou códigos. Quando não encontrar uma informação, deixe o campo vazio, mantendo os separadores.
- Quando houver código do fabricante e o código interno estiver ausente, preencha o código interno com o código do fabricante, removendo traços, pontos, espaços e outros caracteres separadores. Exemplo: "3WL1208-2CB66-1AA2" gera o código interno "3WL12082CB661AA2". Se já houver código interno, preserve-o sem alterações.
- Não crie itens a partir de informações que não representem claramente um produto.
- Descrição vazia é permitida quando houver código interno ou código do fabricante; o aplicativo preencherá a descrição com um desses códigos.
- Quantidade deve ser um número inteiro. Se não estiver informada, deixe vazia (o aplicativo usará 1).
- Margem deve ser um número inteiro seguido de %. Se não estiver informada, deixe vazia (o aplicativo usará a margem padrão configurada).
- IPI é percentual: informe apenas o número ou acrescente %. ST e desconto podem ser percentuais (sempre termine com %) ou valores em reais (sem %).
- Preço, fretes e valor extra são valores monetários não negativos. Use no máximo duas casas decimais e sem separador de milhar, por exemplo 1234.56.
- Se um campo contiver ponto e vírgula, coloque-o entre aspas duplas. Dentro de campos entre aspas, represente uma aspa dupla com duas aspas duplas.
- Responda somente com as linhas prontas para importar. Não inclua explicações, títulos, cercas de código ou qualquer texto adicional.

Dados brutos:
[COLE AQUI OS DADOS BRUTOS]`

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

const promptOptions = [
    {
        id: "generic",
        title: "Prompt genérico para IA",
        description: "Organize dados brutos na ordem aceita pelo importador.",
        prompt: genericAiPrompt,
    },
    {
        id: "draft",
        title: "Prompt de rascunho",
        description: "Extraia descrição, código e quantidade de uma lista ou mensagem do cliente.",
        prompt: draftAiPrompt,
    },
] as const

const ImportItemsOptionsModal = () => {
    const [opened, setOpened] = useState(false)
    const [selectedPromptId, setSelectedPromptId] =
        useState<(typeof promptOptions)[number]["id"] | null>(null)
    const selectedPrompt = promptOptions.find((option) => option.id === selectedPromptId)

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
                        {promptOptions.map((option) => (
                            <UnstyledButton
                                key={option.id}
                                onClick={() => setSelectedPromptId(option.id)}
                                style={{ textAlign: "left" }}
                            >
                                <Box
                                    p="md"
                                    style={{
                                        border: "1px solid var(--mantine-color-default-border)",
                                        borderRadius: "var(--mantine-radius-lg)",
                                        transition: "background-color 150ms ease",
                                    }}
                                >
                                    <Group justify="space-between" wrap="nowrap">
                                        <Group wrap="nowrap">
                                            <Box
                                                p="xs"
                                                style={{
                                                    display: "flex",
                                                    borderRadius: "var(--mantine-radius-md)",
                                                    color: "var(--mantine-color-violet-filled)",
                                                    background: "var(--mantine-color-violet-light)",
                                                }}
                                            >
                                                <IconRobot size={20} />
                                            </Box>
                                            <Stack gap={2}>
                                                <Text fw={600} size="sm">{option.title}</Text>
                                                <Text size="xs" c="dimmed">
                                                    {option.description}
                                                </Text>
                                            </Stack>
                                        </Group>
                                        <IconChevronRight size={18} />
                                    </Group>
                                </Box>
                            </UnstyledButton>
                        ))}
                    </Stack>
                )}
            </Modal>
        </>
    )
}

export default ImportItemsOptionsModal
