import { ActionIcon, Tooltip } from "@mantine/core";
import { IconCurrencyReal, IconPercentage } from "@tabler/icons-react";
import modalClasses from "../../../../ItemFormModal.module.css";

type ValueMode = "currency" | "percentage";

interface ValueModeToggleProps {
    value: ValueMode;
    onChange: (value: ValueMode) => void;
    ariaLabel: string;
}

const ValueModeToggle = ({
    value,
    onChange,
    ariaLabel,
}: ValueModeToggleProps) => {
    const nextValue = value === "currency" ? "percentage" : "currency";
    const nextLabel = nextValue === "percentage" ? "porcentagem" : "reais";

    return (
        <Tooltip label={`${ariaLabel}: alterar para ${nextLabel}`} withArrow>
            <ActionIcon
                type="button"
                aria-label={`${ariaLabel}: alterar para ${nextLabel}`}
                variant="light"
                color="violet"
                radius="lg"
                size="input-sm"
                className={modalClasses.proportionalActionIcon}
                onClick={() => onChange(nextValue)}
                style={{
                    borderTopRightRadius: 0,
                    borderBottomRightRadius: 0,
                    flexShrink: 0,
                }}
            >
                {value === "percentage"
                    ? <IconPercentage size={18} />
                    : <IconCurrencyReal size={18} />}
            </ActionIcon>
        </Tooltip>
    );
};

export default ValueModeToggle;
