// mantine
import { Button, Group } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconFilePlus } from "@tabler/icons-react";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import type { BudgetFormScope } from "../../store/@rootReducer";
import { selectCanSubmitBudget, selectBudgetQuotation } from "../../store/budgetForm.selectors";
import { submitBudget } from "../../store/submitBudget.thunk";

/** botão para lidar com a criação e edição de um orçamento */
const ButtonHandleBudget = ({
    scope,
    close,
}: {
    close?: (value?: "saved") => void;
    scope: BudgetFormScope;
}) => {
    const dispatch = useAppDispatch();
    const canSubmit = useAppSelector((state) => selectCanSubmitBudget(state, scope));
    const quotation = useAppSelector((state) => selectBudgetQuotation(state, scope));
    const isNewBudget = scope === "budget_form_create" && quotation.id === undefined;

    const handleBudget = async (keepOpen: boolean) => {
        try {
            const warnings = await dispatch(submitBudget({ scope, keepOpen })).unwrap();
            notifications.show({
                title: isNewBudget ? "Criado" : "Editado",
                message: warnings.length > 0
                    ? warnings.join("\n")
                    : isNewBudget
                        ? "Orçamento criado com sucesso!"
                        : "Orçamento editado com sucesso!",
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

    return (
        <Group gap="xs">
            <Button
                variant="light"
                radius="lg"
                size="md"
                disabled={!canSubmit}
                onClick={() => void handleBudget(true)}
            >
                Salvar e continuar
            </Button>
            <Button
                variant="gradient"
                radius="lg"
                size="md"
                w={isNewBudget ? 190 : undefined}
                leftSection={isNewBudget ? <IconFilePlus size={17} /> : undefined}
                disabled={!canSubmit}
                onClick={() => void handleBudget(false)}
            >
                {isNewBudget ? "Criar Orçamento" : "Salvar alterações"}
            </Button>
        </Group>
    );
};

export default ButtonHandleBudget;
