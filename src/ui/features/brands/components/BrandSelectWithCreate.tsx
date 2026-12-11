import { useState } from "react";
import {
    ActionIcon,
    Button,
    Group,
    Modal,
    Stack,
    TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";
import BrandSelect, { type BrandSelectProps } from "./BrandSelect";
import { useCreateBrandMutation } from "../store/brands.api";
import classes from "./BrandSelectWithCreate.module.css";

type BrandSelectWithCreateProps = BrandSelectProps & {
    createButtonLabel?: string;
};

const errorMessage = (error: unknown) =>
    error && typeof error === "object" && "error" in error && typeof error.error === "string"
        ? error.error
        : error instanceof Error ? error.message : "Tente novamente.";

const BrandSelectWithCreate = ({
    createButtonLabel = "Adicionar marca",
    ...selectProps
}: BrandSelectWithCreateProps) => {
    const [opened, setOpened] = useState(false);
    const [name, setName] = useState("");
    const [createBrand, { isLoading }] = useCreateBrandMutation();

    const close = () => {
        if (isLoading) return;
        setName("");
        setOpened(false);
    };

    const save = async () => {
        if (!name.trim() || isLoading) return;

        try {
            const brand = await createBrand(name.trim()).unwrap();
            selectProps.onChange(brand.id, brand.name);
            notifications.show({
                color: "green",
                title: "Marca adicionada",
                message: "A marca foi criada e selecionada.",
            });
            setName("");
            setOpened(false);
        } catch (error) {
            notifications.show({
                color: "red",
                title: "Não foi possível adicionar a marca",
                message: errorMessage(error),
            });
        }
    };

    return (
        <>
            <Group className={classes.control} align="flex-end" gap={0} wrap="nowrap">
                <BrandSelect
                    {...selectProps}
                    className={classes.select}
                />
                <ActionIcon
                    className={classes.button}
                    type="button"
                    variant="light"
                    color="violet"
                    aria-label={createButtonLabel}
                    title={createButtonLabel}
                    disabled={selectProps.disabled}
                    onClick={() => setOpened(true)}
                >
                    <IconPlus size={17} />
                </ActionIcon>
            </Group>

            <Modal
                opened={opened}
                onClose={close}
                title="Adicionar marca"
                centered
                size="sm"
                closeOnClickOutside={!isLoading}
                closeOnEscape={!isLoading}
            >
                <Stack gap="md">
                    <TextInput
                        label="Nome da marca"
                        placeholder="Ex.: Acme"
                        value={name}
                        maxLength={80}
                        required
                        disabled={isLoading}
                        data-autofocus
                        onChange={(event) => setName(event.currentTarget.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") void save();
                        }}
                    />
                    <Group justify="flex-end">
                        <Button variant="default" disabled={isLoading} onClick={close}>
                            Cancelar
                        </Button>
                        <Button
                            loading={isLoading}
                            disabled={!name.trim() || name.trim().length > 80}
                            onClick={() => void save()}
                        >
                            Adicionar marca
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </>
    );
};

export default BrandSelectWithCreate;
