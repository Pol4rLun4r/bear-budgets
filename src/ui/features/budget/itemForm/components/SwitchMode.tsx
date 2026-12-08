// mantine
import { Group, Switch, Text } from "@mantine/core"

// styles
import classes from "../ItemFormModal.module.css"

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import {
    setSwitchOffItemReference,
    setSwitchOffItemValues,
    setSwitchOnItemReference,
    setSwitchOnItemValues,
    type SwitchProps,
} from "../store/switch.slice"

interface InterfaceSwitchModeProps {
    mode: SwitchProps
}

const SwitchMode = ({ mode }: InterfaceSwitchModeProps) => {
    const dispatch = useAppDispatch();
    const switchMode = useAppSelector((state) => state.itemForm.switch[mode].mode);

    const handleSwitch = (switchValue: boolean) => {
        if (mode === "item_values") {
            if (!switchValue) {
                return dispatch(setSwitchOffItemValues())
            }
            return dispatch(setSwitchOnItemValues())
        }

        if (!switchValue) {
            return dispatch(setSwitchOffItemReference())
        }
        return dispatch(setSwitchOnItemReference())
    }

    return (
        <Group gap="xs" wrap="nowrap">
            <Text className={classes.switchText} size="xs">Modo simples</Text>
            <Switch
                size="sm"
                onLabel="On"
                offLabel="Off"
                radius="lg"
                checked={switchMode}
                onChange={(event) => handleSwitch(event.currentTarget.checked)}
            />
        </Group>
    )
}

export default SwitchMode