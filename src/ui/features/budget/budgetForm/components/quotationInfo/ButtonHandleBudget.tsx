// mantine
import { Button, Group, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCircleCheck, IconDeviceFloppy, IconFilePlus } from "@tabler/icons-react";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import type { BudgetFormScope } from "../../store/@rootReducer";
import { selectCanSubmitBudget, selectBudgetQuotation } from "../../store/budgetForm.selectors";
import { submitBudget } from "../../store/submitBudget.thunk";

/** botão para lidar com a criação e edição de um orçamento */
const ButtonHandleBudget = ({
    scope,
    close,
    saveAndContinueIconOnly = false,
    saveIconOnly = false,
}: {
    close?: (value?: "saved") => void;
    scope: BudgetFormScope;
    saveAndContinueIconOnly?: boolean;
    saveIconOnly?: boolean;
}) => {
    const dispatch = useAppDispatch();
    const canSubmit = useAppSelector((state) => selectCanSubmitBudget(state, scope));
    const quotation = useAppSelector((state) => selectBudgetQuotation(state, scope));
    const isNewBudget = scope === "budget_form_create" && quotation.id === undefined;
    const isEditing = scope === "budget_form_edit";
    const isCreateScope = scope === "budget_form_create";

    const handleBudget = async (keepOpen: boolean) => {
        try {
            const { warnings, quotationId } = await dispatch(
                submitBudget({ scope, keepOpen }),
            ).unwrap();
            const savedMessage = isNewBudget
                ? "Orçamento criado com sucesso!"
                : "Orçamento editado com sucesso!";
            notifications.show({
                title: isNewBudget ? "Criado" : "Editado",
                message: [
                    ...(warnings.length > 0 ? warnings : [savedMessage]),
                    `ID do orçamento: ${quotationId}`,
                ].join("\n"),
                position: "bottom-right",
                color: warnings.length > 0 ? "yellow" : "teal",
            });

            if (scope === "budget_form_edit" && !keepOpen) {
                close?.("saved");
            }
        } catch (error) {
            notifications.show({
                title: "Algo deu errado!",
                message: typeof error === "string"
                    ? error
                    : "Ocorreu um erro desconhecido ao salvar o orçamento.",
                color: "pink",
                position: "bottom-right",
            });
        }
    };

    const saveAndContinueLabel = "Salvar e continuar";
    const saveAndContinueButton = (
        <Button
            variant="light"
            radius="lg"
            size="md"
            leftSection={saveAndContinueIconOnly ? undefined : <IconDeviceFloppy size={17} />}
            aria-label={saveAndContinueLabel}
            disabled={!canSubmit}
            onClick={() => void handleBudget(true)}
        >
            {saveAndContinueIconOnly
                ? <IconDeviceFloppy size={22} aria-hidden="true" />
                : saveAndContinueLabel}
        </Button>
    );

    const saveAndCloseButton = (
        <Button
            variant="gradient"
            radius="lg"
            size="md"
            w={isNewBudget && !saveIconOnly ? 190 : undefined}
            leftSection={saveIconOnly ? undefined : (
                isCreateScope
                    ? <IconFilePlus size={17} />
                    : isEditing
                        ? <IconCircleCheck size={17} />
                        : undefined
            )}
            aria-label={isNewBudget
                ? "Criar orçamento"
                : isEditing
                    ? "Salvar e fechar"
                    : "Salvar e Novo"}
            disabled={!canSubmit}
            onClick={() => void handleBudget(false)}
        >
            {saveIconOnly ? (
                isCreateScope
                    ? <IconFilePlus size={22} aria-hidden="true" />
                    : <IconCircleCheck size={22} aria-hidden="true" />
            ) : isNewBudget
                ? "Criar Orçamento"
                : isEditing
                    ? "Salvar e fechar"
                    : "Salvar e Novo"}
        </Button>
    );

    return (
        <Group gap="xs">
            {saveAndContinueIconOnly ? (
                <Tooltip label={saveAndContinueLabel} withArrow>{saveAndContinueButton}</Tooltip>
            ) : saveAndContinueButton}
            {isCreateScope ? (
                <Tooltip
                    label={saveIconOnly
                        ? isNewBudget
                            ? "Criar orçamento"
                            : "Salvar e Novo"
                        : "Salva este orçamento e limpa o formulário para começar outro."}
                    withArrow
                >
                    <span style={{ display: "inline-flex" }}>{saveAndCloseButton}</span>
                </Tooltip>
            ) : saveIconOnly ? (
                <Tooltip label={isEditing ? "Salvar e fechar" : "Salvar e Novo"} withArrow>
                    {saveAndCloseButton}
                </Tooltip>
            ) : saveAndCloseButton}
        </Group>
    );
};

export default ButtonHandleBudget;
