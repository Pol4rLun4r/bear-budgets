// type
import type { ChangeEvent, JSX } from "react";
import { createPortal } from "react-dom";

// mantine
import { Combobox, ScrollArea, Tooltip, TextInput, type ComboboxStore, Loader, ActionIcon } from "@mantine/core"

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { getItemFormState } from "@/features/budget/itemForm/store/itemForm.selectors";
import { resetItemDescription, resetItemReference, type ItemFormScope } from "@/features/budget/itemForm/store/itemForm.slice";

// icons
import { IconFileText, IconX } from "@tabler/icons-react";

interface InputType {
    isLoader: boolean;
    hasSearchTerm: boolean;
    options: JSX.Element[];
    searchResultsTarget?: HTMLElement | null;
    combobox: ComboboxStore;
    scope: ItemFormScope;
    handleChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

const SearchResults = ({
    isLoader,
    hasSearchTerm,
    options,
    searchResultsTarget,
}: Pick<InputType, "isLoader" | "hasSearchTerm" | "options" | "searchResultsTarget">) => {
    if (!searchResultsTarget || !hasSearchTerm) return null;

    return createPortal(
        <ScrollArea.Autosize
            mah="min(24rem, 65dvh)"
            scrollbarSize={6}
            scrollbars="y"
            type="auto"
            offsetScrollbars="y"
            styles={{ content: { minWidth: 0, width: "100%" } }}
        >
            <Combobox.Options>
                {options.length === 0 && !isLoader ? (
                    <Combobox.Empty>Nenhum resultado</Combobox.Empty>
                ) : isLoader ? (
                    <Combobox.Empty><Loader /></Combobox.Empty>
                ) : options}
            </Combobox.Options>
        </ScrollArea.Autosize>,
        searchResultsTarget,
    );
};

const Input = ({
    isLoader,
    hasSearchTerm,
    options,
    searchResultsTarget,
    combobox,
    handleChange,
    scope,
}: InputType) => {
    const dispatch = useAppDispatch();
    const { item_reference } = useAppSelector((state) => getItemFormState(state, scope));

    const description = item_reference.description;

    const handleClear = () => {
        if (item_reference.id) {
            dispatch(resetItemReference(scope));
            return;
        }

        dispatch(resetItemDescription(scope));
    };

    return (
        <>
            <Combobox.Target>
                <div>
                    <Tooltip
                        disabled={description?.length !== 0 ? false : true}
                        label={description}
                        multiline
                        w={400}
                        offset={{ mainAxis: 16, crossAxis: -75 }}
                    >
                        <TextInput
                            radius="lg"
                            label="Descrição do item"
                            placeholder="Digite a descrição do item"
                            leftSection={<IconFileText size={17} />}

                            rightSection={description ? (
                                <ActionIcon
                                    variant="transparent"
                                    onClick={handleClear}
                                    aria-label="Limpar descrição"
                                >
                                    <IconX size={15} />
                                </ActionIcon>
                            ) : undefined}
                            withAsterisk

                            value={description}
                            onChange={handleChange}

                            readOnly={Boolean(item_reference.id)}

                            // configurações do combobox
                            onFocus={() => combobox.openDropdown()}
                            onBlur={() => combobox.closeDropdown()}
                            onClick={() => combobox.openDropdown()}
                        />
                    </Tooltip>
                </div>
            </Combobox.Target>

            <SearchResults
                isLoader={isLoader}
                hasSearchTerm={hasSearchTerm}
                options={options}
                searchResultsTarget={searchResultsTarget}
            />
        </>
    )
}

export default Input;