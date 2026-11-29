// mantine
import { Divider, Paper, SimpleGrid, Stack } from "@mantine/core"

// components
import Description from "./Description"
import InternalCode from "./InternalCode"
import ManufacturerCode from "./ManufacturerCode"
import NCM from "./NCM"
import Brand from "./Brand"
import Notes from "./Notes"

const Inputs = () => {
    return (
        <Paper withBorder radius="lg" p="md">
            <Stack>
                <Description />
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                    <InternalCode />
                    <ManufacturerCode />
                    <Brand />
                    <NCM />
                </SimpleGrid>
                <Divider />
                <Notes />
            </Stack>
        </Paper>
    )
}

export default Inputs