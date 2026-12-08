/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ReactNode } from 'react';

// mantine
import { Tooltip, UnstyledButton } from '@mantine/core';

// styles
import classes from '../Sidebar.module.css';

import { useAppSelector } from '@/app/reduxHooks';

// icons
import { IconPencilPlus } from '@tabler/icons-react';

interface TabsProps {
    icon: typeof IconPencilPlus;
    label: string;
    active?: boolean;
    onClick?: () => void;
    tooltip?: ReactNode;
    iconContent?: ReactNode;
    disabled?: boolean;
    highlighted?: boolean;
    success?: boolean;
    ref?: any
}

export const SidebarPage = ({
    icon: Icon,
    label,
    active,
    onClick,
    tooltip,
    iconContent,
    disabled,
    highlighted,
    success,
    ref
}: TabsProps) => {
    const showSidebarItemNames = useAppSelector(
        (state) => state.settings.value?.appearance.showSidebarItemNames ?? true,
    );

    return (
        <div ref={ref}>
            <Tooltip
                label={tooltip ?? label}
                position='right'
                transitionProps={{ duration: 0 }}
            >
                <UnstyledButton
                    className={classes.tab}
                    onClick={disabled ? undefined : onClick}
                    data-active={active || undefined}
                    data-highlighted={highlighted || undefined}
                    data-success={success || undefined}
                    data-collapsed="true"
                    data-show-labels={showSidebarItemNames}
                    aria-label={label}
                    aria-disabled={disabled || undefined}
                >
                    <div className={classes.iconContainer} data-collapsed="true">
                        {iconContent ?? <Icon size={22} stroke={1.5} className={classes.icon} />}
                    </div>
                    {showSidebarItemNames && (
                        <span className={classes.label} data-collapsed="true">
                            {label}
                        </span>
                    )}
                </UnstyledButton>
            </Tooltip>
        </div>
    )
};