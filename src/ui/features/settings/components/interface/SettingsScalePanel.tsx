import { Badge, Checkbox, Group, Slider, Stack, Text } from "@mantine/core";
import { IconZoomIn } from "@tabler/icons-react";
import SettingsGroup from "../SettingsGroup";

interface SettingsScalePanelProps {
    autoScale: boolean;
    scalePercent: number;
    onChange: (update: AppSettingsUpdate) => void;
}

const SettingsScalePanel = ({
    autoScale,
    scalePercent,
    onChange,
}: SettingsScalePanelProps) => (
    <SettingsGroup
        title="Escala do aplicativo"
        description="Ajuste o tamanho de textos, ícones e elementos da interface."
        icon={<IconZoomIn size={18} stroke={1.6} />}
    >
        <Stack gap="lg">
            <Group justify="space-between" align="flex-start" gap="md">
                <Text size="sm" c="dimmed">
                    A barra de título e a navegação lateral também acompanham a escala.
                </Text>
                <Badge size="lg" variant="light">
                    {autoScale ? "Automático" : `${scalePercent}%`}
                </Badge>
            </Group>
            <Checkbox
                label="Ajustar escala automaticamente"
                description="Em janelas de até 1280 × 670 px, a escala será reduzida para 80%. Nos demais tamanhos, será 100%."
                checked={autoScale}
                onChange={(event) => onChange({
                    interface: { autoScale: event.currentTarget.checked },
                })}
            />
            <Slider
                aria-label="Escala do aplicativo"
                thumbLabel="Escala do aplicativo"
                thumbValueText={(value) => `${value}%`}
                min={75}
                max={150}
                step={5}
                value={scalePercent}
                disabled={autoScale}
                label={(value) => `${value}%`}
                marks={[
                    { value: 75, label: "75%" },
                    { value: 100, label: "100%" },
                    { value: 125, label: "125%" },
                    { value: 150, label: "150%" },
                ]}
                onChange={(value) => onChange({
                    interface: { scalePercent: value },
                })}
            />
            <Text size="xs" c="dimmed">
                As alterações serão aplicadas ao salvar. 100% é o tamanho padrão.
            </Text>
        </Stack>
    </SettingsGroup>
);

export default SettingsScalePanel;
