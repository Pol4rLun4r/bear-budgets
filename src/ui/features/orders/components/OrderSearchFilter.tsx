import { useState } from 'react';
import { ActionIcon, Button, Checkbox, Group, Popover, Stack, Text, Tooltip } from '@mantine/core';
import { IconFilter } from '@tabler/icons-react';

const ORDER_SEARCH_OPTIONS: { value: OrderSearchField; label: string }[] = [
    { value: 'number', label: 'Número do pedido' },
    { value: 'description', label: 'Descrição do pedido' },
    { value: 'brand', label: 'Marca' },
    { value: 'supplier', label: 'Fornecedor' },
    { value: 'notes', label: 'Observações' },
    { value: 'external_reference', label: 'Referência externa' },
];

export const OrderSearchFilter = ({
    fields,
    onChange,
}: {
    fields: OrderSearchField[];
    onChange: (fields: OrderSearchField[]) => void;
}) => {
    const [opened, setOpened] = useState(false);
    const [selectedFields, setSelectedFields] = useState(fields);
    const allFields = ORDER_SEARCH_OPTIONS.map(({ value }) => value);

    const updateFields = (nextFields: OrderSearchField[]) => {
        setSelectedFields(nextFields);
        onChange(nextFields);
    };

    return (
        <Popover
            opened={opened}
            onChange={setOpened}
            position="bottom-end"
            shadow="md"
            withArrow
        >
            <Popover.Target>
                <ActionIcon
                    variant={selectedFields.length > 0 ? 'light' : 'default'}
                    size={42}
                    aria-label="Filtrar campos da pesquisa"
                    aria-expanded={opened}
                    onClick={() => setOpened((current) => !current)}
                >
                    <IconFilter size={17} />
                </ActionIcon>
            </Popover.Target>
            <Popover.Dropdown>
                <Stack gap="xs">
                    <Text size="sm" fw={650}>Pesquisar em</Text>
                    <Group gap="xs" grow>
                        <Tooltip label="Marcar todos os campos" withArrow>
                            <Button
                                size="xs"
                                variant="light"
                                style={{ minWidth: 0 }}
                                onClick={() => updateFields(allFields)}
                            >
                                <span style={{
                                    display: 'block',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                }}>
                                    Marcar todos
                                </span>
                            </Button>
                        </Tooltip>
                        <Tooltip label="Limpar seleção" withArrow>
                            <Button
                                size="xs"
                                variant="default"
                                style={{ minWidth: 0 }}
                                onClick={() => updateFields([])}
                            >
                                <span style={{
                                    display: 'block',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                }}>
                                    Limpar
                                </span>
                            </Button>
                        </Tooltip>
                    </Group>
                    {ORDER_SEARCH_OPTIONS.map(({ value, label }) => (
                        <Checkbox
                            key={value}
                            label={label}
                            checked={selectedFields.includes(value)}
                            onChange={(event) => {
                                const nextFields = event.currentTarget.checked
                                    ? [...selectedFields, value]
                                    : selectedFields.filter((field) => field !== value);
                                updateFields(nextFields);
                            }}
                        />
                    ))}
                    {selectedFields.length === 0 && (
                        <Text size="xs" c="dimmed">
                            Selecione um campo para pesquisar.
                        </Text>
                    )}
                </Stack>
            </Popover.Dropdown>
        </Popover>
    );
};
