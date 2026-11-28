import type { ReactNode } from "react";

import { Group, Input, Stack } from "@mantine/core";

import ValueModeToggle from "./ValueModeToggle";
import classes from "./ValueModeField.module.css";

type ValueMode = "currency" | "percentage";

interface ValueModeFieldProps {
    label: string;
    inputId: string;
    mode: ValueMode;
    ariaLabel: string;
    onModeChange: (value: ValueMode) => void;
    children: ReactNode;
}

const ValueModeField = ({
    label,
    inputId,
    mode,
    ariaLabel,
    onModeChange,
    children,
}: ValueModeFieldProps) => (
    <Stack gap={4} className={classes.field}>
        <Input.Label htmlFor={inputId}>{label}</Input.Label>
        <Group
            align="stretch"
            className={classes.control}
            gap={0}
            wrap="nowrap"
        >
            <ValueModeToggle
                ariaLabel={ariaLabel}
                value={mode}
                onChange={onModeChange}
            />
            <div className={classes.input}>{children}</div>
        </Group>
    </Stack>
);

export default ValueModeField;
