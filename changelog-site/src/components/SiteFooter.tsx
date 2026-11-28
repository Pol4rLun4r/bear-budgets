import { Anchor, Text } from "@mantine/core";

export const SiteFooter = () => (
    <footer className="site-footer">
        <Text size="xs" c="dimmed">
            Novidades do Bear Budgets
        </Text>
        <Anchor
            href="https://github.com/Pol4rLun4r/bear-budgets"
            target="_blank"
            rel="noreferrer"
            size="xs"
            c="dimmed"
            underline="hover"
        >
            Bear Budgets no GitHub
        </Anchor>
    </footer>
);
