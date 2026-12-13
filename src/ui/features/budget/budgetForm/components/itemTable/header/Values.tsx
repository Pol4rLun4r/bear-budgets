import { useCallback, useEffect, useRef } from "react";

// mantine
import { ActionIcon } from "@mantine/core";
import { Carousel } from "@mantine/carousel";
import { useElementSize } from "@mantine/hooks";
import type { EmblaCarouselType } from "embla-carousel";

// icons
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";

// components
import BudgetSummaryCard from "./BudgetSummaryCard";
import { createBudgetSummaryCards } from "./budgetSummaryCards";

// styles
import classes from "./Values.module.css";

// redux
import { BudgetFormScope } from "../../../store/@rootReducer";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { selectBudgetSummary } from "../../../store/budgetForm.selectors";
import { setAmount, setTotalValue } from "../../../store/quotationInfo.slice";

// utils
import { DEFAULT_BUDGET_SUMMARY_ORDER } from "../../../../../../../utils/budgetSummaryCards";

const CARD_WIDTH = 200;
const SLIDE_GAP = 10;
const CONTROL_WIDTH = 30;
const CONTROLS_GAP = 8;
const TEASER_WIDTH = 28;
const DEFAULT_SUMMARY_ORDER = new Map(
    DEFAULT_BUDGET_SUMMARY_ORDER.map((id, index) => [id, index]),
);

const Values = ({ scope }: { scope: BudgetFormScope }) => {
    const dispatch = useAppDispatch();
    const { ref, width } = useElementSize<HTMLDivElement>();
    const emblaApi = useRef<EmblaCarouselType | null>(null);
    const setEmblaApi = useCallback((api: EmblaCarouselType) => {
        emblaApi.current = api;
    }, []);

    const {
        totalBudget,
        totalCost,
        totalMarkup,
        totalWithTaxes,
        totalDiscounts,
        totalMarginAfterDiscount,
        itemCount,
        showMargin,
        showTaxes,
        showDiscount,
        showMarginAfterDiscount,
    } = useAppSelector((state) => selectBudgetSummary(state, scope));
    const savedSummaryOrder = useAppSelector(
        (state) => state.settings.value?.interface.budgetSummaryOrder
            ?? DEFAULT_BUDGET_SUMMARY_ORDER,
    );

    useEffect(() => {
        dispatch(setTotalValue({ scope, data: totalBudget }));
        dispatch(setAmount({ scope, data: itemCount }));
    }, [dispatch, itemCount, scope, totalBudget]);

    const allSummaries = createBudgetSummaryCards({
        totalBudget,
        totalCost,
        totalMarkup,
        totalWithTaxes,
        totalDiscounts,
        totalMarginAfterDiscount,
        showMargin,
        showTaxes,
        showDiscount,
        showMarginAfterDiscount,
    });
    const summaries = allSummaries
        .filter(({ visible }) => visible)
        .sort((first, second) =>
            savedSummaryOrder.indexOf(first.id) - savedSummaryOrder.indexOf(second.id)
            || (DEFAULT_SUMMARY_ORDER.get(first.id) ?? 0)
                - (DEFAULT_SUMMARY_ORDER.get(second.id) ?? 0),
        );

    const fullCarouselWidth = summaries.length * CARD_WIDTH + (summaries.length - 1) * SLIDE_GAP;
    const controlsSpace = CONTROL_WIDTH * 2 + CONTROLS_GAP * 2;
    const hasOverflow =
        summaries.length > 1 && width < fullCarouselWidth + controlsSpace;
    const availableSlideWidth = Math.max(
        0,
        width - (hasOverflow ? controlsSpace : 0),
    );
    const slideSize = Math.max(1, Math.min(CARD_WIDTH, availableSlideWidth));
    const visibleSlides = Math.min(
        summaries.length,
        availableSlideWidth < CARD_WIDTH
            ? 1
            : Math.max(1, Math.floor((availableSlideWidth + SLIDE_GAP) / (CARD_WIDTH + SLIDE_GAP))),
    );
    const fullVisibleWidth = visibleSlides * slideSize + (visibleSlides - 1) * SLIDE_GAP;
    const teaserWidth = visibleSlides < summaries.length
        ? Math.min(TEASER_WIDTH, availableSlideWidth - fullVisibleWidth)
        : 0;
    const hasTeaser = teaserWidth > 0;
    const carouselWidth = fullVisibleWidth + teaserWidth;

    return (
        <div
            ref={ref}
            className={classes.container}
            role="region"
            aria-label="Resumo do orçamento"
        >
            <div className={classes.carouselRow}>
                {hasOverflow && (
                    <ActionIcon
                        variant="default"
                        size={CONTROL_WIDTH}
                        aria-label="Ver cards anteriores"
                        onClick={() => emblaApi.current?.scrollPrev()}
                    >
                        <IconChevronLeft size={14} />
                    </ActionIcon>
                )}
                <Carousel
                    classNames={{
                        root: [
                            classes.carousel,
                            hasTeaser ? classes.carouselWithTeaser : undefined,
                        ].filter(Boolean).join(" "),
                    }}
                    style={{ width: carouselWidth }}
                    height={80}
                    slideSize={`${slideSize}px`}
                    slideGap={SLIDE_GAP}
                    withControls={false}
                    emblaOptions={{ align: "start", loop: true }}
                    getEmblaApi={setEmblaApi}
                >
                    {summaries.map((card) => (
                        <Carousel.Slide key={card.id} className={classes.carouselSlide}>
                            <BudgetSummaryCard card={card} />
                        </Carousel.Slide>
                    ))}
                </Carousel>
                {hasOverflow && (
                    <ActionIcon
                        variant="default"
                        size={CONTROL_WIDTH}
                        aria-label="Ver próximos cards"
                        onClick={() => emblaApi.current?.scrollNext()}
                    >
                        <IconChevronRight size={14} />
                    </ActionIcon>
                )}
            </div>
        </div>
    );
};

export default Values;
