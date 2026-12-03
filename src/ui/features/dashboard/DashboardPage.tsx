import { useEffect, useMemo, useState, type ReactNode } from "react";

import { AreaChart, BarChart, DonutChart, LineChart } from "@mantine/charts";
import {
    Alert,
    Badge,
    Box,
    Button,
    Group,
    Modal,
    Paper,
    Select,
    SimpleGrid,
    Skeleton,
    Stack,
    Text,
    ThemeIcon,
    Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
    IconCalendar,
    IconChartBar,
    IconChartDonut,
    IconCoins,
    IconInfoCircle,
    IconReceipt,
    IconSettings,
    IconTrendingUp,
} from "@tabler/icons-react";

import { useAppSelector } from "@/app/reduxHooks";
import { getQuotationStatusOption, quotationStatusOptions } from "@/features/budget/quotationStatus";
import { useGetQuotationDashboardMetricsQuery } from "@/features/budget/budgetForm/store/quotation.api";

import classes from "./DashboardPage.module.css";
import {
    getQuotationDashboardDays,
    getQuotationDashboardMetrics,
    getQuotationDashboardMonths,
} from "./dashboardMetrics";

const APPROVAL_STATUS_STORAGE_KEY = "bear-budgets.dashboard.approval-status";

const getCurrentMonth = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const monthLabelFormatter = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
});

const compactNumber = new Intl.NumberFormat("pt-BR", {
    notation: "compact",
    maximumFractionDigits: 1,
});

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
});

const isQuotationStatus = (value: number): value is QuotationStatus =>
    Number.isInteger(value) && value >= 0 && value <= 5;

const useCountUp = (target: number) => {
    const [value, setValue] = useState(0);

    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            const frame = window.requestAnimationFrame(() => setValue(target));
            return () => window.cancelAnimationFrame(frame);
        }

        let frame = 0;
        let startedAt: number | undefined;
        let lastStep = -1;
        const duration = 850;

        const animate = (timestamp: number) => {
            startedAt ??= timestamp;
            const progress = Math.min((timestamp - startedAt) / duration, 1);
            const easedProgress = 1 - (1 - progress) ** 3;
            const step = Math.floor(progress * 30);
            if (step !== lastStep || progress === 1) {
                lastStep = step;
                setValue(target * easedProgress);
            }

            if (progress < 1) {
                frame = window.requestAnimationFrame(animate);
            }
        };

        frame = window.requestAnimationFrame(animate);
        return () => window.cancelAnimationFrame(frame);
    }, [target]);

    return value;
};

const SummaryCard = ({
    label,
    target,
    format,
    detail,
    icon,
    accent,
    control,
}: {
    label: string;
    target: number;
    format: (value: number) => string;
    detail: string;
    icon: ReactNode;
    accent: string;
    control?: ReactNode;
}) => {
    const count = useCountUp(target);

    return (
        <Paper className={classes.summaryCard} radius="lg" p="md">
            <Stack gap={6} className={classes.summaryDetails}>
                <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                    <Text className={classes.eyebrow}>{label}</Text>
                    {control}
                </Group>
                <Group justify="space-between" align="center" wrap="nowrap">
                    <Stack gap={4}>
                        <Text className={classes.summaryValue}>{format(count)}</Text>
                        <Text className={classes.summaryDetail}>{detail}</Text>
                    </Stack>
                    <ThemeIcon
                        size={42}
                        radius="md"
                        variant="light"
                        color={accent}
                        className={classes.summaryIcon}
                    >
                        {icon}
                    </ThemeIcon>
                </Group>
            </Stack>
        </Paper>
    );
};

const ChartPanel = ({
    title,
    description,
    icon,
    children,
    className,
}: {
    title: string;
    description: string;
    icon: ReactNode;
    children: ReactNode;
    className?: string;
}) => (
    <Paper className={`${classes.chartPanel} ${className ?? ""}`} radius="lg" p="md">
        <Group align="flex-start" gap="sm" mb="md">
            <ThemeIcon className={classes.panelIcon} size={34} radius="sm" variant="light">
                {icon}
            </ThemeIcon>
            <Stack gap={2}>
                <Title order={4} className={classes.panelTitle}>{title}</Title>
                <Text size="xs" className={classes.panelDescription}>{description}</Text>
            </Stack>
        </Group>
        <div className={classes.chart}>{children}</div>
    </Paper>
);

const DashboardSkeleton = ({ animate }: { animate: boolean }) => (
    <Stack gap="sm" role="status" aria-label="Carregando os dados do dashboard">
        <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="sm">
            {Array.from({ length: 3 }, (_, index) => (
                <Skeleton key={index} height={116} radius="lg" animate={animate} />
            ))}
        </SimpleGrid>
        <div className={classes.chartGrid}>
            {Array.from({ length: 4 }, (_, index) => (
                <Skeleton
                    key={index}
                    className={classes.skeletonPanel}
                    radius="lg"
                    animate={animate}
                />
            ))}
        </div>
    </Stack>
);

const DashboardPage = () => {
    const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
    const {
        data: dashboard,
        error,
        isError,
        isLoading,
        refetch,
    } = useGetQuotationDashboardMetricsQuery(selectedMonth, {
        refetchOnMountOrArgChange: true,
    });
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const [settingsOpened, settingsHandlers] = useDisclosure(false);
    const [approvalStatus, setApprovalStatus] = useState<QuotationStatus>(() => {
        const storedStatus = window.localStorage.getItem(APPROVAL_STATUS_STORAGE_KEY);
        const status = storedStatus === null ? 1 : Number(storedStatus);
        return isQuotationStatus(status) ? status : 1;
    });
    const metrics = useMemo(
        () => getQuotationDashboardMetrics(dashboard, aliases),
        [aliases, dashboard],
    );
    const months = useMemo(
        () => getQuotationDashboardMonths(dashboard?.months),
        [dashboard?.months],
    );
    const days = useMemo(
        () => getQuotationDashboardDays(dashboard?.daily),
        [dashboard?.daily],
    );
    const errorMessage = error && "error" in error && typeof error.error === "string"
        ? error.error
        : "Ocorreu um erro desconhecido.";
    const approvalOption = getQuotationStatusOption(approvalStatus, aliases);
    const approvedCount = metrics.statuses.find(({ value }) => value === approvalStatus)?.count ?? 0;
    const approvedPercentage = metrics.quotationCount > 0
        ? Math.round((approvedCount / metrics.quotationCount) * 100)
        : 0;
    const chartStatuses = metrics.statuses.filter(({ count }) => count > 0);
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const selectedMonthDate = new Date(
        Date.UTC(Number(selectedMonth.slice(0, 4)), Number(selectedMonth.slice(5, 7)) - 1, 1),
    );
    const selectedMonthLabel = monthLabelFormatter.format(selectedMonthDate);
    const monthTotal = dashboard?.months.find(({ month }) => month === selectedMonth);

    useEffect(() => {
        window.localStorage.setItem(APPROVAL_STATUS_STORAGE_KEY, String(approvalStatus));
    }, [approvalStatus]);

    const statusOptions = Object.values(quotationStatusOptions).map(({ value }) => {
        const option = getQuotationStatusOption(value, aliases);
        return { value: String(value), label: option.label };
    });
    const firstMonth = dashboard?.months.find(({ month }) => month <= getCurrentMonth())?.month ??
        getCurrentMonth();
    const [firstYear, firstMonthNumber] = firstMonth.split("-").map(Number);
    const [currentYear, currentMonthNumber] = getCurrentMonth().split("-").map(Number);
    const monthOptions: { value: string; label: string }[] = [];

    for (
        let date = new Date(Date.UTC(currentYear, currentMonthNumber - 1, 1));
        date >= new Date(Date.UTC(firstYear, firstMonthNumber - 1, 1));
        date.setUTCMonth(date.getUTCMonth() - 1)
    ) {
        const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
        monthOptions.push({
            value: month,
            label: monthLabelFormatter.format(date),
        });
    }

    return (
        <div className={classes.dashboard}>
            <Stack gap="lg" className={classes.content}>
                <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
                    <Stack gap={5}>
                        <Group gap="xs">
                            <Title order={2} className={classes.pageTitle}>Visão geral</Title>
                            <Badge className={classes.previewBadge} variant="light">PRÉVIA</Badge>
                        </Group>
                        <Text className={classes.pageSubtitle}>
                            Acompanhe o panorama e a evolução dos seus orçamentos.
                        </Text>
                    </Stack>
                    <Group gap="sm">
                        <Group className={classes.liveTag} gap={8}>
                            <span className={classes.liveDot} />
                            <Text size="xs">DADOS ATUALIZADOS</Text>
                        </Group>
                        <Button
                            variant="light"
                            leftSection={<IconSettings size={17} />}
                            onClick={settingsHandlers.open}
                        >
                            Configurar
                        </Button>
                    </Group>
                </Group>

                <Alert
                    className={classes.previewAlert}
                    icon={<IconInfoCircle size={17} />}
                    title="Painel experimental"
                >
                    Os indicadores refletem os orçamentos cadastrados e não alteram seus dados.
                </Alert>

                {isError ? (
                    <Alert color="red" title="Não foi possível carregar os dados do dashboard" role="alert">
                        <Group justify="space-between" align="center" gap="sm">
                            <Text size="sm">{errorMessage}</Text>
                            <Button variant="light" onClick={() => void refetch()}>
                                Tentar novamente
                            </Button>
                        </Group>
                    </Alert>
                ) : isLoading ? (
                    <DashboardSkeleton animate={!prefersReducedMotion} />
                ) : (
                    <>
                        <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="sm">
                            <SummaryCard
                                label="Orçamentos"
                                target={metrics.quotationCount}
                                format={(value) => Math.round(value).toLocaleString("pt-BR")}
                                detail="Total cadastrado"
                                icon={<IconReceipt size={21} />}
                                accent="violet"
                            />
                            <SummaryCard
                                label="Valor no mês"
                                target={monthTotal?.totalValue ?? 0}
                                format={(value) => brl.format(value)}
                                detail={`Total em ${selectedMonthLabel}`}
                                icon={<IconCoins size={21} />}
                                accent="grape"
                                control={(
                                    <Select
                                        aria-label="Filtrar valor e atividade por mês"
                                        className={classes.monthSelect}
                                        data={monthOptions}
                                        value={selectedMonth}
                                        onChange={(month) => {
                                            if (month) setSelectedMonth(month);
                                        }}
                                        allowDeselect={false}
                                        searchable
                                        size="xs"
                                    />
                                )}
                            />
                            <SummaryCard
                                label="Taxa de aprovação"
                                target={approvedPercentage}
                                format={(value) => `${Math.round(value)}%`}
                                detail={`${approvedCount} no status ${approvalOption.label}`}
                                icon={<IconTrendingUp size={21} />}
                                accent="violet"
                            />
                        </SimpleGrid>

                        {metrics.quotationCount === 0 ? (
                            <Alert className={classes.emptyAlert} title="Ainda não há orçamentos">
                                Crie um orçamento para começar a visualizar os gráficos por status.
                            </Alert>
                        ) : (
                            <div className={classes.chartGrid}>
                                <ChartPanel
                                    className={classes.trendPanel}
                                    title="Evolução do valor"
                                    description="Valor total dos orçamentos por mês de criação."
                                    icon={<IconTrendingUp size={18} />}
                                >
                                    <AreaChart
                                        h={216}
                                        data={months}
                                        dataKey="label"
                                        series={[{
                                            name: "totalValue",
                                            label: "Valor",
                                            color: "violet.6",
                                        }]}
                                        curveType="natural"
                                        areaProps={{
                                            isAnimationActive: !prefersReducedMotion,
                                            animationDuration: 700,
                                            animationEasing: "ease-out",
                                        }}
                                        yAxisProps={{
                                            width: 64,
                                            tickFormatter: (value: number) => compactNumber.format(value),
                                            tickMargin: 8,
                                        }}
                                        valueFormatter={(value) => brl.format(value)}
                                        classNames={{ root: classes.chartRoot }}
                                    />
                                </ChartPanel>

                                <ChartPanel
                                    className={classes.trendPanel}
                                    title="Orçamentos por mês"
                                    description="Quantidade de orçamentos criados."
                                    icon={<IconChartBar size={18} />}
                                >
                                    <LineChart
                                        h={216}
                                        data={months}
                                        dataKey="label"
                                        series={[{
                                            name: "quotationCount",
                                            label: "Orçamentos",
                                            color: "grape.5",
                                        }]}
                                        curveType="natural"
                                        strokeWidth={3}
                                        withDots
                                        gridAxis="xy"
                                        tickLine="xy"
                                        lineProps={{
                                            isAnimationActive: !prefersReducedMotion,
                                            animationDuration: 700,
                                            animationEasing: "ease-out",
                                        }}
                                        valueFormatter={(value) => value.toLocaleString("pt-BR")}
                                        classNames={{ root: classes.chartRoot }}
                                    />
                                </ChartPanel>

                                <ChartPanel
                                    className={classes.trendPanel}
                                    title={`Orçamentos em ${selectedMonthLabel}`}
                                    description="Quantidade criada em cada dia do mês selecionado."
                                    icon={<IconCalendar size={18} />}
                                >
                                    <BarChart
                                        h={216}
                                        data={days}
                                        dataKey="label"
                                        series={[{
                                            name: "quotationCount",
                                            label: "Orçamentos",
                                            color: "teal.6",
                                        }]}
                                        gridAxis="y"
                                        tickLine="y"
                                        barProps={{
                                            isAnimationActive: !prefersReducedMotion,
                                            animationDuration: 650,
                                            animationEasing: "ease-out",
                                        }}
                                        xAxisProps={{
                                            interval: 2,
                                            tickFormatter: (value: string) => value.slice(0, 2),
                                        }}
                                        valueFormatter={(value) => value.toLocaleString("pt-BR")}
                                        classNames={{ root: classes.chartRoot }}
                                    />
                                </ChartPanel>

                                <ChartPanel
                                    className={classes.valuePanel}
                                    title="Valor por status"
                                    description="Distribuição do valor total conforme o status atual."
                                    icon={<IconCoins size={18} />}
                                >
                                    <BarChart
                                        h={272}
                                        data={metrics.statuses.map(({ label, totalValue }) => ({
                                            status: label,
                                            totalValue,
                                        }))}
                                        dataKey="status"
                                        series={[{
                                            name: "totalValue",
                                            label: "Valor total",
                                            color: "violet.6",
                                        }]}
                                        barProps={{
                                            isAnimationActive: !prefersReducedMotion,
                                            animationDuration: 650,
                                            animationEasing: "ease-out",
                                        }}
                                        yAxisProps={{
                                            width: 64,
                                            tickFormatter: (value: number) => compactNumber.format(value),
                                            tickMargin: 8,
                                        }}
                                        valueFormatter={(value) => brl.format(value)}
                                        gridAxis="y"
                                        tickLine="y"
                                        classNames={{ root: classes.chartRoot }}
                                    />
                                </ChartPanel>

                                <ChartPanel
                                    className={classes.distributionPanel}
                                    title="Status dos orçamentos"
                                    description="Quantidade de orçamentos em cada etapa."
                                    icon={<IconChartDonut size={18} />}
                                >
                                    <Group
                                        className={classes.donutLayout}
                                        justify="center"
                                        align="center"
                                        gap="sm"
                                        wrap="wrap"
                                    >
                                        <DonutChart
                                            data={chartStatuses.map(({ label, count, color }) => ({
                                                name: label,
                                                value: count,
                                                color,
                                            }))}
                                            size={190}
                                            thickness={24}
                                            chartLabel={metrics.quotationCount}
                                            tooltipDataSource="segment"
                                            pieProps={{
                                                isAnimationActive: !prefersReducedMotion,
                                                animationDuration: 700,
                                                animationEasing: "ease-out",
                                            }}
                                            valueFormatter={(value) => value.toLocaleString("pt-BR")}
                                            classNames={{ root: classes.donutRoot }}
                                        />
                                        <Stack
                                            className={classes.donutLegend}
                                            gap="xs"
                                            role="list"
                                            aria-label="Orçamentos por status"
                                        >
                                            {chartStatuses.map(({ value, label, count, color }) => (
                                                <Group
                                                    key={value}
                                                    className={classes.legendItem}
                                                    gap="xs"
                                                    wrap="nowrap"
                                                    role="listitem"
                                                >
                                                    <Box
                                                        className={classes.legendDot}
                                                        style={{
                                                            backgroundColor: `var(--mantine-color-${color.replace(".", "-")})`,
                                                        }}
                                                    />
                                                    <Text size="xs" truncate>{label}</Text>
                                                    <Text size="xs" c="dimmed" fw={600} ml="auto">
                                                        {count}
                                                    </Text>
                                                </Group>
                                            ))}
                                        </Stack>
                                    </Group>
                                </ChartPanel>
                            </div>
                        )}
                    </>
                )}
            </Stack>

            <Modal
                opened={settingsOpened}
                onClose={settingsHandlers.close}
                title="Configurações do dashboard"
                centered
                size="sm"
            >
                <Stack>
                    <Text size="sm" c="dimmed">
                        Escolha qual status representa um orçamento aprovado para calcular a taxa.
                    </Text>
                    <Select
                        label="Status considerado aprovado"
                        data={statusOptions}
                        value={String(approvalStatus)}
                        onChange={(value) => {
                            if (value === null) return;
                            const nextStatus = Number(value);
                            if (isQuotationStatus(nextStatus)) setApprovalStatus(nextStatus);
                        }}
                    />
                    <Group justify="flex-end">
                        <Button onClick={settingsHandlers.close}>Concluir</Button>
                    </Group>
                </Stack>
            </Modal>
        </div>
    );
};

export default DashboardPage;
