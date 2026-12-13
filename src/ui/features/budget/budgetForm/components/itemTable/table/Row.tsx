/* eslint-disable @typescript-eslint/no-non-null-asserted-optional-chain */
// mantine
import { ActionIcon, Table, TableTdProps } from "@mantine/core"
import { useRef } from "react"

// redux
import { ItemFormState } from "@/features/budget/itemForm/store/itemForm.slice";
import { selectItemDeliveryInfo } from "@/features/budget/budgetForm/store/budgetForm.selectors";

// DragAndDrop
import { useSortable } from "@dnd-kit/react/sortable";

// icons
import { IconGripVertical } from "@tabler/icons-react";

// utils
import calcAddItem from "@/utils/calcAddItem";
import { convertMarkupValue } from "@/utils/markupList";

// components
import RowContent from "@/shared/RowContent/RowContent";

// style
import classes from './Row.module.css';
import { useAppSelector } from "@/app/reduxHooks";
import type { BudgetFormScope } from "../../../store/@rootReducer";
import { budgetTableColumns } from "../budgetTableColumns";
import type { ReactNode } from "react";
import ItemTagControl from "./ItemTagControl";

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
})

interface RowProps {
    item: ItemFormState;
    scope: BudgetFormScope;
    index: number;
    visibleColumns: ReadonlySet<BudgetTableColumn>;
    tagEditingEnabled: boolean;
    readOnly: boolean;
    tag: ItemValueTag;
    onTagChange: (tag: ItemValueTag) => void;
}

const Row = ({
    item,
    scope,
    index,
    visibleColumns,
    tagEditingEnabled,
    readOnly,
    tag,
    onTagChange,
}: RowProps) => {
    const dragHandleRef = useRef<HTMLButtonElement>(null)
    const { ref } = useSortable({ id: item.temp_id, index, handle: dragHandleRef, disabled: readOnly })
    const tagColorClass: Record<ItemValueTag, string> = {
        0: "",
        1: classes.tagGreen,
        2: classes.tagYellow,
        3: classes.tagRed,
    };
    const tableTdProps: TableTdProps = {
        className: [
            classes.rowContainer,
            tagEditingEnabled ? tagColorClass[tag] : "",
            item.is_highlight ? classes.highlighted : "",
        ].filter(Boolean).join(" "),
        height: 40,
    }

    const values = item.item_values;

    const calcItem = calcAddItem(values);

    const unitValue = calcItem.finalUnitValue;
    const total = calcItem.totalWithAll;
    const renderCopyableValue = (
        fieldId: BudgetTableColumn,
        label: ReactNode,
        options: { onlyNumbers?: boolean; value?: string } = {},
    ) => (
        <RowContent
            {...options}
            label={label}
            copyFeedbackField={{ scope, itemId: item.temp_id, fieldId }}
        />
    );

    const baseDate = new Date();
    const { deliveryDateLabel, deliveryDate, hasDeliveryDate } = useAppSelector(
        (state) => selectItemDeliveryInfo(state, item.item_values as ItemValues, baseDate)
    );

    const columnContent: Record<BudgetTableColumn, () => ReactNode> = {
        description: () => renderCopyableValue("description", item.item_reference.description),
        brand: () => renderCopyableValue("brand", item.item_reference.brand_name),
        internalCode: () => renderCopyableValue("internalCode", item.item_reference.internal_code),
        unitPrice: () => renderCopyableValue("unitPrice", brl.format(unitValue), { onlyNumbers: true }),
        quantity: () => renderCopyableValue("quantity", item.item_values.quantity),
        totalWithAdditions: () => renderCopyableValue("totalWithAdditions", brl.format(total), { onlyNumbers: true }),
        shippingAndDelivery: () => renderCopyableValue(
            "shippingAndDelivery",
            deliveryDateLabel,
            { value: hasDeliveryDate ? deliveryDate : "" },
        ),
        markupPercentage: () => renderCopyableValue(
            "markupPercentage",
            `${convertMarkupValue(item.item_values.markup)}%`,
        ),
        totalWithoutAdditions: () => renderCopyableValue(
            "totalWithoutAdditions",
            brl.format(calcItem.totalWithoutTaxes),
        ),
        unitPriceWithoutAdditions: () => renderCopyableValue(
            "unitPriceWithoutAdditions",
            brl.format(calcItem.unitPriceWithoutAdditions),
            { onlyNumbers: true },
        ),
        unitMarkup: () => renderCopyableValue("unitMarkup", brl.format(calcItem.markupUnitValue)),
        totalMarkup: () => renderCopyableValue("totalMarkup", brl.format(calcItem.markupValue)),
        st: () => renderCopyableValue("st", brl.format(!item.item_values.st ? 0 : item.item_values.st)),
        ipiPercentage: () => renderCopyableValue("ipiPercentage", `${!item.item_values.ipi ? 0 : item.item_values.ipi}%`),
        ipiValue: () => renderCopyableValue("ipiValue", brl.format(calcItem.ipiValue)),
        purchaseShipping: () => renderCopyableValue(
            "purchaseShipping",
            brl.format(!item.item_values.purchase_shipping ? 0 : item.item_values.purchase_shipping),
        ),
        customerShipping: () => renderCopyableValue(
            "customerShipping",
            brl.format(!item.item_values.customer_shipping ? 0 : item.item_values.customer_shipping),
        ),
        extraValue: () => renderCopyableValue(
            "extraValue",
            brl.format(!item.item_values.extra_value ? 0 : item.item_values.extra_value),
        ),
        totalWithIpiAndSt: () => renderCopyableValue(
            "totalWithIpiAndSt",
            brl.format(calcItem.totalWithIPIandST),
        ),
    };

    return (
        <Table.Tr ref={ref} data-item-id={item.temp_id}>
                {tagEditingEnabled && (
                    <Table.Td {...tableTdProps}>
                        <div className={classes.tagColumn}>
                            <ItemTagControl
                                value={tag}
                                ariaLabel={`Etiqueta do item ${item.item_values?.position! + 1}`}
                                onClick={() => onTagChange(
                                    tag === 3 ? 0 : (tag + 1) as ItemValueTag,
                                )}
                            />
                        </div>
                    </Table.Td>
                )}
                <Table.Td {...tableTdProps}>
                    <div className={classes.itemPosition}>
                        <ActionIcon
                            ref={dragHandleRef}
                            className={classes.dragHandle}
                            size="sm"
                            variant="subtle"
                            color="gray"
                            aria-label="Arrastar para reordenar item"
                            title="Arrastar para reordenar item"
                        >
                            <IconGripVertical size={16} />
                        </ActionIcon>
                        <span>{item.item_values?.position! + 1}</span>
                    </div>
                </Table.Td>
                {budgetTableColumns
                    .filter(({ id }) => visibleColumns.has(id))
                    .map(({ id }) => (
                        <Table.Td key={id} {...tableTdProps}>{columnContent[id]()}</Table.Td>
                    ))}
        </Table.Tr>
    )
}

export default Row;