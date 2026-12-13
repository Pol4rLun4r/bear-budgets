/* eslint-disable @typescript-eslint/no-explicit-any */
// mantine
import { Tooltip, CopyButton, Button } from "@mantine/core"
import { useHover } from "@mantine/hooks";

// icons
import { IconCheck, IconCopy } from "@tabler/icons-react";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { markFieldCopied } from "@/features/budget/budgetForm/store/copiedFields.slice";
import type { BudgetFormScope } from "@/features/budget/budgetForm/store/@rootReducer";

// style
import classes from './Row.module.css';

interface RowContentProps {
    label: any;
    value?: any;
    /** desabilitar botão de cópia */
    disableCopyButton?: boolean;
    /** copiar apenas números */
    onlyNumbers?: boolean;
    /** texto extra ao copiar o valor */
    extraText?: string;
    copyFeedbackField?: {
        scope: BudgetFormScope;
        itemId: string;
        fieldId: string;
    };
}

const RowContent = ({
    label,
    value,
    disableCopyButton,
    extraText,
    onlyNumbers,
    copyFeedbackField,
}: RowContentProps) => {
    const { hovered, ref } = useHover();
    const dispatch = useAppDispatch();
    const copyFeedbackEnabled = useAppSelector(
        (state) => state.settings.value?.interface.showCopiedFieldFeedback ?? false,
    );
    const trackedCopied = useAppSelector((state) => {
        if (!copyFeedbackField) return false;
        const { scope, itemId, fieldId } = copyFeedbackField;
        return state.budgetForm.copiedFields[scope][`${itemId}:${fieldId}`] === true;
    });

    const rowContentProps = {
        className: classes.row,
    }

    const iconsSize = 15

    // Normalizar o valor para exibição e cópia
    const normalizedLabel = value !== undefined && value !== null
        ? String(value)
        : label !== undefined && label !== null
            ? typeof label === 'string'
                ? label
                : String(label)
            : ''

    // Função para normalizar o valor, removendo caracteres não numéricos e tratando separadores decimais
    const normalizeOnlyNumbers = (value: string) => {
        const cleaned = value.replace(/[^0-9,.-]/g, '')
        if (!cleaned) return ''

        const lastComma = cleaned.lastIndexOf(',')
        const lastDot = cleaned.lastIndexOf('.')

        const hasDecimalSeparator = lastComma > lastDot
        const normalized = cleaned.replace(/\./g, '').replace(/,/g, '.')

        if (!hasDecimalSeparator) {
            return normalized.replace(/\./g, '')
        }

        const [integerPart, decimalPart] = normalized.split('.')
        return `${integerPart.replace(/\./g, '')},${decimalPart || '0'}`
    }

    // Valor a ser copiado, considerando o texto extra e a normalização
    const copyValue = extraText
        ? `${extraText} ${onlyNumbers ? normalizeOnlyNumbers(normalizedLabel) : normalizedLabel}`
        : onlyNumbers
            ? normalizeOnlyNumbers(normalizedLabel)
            : normalizedLabel

    const copyFeedbackActive = Boolean(copyFeedbackEnabled && copyFeedbackField);

    return (
        <Tooltip label={copyValue} withArrow multiline maw={'40%'}>
            <span ref={ref} {...rowContentProps}>
                {disableCopyButton ? (
                    label
                ) : copyFeedbackActive || hovered ? (
                    <CopyButton value={copyValue}>
                        {({ copied, copy }) => {
                            const showCopied = copyFeedbackActive ? trackedCopied : copied;
                            const handleCopy = () => {
                                copy();
                                if (copyFeedbackActive && copyFeedbackField) {
                                    dispatch(markFieldCopied(copyFeedbackField));
                                }
                            };

                            if (copyFeedbackActive) {
                                const handleValueKeyDown = (
                                    event: React.KeyboardEvent<HTMLSpanElement>,
                                ) => {
                                    if (event.key !== "Enter" && event.key !== " ") return;
                                    event.preventDefault();
                                    handleCopy();
                                };

                                return (
                                    <span className={classes.copyFeedback}>
                                        <IconCheck
                                            aria-hidden="true"
                                            className={`${classes.copyFeedbackIcon} ${trackedCopied ? classes.copyFeedbackIconVisible : ""}`}
                                            size={14}
                                        />
                                        <span
                                            className={classes.copyFeedbackLabel}
                                            role="button"
                                            tabIndex={0}
                                            aria-label="Copiar valor"
                                            onClick={handleCopy}
                                            onKeyDown={handleValueKeyDown}
                                        >
                                            {label}
                                        </span>
                                        {hovered && (
                                            <Button
                                                className={classes.copyAction}
                                                size="compact-xs"
                                                color="var(--mantine-primary-color-filled)"
                                                aria-label="Copiar valor"
                                                title="Clique para copiar"
                                                onClick={handleCopy}
                                            >
                                                <IconCopy size={iconsSize} />
                                            </Button>
                                        )}
                                    </span>
                                );
                            }

                            return (
                                hovered ? (
                                    <Button
                                        fullWidth
                                        size="compact-xs"
                                        color={showCopied ? 'teal' : 'var(--mantine-primary-color-filled)'}
                                        aria-label={showCopied ? "Campo copiado" : "Copiar valor"}
                                        onClick={handleCopy}
                                    >
                                        {showCopied ? <IconCheck size={iconsSize} /> : <IconCopy size={iconsSize} />}
                                    </Button>
                                ) : label
                            );
                        }}
                    </CopyButton>
                ) : label
                }
            </span>
        </Tooltip>
    )
}

export default RowContent