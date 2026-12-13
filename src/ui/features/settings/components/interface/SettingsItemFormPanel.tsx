import ItemFormSettingsCard from "../ItemFormSettingsCard";
import {
    itemReferenceSimpleFields,
    itemReferenceRequiredFields,
    itemValuesSimpleFields,
    itemValuesRequiredFields,
} from "../../itemFormSettings.data";

type SettingsItemFormPanelProps = {
    view: "defaults" | "fields";
    settings: AppSettings["interface"]["itemForm"];
    onChange: (update: AppSettingsUpdate) => void;
};

const updateVisibleFields = <T extends ItemReferenceVisibleField | ItemValuesVisibleField>(
    fields: T[],
    field: T,
    enabled: boolean,
) => enabled
    ? [...fields, field]
    : fields.filter((currentField) => currentField !== field);

const SettingsItemFormPanel = ({
    view,
    settings,
    onChange,
}: SettingsItemFormPanelProps) => {
    const referenceSettings = settings.itemReference;
    const valuesSettings = settings.itemValues;

    return (
        <>
            <ItemFormSettingsCard
                view={view}
                title="Dados de referência"
                description={view === "defaults"
                    ? "Defina como a identificação do item será preenchida ao criar um novo formulário."
                    : "Escolha quais informações do item aparecem no modo simples."}
                requiredFields={itemReferenceRequiredFields}
                defaultSimpleMode={referenceSettings.defaultSimpleMode}
                visibleFields={referenceSettings.simpleModeVisibleFields}
                fields={itemReferenceSimpleFields}
                onDefaultSimpleModeChange={(enabled) => onChange({
                    interface: {
                        itemForm: {
                            itemReference: { defaultSimpleMode: enabled },
                        },
                    },
                })}
                additionalOption={view === "fields" ? {
                    label: "Limpar código interno automaticamente",
                    description: "Remove hífens, espaços e pontuação enquanto você digita.",
                    checked: referenceSettings.cleanInternalCodeOnInput,
                    onChange: (enabled) => onChange({
                        interface: {
                            itemForm: {
                                itemReference: {
                                    cleanInternalCodeOnInput: enabled,
                                },
                            },
                        },
                    }),
                } : undefined}
                onVisibleFieldsChange={(field, enabled) => onChange({
                    interface: {
                        itemForm: {
                            itemReference: {
                                simpleModeVisibleFields: updateVisibleFields(
                                    referenceSettings.simpleModeVisibleFields,
                                    field,
                                    enabled,
                                ),
                            },
                        },
                    },
                })}
            />
            <ItemFormSettingsCard
                view={view}
                title="Valores do item"
                description={view === "defaults"
                    ? "Defina os valores iniciais para preços, quantidades, impostos e custos adicionais."
                    : "Escolha quais valores aparecem no modo simples."}
                requiredFields={itemValuesRequiredFields}
                defaultSimpleMode={valuesSettings.defaultSimpleMode}
                visibleFields={valuesSettings.simpleModeVisibleFields}
                fields={itemValuesSimpleFields}
                defaultValues={view === "defaults" ? {
                    markup: valuesSettings.defaultMarkup,
                    boarding: valuesSettings.defaultBoarding,
                    boardingMode: valuesSettings.defaultBoardingMode,
                    delivery: valuesSettings.defaultDelivery,
                    purchaseShippingBeforeMarkup:
                        valuesSettings.defaultPurchaseShippingBeforeMarkup,
                    customerShippingBeforeMarkup:
                        valuesSettings.defaultCustomerShippingBeforeMarkup,
                } : undefined}
                onDefaultSimpleModeChange={(enabled) => onChange({
                    interface: {
                        itemForm: {
                            itemValues: { defaultSimpleMode: enabled },
                        },
                    },
                })}
                onVisibleFieldsChange={(field, enabled) => onChange({
                    interface: {
                        itemForm: {
                            itemValues: {
                                simpleModeVisibleFields: updateVisibleFields(
                                    valuesSettings.simpleModeVisibleFields,
                                    field,
                                    enabled,
                                ),
                            },
                        },
                    },
                })}
                onDefaultValuesChange={view === "defaults"
                    ? (itemValuesUpdate) => onChange({
                        interface: {
                            itemForm: { itemValues: itemValuesUpdate },
                        },
                    })
                    : undefined}
            />
        </>
    );
};

export default SettingsItemFormPanel;
