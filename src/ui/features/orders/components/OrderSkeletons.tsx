import { Skeleton, Stack } from '@mantine/core';

import classes from '../OrdersPage.module.css';

export const OrderListSkeleton = ({ count = 5 }: { count?: number }) => (
    <div className={classes.listRows} role="status" aria-label="Carregando pedidos">
        {Array.from({ length: count }, (_, index) => (
            <div key={index} className={classes.listRow} aria-hidden="true">
                <Skeleton circle height={9} />
                <span className={classes.listOrderInfo}>
                    <span className={classes.listOrderHeading}>
                        <Skeleton width={44} height={18} radius="xl" />
                        <Skeleton height={14} style={{ flex: 1 }} />
                    </span>
                    <Skeleton width="58%" height={10} />
                </span>
                <span className={classes.listDelivery}>
                    <Skeleton width="72%" height={10} />
                    <Skeleton width="52%" height={12} />
                </span>
                <Skeleton width={88} height={25} radius="xl" />
                <Skeleton width={82} height={20} radius="xl" />
            </div>
        ))}
    </div>
);

export const OrderAttachmentsSkeleton = () => (
    <Stack gap="sm" role="status" aria-label="Carregando anexos">
        <Skeleton height={18} width="45%" />
        {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} height={54} radius="md" />
        ))}
    </Stack>
);
