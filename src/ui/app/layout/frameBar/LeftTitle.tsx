// mantine
import { Group } from "@mantine/core"

// style
import classes from './FrameBar.module.css';

// icons
import { IconSnowflake } from "@tabler/icons-react";

const LeftTitle = () => {
    return (
        <Group gap={1} style={{ justifySelf: 'center' }}>
            <IconSnowflake className={classes.snowflake} />
            <div>Bear Budgets</div>
        </Group>
    )
};

export default LeftTitle