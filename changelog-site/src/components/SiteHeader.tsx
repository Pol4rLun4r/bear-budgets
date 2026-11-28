import { Anchor, Image } from "@mantine/core";

interface SiteHeaderProps {
    onNavigateHome: () => void;
}

export const SiteHeader = ({ onNavigateHome }: SiteHeaderProps) => (
    <header className="site-header">
        <Anchor
            className="brand"
            href={import.meta.env.BASE_URL}
            aria-label="Bear Budgets — início"
            underline="never"
            onClick={(event) => {
                event.preventDefault();
                onNavigateHome();
            }}
        >
            <Image
                src={`${import.meta.env.BASE_URL}bear-budgets-icon.png`}
                alt=""
                className="brand-icon"
            />
            <span>Bear Budgets</span>
        </Anchor>

        <Anchor
            className="header-link"
            href={import.meta.env.BASE_URL}
            underline="never"
            onClick={(event) => {
                event.preventDefault();
                onNavigateHome();
            }}
        >
            Novidades
        </Anchor>
    </header>
);
