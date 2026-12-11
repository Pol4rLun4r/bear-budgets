import {
    ActionIcon,
    Badge,
    Box,
    Button,
    CloseButton,
    Code,
    CopyButton,
    FloatingWindow,
    Group,
    Popover,
    SimpleGrid,
    Stack,
    Text,
    Textarea,
    Tooltip,
} from "@mantine/core"
import {
    IconChevronDown,
    IconCheck,
    IconCopy,
    IconEraser,
    IconExclamationCircle,
    IconInfoCircle,
} from "@tabler/icons-react"
import { useViewportSize } from "@mantine/hooks"
import { useRef, useState } from "react"
import ImportItemsOptionsModal from "./ImportItemsOptionsModal"

const columns = [
    "Descrição",
    "Código interno",
    "Código fabricante",
    "Preço unitário",
    "Quantidade",
    "Margem",
    "IPI (%)",
    "ST (R$ ou %)",
    "Frete de compra (R$)",
    "Frete de envio (R$)",
    "Valor extra (R$)",
    "Desconto (R$ ou %)",
]

const fieldOrder = columns.join("; ")

interface ImportItemsInputStepProps {
    text: string;
    isAnalyzing: boolean;
    onTextChange: (value: string) => void;
}

const ImportItemsInputStep = ({
    text,
    isAnalyzing,
    onTextChange,
}: ImportItemsInputStepProps) => {
    const lineCount = text.split(/\r?\n/).filter((line) => line.trim().length > 0).length
    const visibleLineNumbers = text.split(/\r\n|\n|\r/).length
    const lineNumbersRef = useRef<HTMLDivElement>(null)
    const [cheatsheetOpened, setCheatsheetOpened] = useState(false)
    const { height } = useViewportSize()
    const minRows = Math.min(24, Math.max(7, Math.floor((height - 450) / 24)))
    const maxRows = Math.max(minRows, Math.min(32, Math.floor((height - 240) / 24)))

    return (
        <Stack gap="md">
            <Group gap="xs" wrap="nowrap" w="100%">
                <Box style={{ flex: 1, minWidth: 0 }}>
                    <Popover
                        position="bottom-start"
                        offset={6}
                        withArrow
                        shadow="md"
                        radius="lg"
                        withinPortal
                        width="min(420px, calc(100vw - 48px))"
                        middlewares={{ shift: { padding: 12 } }}
                    >
                        <Popover.Target>
                            <Button
                                variant="light"
                                color="violet"
                                size="sm"
                                radius="lg"
                                fullWidth
                                justify="space-between"
                                leftSection={<IconInfoCircle size={17} />}
                                rightSection={<IconChevronDown size={16} />}
                            >
                                Como preparar sua lista
                            </Button>
                        </Popover.Target>
                        <Popover.Dropdown>
                            <Stack gap="sm">
                                <Text size="sm">
                                    Cole um item por linha, sem cabeçalho. Campos opcionais podem ficar
                                    vazios. Informe IPI como percentual; para ST e desconto, use % para
                                    percentual ou informe um valor em reais. A margem omitida usa o padrão
                                    do aplicativo.
                                </Text>
                                <Stack gap={2}>
                                    <Text fw={600} size="sm">Ordem dos campos</Text>
                                    <Text size="xs" c="dimmed">
                                        Separe cada campo por ponto e vírgula (;).
                                    </Text>
                                </Stack>
                                <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="xs">
                                    {columns.map((column, index) => (
                                        <Group key={column} gap="xs" wrap="nowrap">
                                            <Badge
                                                size="sm"
                                                circle
                                                color="violet"
                                                variant="filled"
                                                style={{
                                                    width: 22,
                                                    minWidth: 22,
                                                    height: 22,
                                                    padding: 0,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {index + 1}
                                            </Badge>
                                            <Text size="sm">{column}</Text>
                                        </Group>
                                    ))}
                                </SimpleGrid>
                            </Stack>
                        </Popover.Dropdown>
                    </Popover>
                </Box>

                <Button
                    variant="default"
                    color="violet"
                    size="sm"
                    radius="lg"
                    leftSection={<IconCopy size={16} />}
                    rightSection={<IconChevronDown size={16} />}
                    aria-expanded={cheatsheetOpened}
                    onClick={() => setCheatsheetOpened((opened) => !opened)}
                >
                    Colinha
                </Button>
                <ImportItemsOptionsModal />
            </Group>

            {cheatsheetOpened && (
                <FloatingWindow
                    w={380}
                    maw="calc(100vw - 24px)"
                    p="sm"
                    withBorder
                    radius="lg"
                    shadow="lg"
                    constrainToViewport
                    constrainOffset={12}
                    initialPosition={{ top: 100, left: 24 }}
                    dragHandleSelector=".import-items-cheatsheet-handle"
                    excludeDragHandleSelector="button"
                    style={{ cursor: "move" }}
                >
                    <Stack gap="sm">
                        <Group
                            className="import-items-cheatsheet-handle"
                            justify="space-between"
                            align="center"
                            style={{ cursor: "move" }}
                        >
                            <Stack gap={2}>
                                <Text fw={600} size="sm">Colinha: ordem dos campos</Text>
                                <Text size="xs" c="dimmed">
                                    Arraste este cabeçalho para mover a janela.
                                </Text>
                            </Stack>
                            <CloseButton
                                aria-label="Fechar colinha"
                                onClick={() => setCheatsheetOpened(false)}
                            />
                        </Group>
                        <Group justify="flex-end">
                            <CopyButton value={fieldOrder} timeout={1500}>
                                {({ copied, copy }) => (
                                    <Button
                                        size="xs"
                                        variant="light"
                                        color={copied ? "teal" : "violet"}
                                        radius="lg"
                                        leftSection={copied
                                            ? <IconCheck size={14} />
                                            : <IconCopy size={14} />}
                                        onClick={copy}
                                    >
                                        {copied ? "Copiada" : "Copiar ordem"}
                                    </Button>
                                )}
                            </CopyButton>
                        </Group>
                        <Code
                            block
                            color="violet"
                            style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                        >
                            {fieldOrder}
                        </Code>
                    </Stack>
                </FloatingWindow>
            )}

            <Stack gap={6}>
                <Group gap="sm" align="center" justify="space-between" w="100%">
                    <Group gap={6}>
                        <Text
                            component="label"
                            htmlFor="import-items-textarea"
                            fw={500}
                            size="sm"
                        >
                            Lista de itens para importar
                        </Text>
                        <Tooltip
                            label="Valores monetários aceitam formatos brasileiro ou inglês. IPI é percentual; ST e desconto terminados em % são percentuais, sem % são valores em reais. Se a descrição estiver vazia, será usado o código interno ou o código do fabricante. Para incluir ponto e vírgula num campo, coloque-o entre aspas e duplique as aspas que fizerem parte do texto."
                            position="top"
                            withArrow
                            withinPortal
                            multiline
                            maw={320}
                            events={{ hover: true, focus: true, touch: false }}
                        >
                            <ActionIcon
                                variant="subtle"
                                color="gray"
                                size="xs"
                                aria-label="Mais informações sobre o formato da lista"
                            >
                                <IconExclamationCircle size={15} />
                            </ActionIcon>
                        </Tooltip>
                    </Group>
                    <Group gap="xs" wrap="nowrap">
                        {lineCount > 0 && (
                            <Badge variant="light" color="gray" radius="sm">
                                {lineCount} {lineCount === 1 ? "linha" : "linhas"}
                            </Badge>
                        )}
                        <Button
                            variant="subtle"
                            color="gray"
                            size="xs"
                            radius="lg"
                            leftSection={<IconEraser size={15} />}
                            disabled={!text || isAnalyzing}
                            onClick={() => onTextChange("")}
                        >
                            Limpar lista
                        </Button>
                    </Group>
                </Group>
                <Box pos="relative">
                    <Box
                        aria-hidden="true"
                        pos="absolute"
                        top={1}
                        bottom={1}
                        left={1}
                        w={42}
                        style={{
                            overflow: "hidden",
                            pointerEvents: "none",
                            zIndex: 1,
                            borderRight: "1px solid var(--mantine-color-default-border)",
                            borderTopLeftRadius: "var(--mantine-radius-lg)",
                            borderBottomLeftRadius: "var(--mantine-radius-lg)",
                            background: "var(--mantine-color-default-hover)",
                        }}
                    >
                        <Box
                            ref={lineNumbersRef}
                            style={{
                                paddingTop: 9,
                                textAlign: "right",
                                fontFamily: "monospace",
                                fontSize: "var(--mantine-font-size-sm)",
                                lineHeight: "24px",
                                color: "var(--mantine-color-dimmed)",
                            }}
                        >
                            {Array.from({ length: visibleLineNumbers }, (_, index) => (
                                <div key={index} style={{ paddingRight: 8 }}>
                                    {index + 1}
                                </div>
                            ))}
                        </Box>
                    </Box>
                    <Textarea
                        id="import-items-textarea"
                        minRows={minRows}
                        value={text}
                        onChange={(event) => onTextChange(event.currentTarget.value)}
                        onScroll={(event) => {
                            if (lineNumbersRef.current) {
                                lineNumbersRef.current.style.transform =
                                    `translateY(-${event.currentTarget.scrollTop}px)`
                            }
                        }}
                        placeholder={
                            "Cabo, USB;CAB-01;FAB-778;1.234,56;2;15%;5;12,5%;30;15;8,50;10%\n"
                            + "Disjuntor;DIS-02;ABB-02;1234.56;1;15%;5;;;;;"
                        }
                        autosize
                        maxRows={maxRows}
                        radius="lg"
                        disabled={isAnalyzing}
                        wrap="off"
                        styles={{
                            input: {
                                paddingLeft: 54,
                                paddingTop: 8,
                                paddingBottom: 8,
                                fontFamily: "monospace",
                                lineHeight: "24px",
                                whiteSpace: "pre",
                                overflowX: "auto",
                            },
                        }}
                    />
                </Box>
            </Stack>
        </Stack>
    )
}

export default ImportItemsInputStep
