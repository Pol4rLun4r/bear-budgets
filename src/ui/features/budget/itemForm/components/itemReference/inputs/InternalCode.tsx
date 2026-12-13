// types
import type { MouseEvent } from "react";

// mantine
import { ActionIcon, Group, TextInput, Tooltip } from "@mantine/core";

// icons
import { IconBarcode, IconWand } from "@tabler/icons-react";

// redux
import { getItemFormState } from "../../../store/itemForm.selectors";
import { useAppDispatch, useAppSelector } from '@/app/reduxHooks';
import { type ItemFormScope, setReferenceField } from "../../../store/itemForm.slice";

// utils
import { cleanInternalCode } from "../../../utils/cleanInternalCode";
import modalClasses from "../../../ItemFormModal.module.css";

const InternalCode = ({ scope }: { scope: ItemFormScope }) => {
    const { item_reference } = useAppSelector((state) => getItemFormState(state, scope));
    const dispatch = useAppDispatch();
    const cleanOnInput = useAppSelector(
        (state) =>
            state.settings.value?.interface.itemForm.itemReference.cleanInternalCodeOnInput
            ?? false,
    );
    const internalCode = item_reference.internal_code ?? "";
    const isReadOnly = Boolean(item_reference.id);

    const handleClean = (event: MouseEvent<HTMLButtonElement>) => {
        if (isReadOnly) {
            event.preventDefault();
            return;
        }

        dispatch(setReferenceField({
            scope,
            key: "internal_code",
            value: cleanInternalCode(internalCode),
        }));
    };

    return (
        <Group className={modalClasses.internalCodeControl} align="flex-end" gap={0} wrap="nowrap" style={{ width: "100%" }}>
            <TextInput
                label="Código interno"
                placeholder="opcional"
                radius="lg"
                styles={{
                    input: {
                        borderTopRightRadius: 0,
                        borderBottomRightRadius: 0,
                        textOverflow: "ellipsis",
                    },
                }}
                leftSection={<IconBarcode size={17} />}
                readOnly={isReadOnly}
                value={internalCode}
                onChange={(event) => dispatch(setReferenceField({
                    scope,
                    key: "internal_code",
                    value: cleanOnInput
                        ? cleanInternalCode(event.currentTarget.value)
                        : event.currentTarget.value,
                }))}
                style={{ flex: 1, minWidth: 0 }}
            />
            <Tooltip
                label={isReadOnly
                    ? "O código de um item já selecionado não pode ser alterado."
                    : "Remove hífens, espaços e pontuação do código interno."}
                withArrow
            >
                <ActionIcon
                    type="button"
                    variant="light"
                    className={modalClasses.proportionalActionIcon}
                    aria-label="Remover pontuação do código interno"
                    aria-disabled={isReadOnly}
                    data-disabled={isReadOnly || undefined}
                    onClick={handleClean}
                    style={{
                        borderTopRightRadius: "var(--mantine-radius-lg)",
                        borderTopLeftRadius: 0,
                        borderBottomRightRadius: "var(--mantine-radius-lg)",
                        borderBottomLeftRadius: 0,
                        flexShrink: 0,
                    }}
                >
                    <IconWand size={17} />
                </ActionIcon>
            </Tooltip>
        </Group>
    )
}

export default InternalCode