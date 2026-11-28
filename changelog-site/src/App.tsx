import { Container, MantineProvider } from "@mantine/core";

import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { releases } from "./data/releases";
import { useReleaseNavigation } from "./hooks/useReleaseNavigation";
import { HomePage } from "./pages/HomePage";
import { ReleasePage } from "./pages/ReleasePage";
import { theme } from "./theme";

export const App = () => {
    const { selectedRelease, openRelease, closeRelease } = useReleaseNavigation();

    return (
        <MantineProvider forceColorScheme="dark" theme={theme}>
            <div className="site">
                <Container size="lg" className="site-container">
                    <SiteHeader onNavigateHome={closeRelease} />
                    {selectedRelease ? (
                        <ReleasePage release={selectedRelease} onBack={closeRelease} />
                    ) : (
                        <HomePage releases={releases} onOpenRelease={openRelease} />
                    )}
                    <SiteFooter />
                </Container>
            </div>
        </MantineProvider>
    );
};
