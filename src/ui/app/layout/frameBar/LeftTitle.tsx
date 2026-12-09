// style
import classes from './FrameBar.module.css';

// icons
import { IconSnowflake } from "@tabler/icons-react";

const LeftTitle = () => {
    return (
        <IconSnowflake className={classes.snowflake} aria-hidden="true" />
    )
};

export default LeftTitle