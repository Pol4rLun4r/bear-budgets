// mantine
import { Group } from "@mantine/core"

// components
import Buttons from "./Buttons";
import Values from "./Values";

// redux
import { BudgetFormScope } from "../../../store/@rootReducer";

interface HeaderProps {
    scope: BudgetFormScope;
    tagEditingEnabled: boolean;
    onTagEditingChange: (enabled: boolean) => void;
    readOnly?: boolean;
}

const Header = ({ scope, tagEditingEnabled, onTagEditingChange, readOnly = false }: HeaderProps) => {
    return (
        <Group
            justify="space-between"
            w={'100%'}
            align="center"
            p="md"
            wrap="wrap"
        >
            <Values scope={scope} />
            <Buttons
                scope={scope}
                tagEditingEnabled={tagEditingEnabled}
                onTagEditingChange={onTagEditingChange}
                readOnly={readOnly}
            />
        </Group>
    )
}

export default Header; 