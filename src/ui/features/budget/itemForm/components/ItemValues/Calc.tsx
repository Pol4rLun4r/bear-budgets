// mantine
import { SimpleGrid, Stack, Text } from "@mantine/core";

// components
import CalculationCard from "./Calc/CalculationCard";
import DeliveryEstimateCard from "./Calc/DeliveryEstimateCard";

// redux
import { useAppSelector } from "@/app/reduxHooks";
import { getItemFormCalculationSummary } from "../../store/itemForm.selectors";

// utils
import { differenceInCalendarDays, getDeliveryDate } from "@/utils/boardingUtils";

// styles
import classes from "./Calc/Calc.module.css";

// types
import type { ItemFormScope } from "../../store/itemForm.slice";

type CalcLayout = "grid" | "primary" | "details";

const Calc = ({
    scope,
    layout = "grid",
}: {
    scope: ItemFormScope;
    layout?: CalcLayout;
}) => {
    const {
        visibleCalculations,
        primaryCalculations,
        detailCalculations,
        showDeliveryEstimate,
        boardingDays,
        deliveryDays,
    } = useAppSelector((state) => getItemFormCalculationSummary(state, scope));

    const displayedCalculations =
        layout === "primary"
            ? primaryCalculations
            : layout === "details"
                ? detailCalculations
                : visibleCalculations;

    const baseDate = new Date();
    const totalDeliveryDays = differenceInCalendarDays(
        baseDate,
        getDeliveryDate(baseDate, boardingDays, deliveryDays),
    );

    const title = {
        grid: "Resumo do cálculo",
        primary: "Resumo principal",
        details: "Detalhamento do cálculo",
    }[layout];

    return (
        <Stack gap="sm">
            <Text
                size="sm"
                fw={700}
                className={
                    layout === "primary"
                        ? classes.primaryTitle
                        : layout === "details"
                            ? classes.detailsTitle
                            : undefined
                }
            >
                {title}
            </Text>
            {layout === "grid" ? (
                <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="sm">
                    {visibleCalculations.map((calculation) => (
                        <CalculationCard key={calculation.label} calculation={calculation} />
                    ))}
                    {showDeliveryEstimate && <DeliveryEstimateCard days={totalDeliveryDays} />}
                </SimpleGrid>
            ) : (
                <Stack gap="xs">
                    {displayedCalculations.map((calculation) => (
                        <CalculationCard
                            key={calculation.label}
                            calculation={calculation}
                            compact
                        />
                    ))}
                    {layout === "details" && showDeliveryEstimate && (
                        <DeliveryEstimateCard days={totalDeliveryDays} compact />
                    )}
                </Stack>
            )}
        </Stack>
    );
};

export default Calc;
