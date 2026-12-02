import { useMemo, type ReactNode } from "react";

import { AreaChart, BarChart, DonutChart, LineChart } from "@mantine/charts";
import {
    Alert,
    Badge,
    Box,
    Button,
    Center,
    Group,
    Loader,
    Paper,
    SimpleGrid,
    Stack,
    Text,
    ThemeIcon,
    Title,
} from "@mantine/core";
import {
    IconChartBar,
    IconChartDonut,
    IconCoins,
    IconInfoCircle,
    IconReceipt,
    IconTrendingUp,
} from "@tabler/icons-react";

import { useAppSelector } from "@/app/reduxHooks";
import { useGetQuotationSummariesQuery } from "@/features/budget/budgetForm/store/quotation.api";

import classes from "./DashboardPage.module.css";
import {
    getQuotationDashboardMetrics,
    getQuotationDashboardMonths,
} from "./dashboardMetrics";

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
});

const SummaryCard = ({
    label,
    value,
    detail,
    icon,
    accent,
}: {
    label: string;
    value: string;
    detail: string;
    icon: ReactNode;
    accent: string;
}) => (
    <Paper className={classes.summaryCard} radius="lg" p="md">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Stack gap={6}>
                <Text className={classes.eyebrow}>{label}</Text>
                <Text className={classes.summaryValue}>{value}</Text>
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
    </Paper>
);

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

const DashboardPage = () => {
    const {
        data: quotations,
        error,
        isError,
        isLoading,
        refetch,
    } = useGetQuotationSummariesQuery({});
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const metrics = useMemo(
        () => getQuotationDashboardMetrics(quotations ?? [], aliases),
        [aliases, quotations],
    );
    const months = useMemo(
        () => getQuotationDashboardMonths(quotations ?? []),
        [quotations],
    );
    const errorMessage = error && "error" in error && typeof error.error === "string"
        ? error.error
        : "Ocorreu um erro desconhecido.";
    const approvedCount = metrics.statuses.find(({ value }) => value === 1)?.count ?? 0;
    const approvedPercentage = metrics.quotationCount > 0
        ? Math.round((approvedCount / metrics.quotationCount) * 100)
        : 0;
    const chartStatuses = metrics.statuses.filter(({ count }) => count > 0);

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
                    <Group className={classes.liveTag} gap={8}>
                        <span className={classes.liveDot} />
                        <Text size="xs">DADOS ATUALIZADOS</Text>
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
                    <Alert color="red" title="Não foi possível carregar os orçamentos" role="alert">
                        <Group justify="space-between" align="center" gap="sm">
                            <Text size="sm">{errorMessage}</Text>
                            <Button variant="light" onClick={() => void refetch()}>
                                Tentar novamente
                            </Button>
                        </Group>
                    </Alert>
                ) : isLoading ? (
                    <Center mih={320}>
                        <Loader aria-label="Carregando os dados do dashboard" color="blue" />
                    </Center>
                ) : (
                    <>
                        <SimpleGrid cols={{ base: 1, xs: 2, md: 3 }} spacing="sm">
                            <SummaryCard
                                label="Orçamentos"
                                value={metrics.quotationCount.toLocaleString("pt-BR")}
                                detail="Total cadastrado"
                                icon={<IconReceipt size={21} />}
                                accent="violet"
                            />
                            <SummaryCard
                                label="Valor em orçamentos"
                                value={brl.format(metrics.totalValue)}
                                detail="Soma dos valores atuais"
                                icon={<IconCoins size={21} />}
                                accent="grape"
                            />
                            <SummaryCard
                                label="Taxa de aprovação"
                                value={`${approvedPercentage}%`}
                                detail={`${approvedCount} ${approvedCount === 1 ? "aprovado" : "aprovados"}`}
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
                                        withGradient
                                        withDots={false}
                                        gridAxis="xy"
                                        tickLine="xy"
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
        </div>
    );
};

export default DashboardPage;
