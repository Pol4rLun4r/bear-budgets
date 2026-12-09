import { Combobox, Stack, Text } from "@mantine/core";
import { IconBarcode, IconHash } from "@tabler/icons-react";

import classes from "./ItemOption.module.css";

interface ItemOptionProps {
    item: ItemReference & { id: number };
}

const ItemOption = ({ item }: ItemOptionProps) => (
    <Combobox.Option value={String(item.id)} className={classes.option}>
        <Stack gap={4} className={classes.content}>
            <Text size="sm" fw={600} truncate="end" className={classes.description}>
                {item.description}
            </Text>
            <div className={classes.details}>
                <div className={classes.codeGroup}>
                    <IconHash size={14} className={classes.icon} />
                    <Stack gap={0} className={classes.codeText}>
                        <Text size="xs" fw={500} c="inherit" truncate="end">
                            Código interno
                        </Text>
                        <Text size="xs" truncate="end">
                            {item.internal_code || "Não informado"}
                        </Text>
                    </Stack>
                </div>
                <div className={classes.codeGroup}>
                    <IconBarcode size={14} className={classes.icon} />
                    <Stack gap={0} className={classes.codeText}>
                        <Text size="xs" fw={500} c="inherit" truncate="end">
                            Código do fabricante
                        </Text>
                        <Text size="xs" truncate="end">
                            {item.manufacturer_code || "Não informado"}
                        </Text>
                    </Stack>
                </div>
            </div>
        </Stack>
    </Combobox.Option>
);

export default ItemOption;
