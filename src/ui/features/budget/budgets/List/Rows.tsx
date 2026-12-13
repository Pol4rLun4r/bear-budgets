import { memo } from "react";
import type { ReactElement } from "react";

// mantine
import {
  Badge,
  CopyButton,
  Loader,
  Table,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { IconCheck, IconCopy } from "@tabler/icons-react";

// components
import DateTimeDisplay from "@/shared/DateTimeDisplay";
import { getQuotationStatusOption } from "../../quotationStatus";
import { useAppSelector } from "@/app/reduxHooks";
import LinkedOrdersButton from "./LinkedOrdersButton";

// styles
import classes from "./Items.module.css";

interface RowsType {
  budgets: Quotation[],
  seeBudget: (quotationId: Quotation['id']) => ReactElement,
  openBudget: (quotationId: Quotation['id']) => void,
  linkedOrdersByQuotation: Record<number, Order[]>,
  linkedOrdersLoading: boolean,
}

const Rows = ({
  budgets,
  seeBudget,
  openBudget,
  linkedOrdersByQuotation,
  linkedOrdersLoading,
}: RowsType) => {
  const aliases = useAppSelector((state) => state.quotationStatusAliases.value);

  // converte valores numéricos para formatação da moeda brasileira ($ Real)
  const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  })

  return (
    budgets.map((budget) => {
      const status = getQuotationStatusOption(budget.status, aliases);

      return (
        <Table.Tr
          key={budget.id}
          data-budget-id={budget.id}
          h={"4rem"}
          tabIndex={0}
          aria-label={`Abrir orçamento ${budget.id}`}
          className={classes.budgetRow}
          onClick={() => openBudget(budget.id)}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget) return;
            if (event.key !== "Enter" && event.key !== " ") return;

            event.preventDefault();
            openBudget(budget.id);
          }}
        >
          <Table.Td align="center">{seeBudget(budget.id)}</Table.Td>
          <Table.Td>
            <CopyButton value={String(budget.id)} timeout={1200}>
              {({ copied, copy }) => (
                <Tooltip
                  label={copied ? "ID copiado" : "Clique para copiar o ID"}
                  withArrow
                  withinPortal
                >
                  <UnstyledButton
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      copy();
                    }}
                    aria-label={copied
                      ? "ID do orçamento copiado"
                      : `Copiar ID do orçamento ${budget.id}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      color: copied
                        ? "var(--mantine-color-teal-6)"
                        : "var(--mantine-color-text)",
                      cursor: "pointer",
                    }}
                  >
                    <Text component="span" c="inherit">
                      {budget.id}
                    </Text>
                    {copied
                      ? <IconCheck size={14} aria-hidden="true" />
                      : <IconCopy size={14} aria-hidden="true" />}
                  </UnstyledButton>
                </Tooltip>
              )}
            </CopyButton>
          </Table.Td>
          <Table.Td>
            {linkedOrdersLoading ? (
              <Loader size={14} color="teal" aria-label="Carregando pedidos vinculados" />
            ) : budget.id === undefined ? null : (
              <LinkedOrdersButton orders={linkedOrdersByQuotation[budget.id] ?? []} />
            )}
          </Table.Td>
          <Table.Td>
            <Badge color={status.color} variant="light" radius="sm">
              {status.label}
            </Badge>
          </Table.Td>
          <Table.Td>
            <Tooltip
              label={<span style={{ whiteSpace: "pre-wrap" }}>{budget.notes ?? ""}</span>}
              multiline
              w={320}
              disabled={!budget.notes}
            >
              <span className={classes.note}>{budget.notes}</span>
            </Tooltip>
          </Table.Td>
          <Table.Td>{brl.format(budget.total_value)}</Table.Td>
          <Table.Td>{budget.amount}</Table.Td>
          <Table.Td><DateTimeDisplay value={budget.created_at} /></Table.Td>
          <Table.Td><DateTimeDisplay value={budget.updated_at} /></Table.Td>
        </Table.Tr>
      );
    })
  );
};

export default memo(Rows);
