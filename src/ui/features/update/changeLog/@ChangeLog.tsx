import { Group, Title } from "@mantine/core";
import { IconNews } from "@tabler/icons-react";

import useCustomModal from "@/hooks/useCustomModal";
import { SidebarPage } from "@/app/layout/sideBar/components/SidebarPage";
import classes from "./ChangeLog.module.css";
import { ChangeLogModalContent } from "./components/ChangeLogModalContent";
import { useChangeLogState } from "./useChangeLogState";

export const ChangeLog = () => {
    const { isUnread, version, loadError, markAsRead } = useChangeLogState();

    const { modal, handlers } = useCustomModal({
        title: (
            <Group gap="xs">
                <IconNews />
                <Title order={3}>Novidades</Title>
            </Group>
        ),
        size: "min(94vw, 1100px)",
        className: classes.modal,
        children: <ChangeLogModalContent version={version} loadError={loadError} />,
    });

    const handleOpen = () => {
        handlers.open();
        void markAsRead();
    };

    return (
        <>
            <SidebarPage
                icon={IconNews}
                label="Novidades"
                tooltip={isUnread ? "Há novidades desta atualização para conferir." : undefined}
                highlighted={isUnread ?? false}
                onClick={handleOpen}
            />
            {modal}
        </>
    );
};
