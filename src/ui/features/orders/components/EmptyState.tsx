import { Text } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';

import classes from '../OrdersPage.module.css';

export const EmptyState = ({ query }: { query: string }) => (
    <div className={classes.emptyState}>
        <IconSearch size={24} />
        <Text fw={600}>{query ? 'Nenhum pedido encontrado' : 'Nenhum pedido por aqui'}</Text>
        <Text size="sm" c="dimmed">{query ? 'Tente outra busca ou ajuste o filtro de status.' : 'Crie um pedido para começar.'}</Text>
    </div>
);
