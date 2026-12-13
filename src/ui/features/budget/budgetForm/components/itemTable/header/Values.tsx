import { useCallback, useEffect, useRef } from "react";

// mantine
import { ActionIcon, CopyButton, Group, Paper, Stack, Text, ThemeIcon, Tooltip } from "@mantine/core";
import { Carousel } from "@mantine/carousel";
import { useElementSize } from "@mantine/hooks";
import type { EmblaCarouselType } from "embla-carousel";

// icons
import {
    IconChevronLeft,
    IconChevronRight,
    IconCoins,
    IconExclamationCircle,
    IconPercentage,
    IconReceiptTax,
    IconShoppingBag,
    IconTag,
    IconTrendingUp,
} from "@tabler/icons-react";

// styles
import classes from "./Values.module.css";

// redux
import { BudgetFormScope } from "../../../store/@rootReducer";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { selectBudgetSummary } from "../../../store/budgetForm.selectors";
import { setAmount, setTotalValue } from "../../../store/quotationInfo.slice";

// utils
import formatNumberForClipboard from "@/utils/formatNumberForClipboard";

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

const CARD_WIDTH = 200;
const SLIDE_GAP = 10;
const CONTROL_WIDTH = 30;
const CONTROLS_GAP = 8;
const TEASER_WIDTH = 28;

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

    useEffect(() => {
        dispatch(setTotalValue({ scope, data: totalBudget }));
        dispatch(setAmount({ scope, data: itemCount }));
    }, [dispatch, itemCount, scope, totalBudget]);

    const summaries = [
        {
            label: "Total completo",
            explanation: "Soma do total completo de cada item, mais o frete do orçamento. Em cada item, os fretes de compra e de envio podem ser somados antes ou depois da margem; quando configurados antes, entram na base da margem após os impostos.",
            value: totalBudget,
            icon: IconCoins,
            highlight: true,
        },
        ...(Math.round(totalBudget * 100) !== Math.round(totalCost * 100) ? [{
            label: "Total de custo",
            explanation: "Soma da quantidade multiplicada pelo preço unitário de cada item, mais o frete de compra de cada item. Não inclui impostos, margem, valores extras, frete de envio cobrado do cliente, frete do orçamento ou descontos.",
            value: totalCost,
            icon: IconShoppingBag,
            accent: "cost" as const,
        }] : []),
        ...(showMargin ? [{
            label: "Valor da margem",
            explanation: "Soma dos valores acrescentados pela margem em cada item. A base considera, além do total com impostos, os fretes de compra e/ou de envio configurados antes da margem; os configurados depois não recebem margem.",
            value: totalMarkup,
            icon: IconPercentage,
            prefix: "+",
            highlight: true,
            accent: "margin" as const,
        }] : []),
        ...(showTaxes ? [{
            label: "Total com impostos",
            explanation: "Soma do total sem impostos com IPI e ST de cada item. Os fretes não compõem os impostos: após IPI e ST, cada um pode entrar na base da margem ou ser somado depois dela, conforme a opção do item.",
            value: totalWithTaxes,
            icon: IconReceiptTax,
        }] : []),
        ...(showDiscount ? [{
            label: "Total de descontos",
            explanation: "Soma dos descontos aplicados a todos os itens do orçamento.",
            value: totalDiscounts,
            icon: IconTag,
            accent: "discount" as const,
        }] : []),
        ...(showMarginAfterDiscount ? [{
            label: "Margem c/ desconto",
            explanation: "Soma da margem de cada item após subtrair o desconto aplicado. A base utilizada pode incluir os fretes de compra e/ou de envio configurados antes da margem em cada item.",
            value: totalMarginAfterDiscount,
            icon: IconTrendingUp,
            accent: "marginAfterDiscount" as const,
        }] : []),
    ];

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
                    {summaries.map(({ label, explanation, value, icon: SummaryIcon, prefix, highlight, accent }) => {
                        const clipboardValue = formatNumberForClipboard(value);

                        return (
                            <Carousel.Slide key={label} className={classes.carouselSlide}>
                                <CopyButton value={clipboardValue ?? ""} timeout={1500}>
                                    {({ copied, copy }) => (
                                        <Tooltip
                                            label={clipboardValue ? (copied ? "Valor copiado" : "Copiar valor") : ""}
                                            position="top"
                                            withArrow
                                            withinPortal
                                        >
                                            <Paper
                                                withBorder
                                                radius="lg"
                                                p="sm"
                                                mih={72}
                                                style={{ display: "flex", alignItems: "center" }}
                                                className={[
                                                    clipboardValue ? classes.copyableCard : undefined,
                                                    accent === "discount"
                                                        ? classes.discountTotal
                                                        : accent === "marginAfterDiscount"
                                                            ? classes.marginAfterDiscountTotal
                                                        : accent === "margin"
                                                            ? classes.marginTotal
                                                        : accent === "cost"
                                                            ? classes.costTotal
                                                            : highlight ? classes.totalComplete : undefined,
                                                ].filter(Boolean).join(" ")}
                                                onClick={clipboardValue ? copy : undefined}
                                                onKeyDown={(event) => {
                                                    if (!clipboardValue || event.target !== event.currentTarget) return;
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        copy();
                                                    }
                                                }}
                                                role={clipboardValue ? "button" : undefined}
                                                tabIndex={clipboardValue ? 0 : undefined}
                                                aria-label={
                                                    clipboardValue
                                                        ? copied
                                                            ? `${label}: valor copiado`
                                                            : `Copiar valor de ${label}`
                                                        : undefined
                                                }
                                            >
                                                <Stack gap={2}>
                                                    <Group gap={2} wrap="nowrap" align="center">
                                                        <ThemeIcon
                                                            size={18}
                                                            radius="xl"
                                                            variant="light"
                                                            color={
                                                                accent === "discount"
                                                                    ? "red"
                                                                    : accent === "marginAfterDiscount"
                                                                        ? "yellow"
                                                                    : accent === "margin"
                                                                        ? "green"
                                                                        : accent === "cost"
                                                                            ? "blue"
                                                                        : highlight ? "violet" : "gray"
                                                            }
                                                        >
                                                            <SummaryIcon size={12} stroke={1.8} />
                                                        </ThemeIcon>
                                                        <Text
                                                            size="xs"
                                                            fw={600}
                                                            c="dimmed"
                                                            style={{
                                                                flex: 1,
                                                                minWidth: 0,
                                                                fontSize: "var(--mantine-font-size-xs)",
                                                            }}
                                                        >
                                                            {label}
                                                        </Text>
                                                        <Tooltip
                                                            label={explanation}
                                                            position="right"
                                                            withArrow
                                                            withinPortal
                                                            multiline
                                                            maw={280}
                                                            events={{ hover: true, focus: true, touch: false }}
                                                        >
                                                            <ActionIcon
                                                                variant="subtle"
                                                                color="gray"
                                                                size="xs"
                                                                style={{ flexShrink: 0 }}
                                                                aria-label={`Como é calculado: ${label}`}
                                                                onClick={(event) => event.stopPropagation()}
                                                            >
                                                                <IconExclamationCircle size={13} />
                                                            </ActionIcon>
                                                        </Tooltip>
                                                    </Group>
                                                    <Text
                                                        size="sm"
                                                        fw={700}
                                                        style={{
                                                            overflowWrap: "anywhere",
                                                            fontSize: "calc(var(--mantine-font-size-sm) * 1.05)",
                                                        }}
                                                    >
                                                        {prefix ? `${prefix} ${brl.format(value)}` : brl.format(value)}
                                                    </Text>
                                                </Stack>
                                            </Paper>
                                        </Tooltip>
                                    )}
                                </CopyButton>
                            </Carousel.Slide>
                        );
                    })}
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
