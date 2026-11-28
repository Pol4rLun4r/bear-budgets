import { Container, MantineProvider } from "@mantine/core";

import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { releases } from "./data/releases";
import { useReleaseNavigation } from "./hooks/useReleaseNavigation";
import { HomePage } from "./pages/HomePage";
import { AllReleasesPage } from "./pages/AllReleasesPage";
import { UnavailableReleasePage } from "./pages/UnavailableReleasePage";
import { ReleasePage } from "./pages/ReleasePage";
import { theme } from "./theme";

export const App = () => {
    const {
        selectedRelease,
        selectedVersion,
        isArchivePage,
        openRelease,
        openArchive,
        closeRelease,
    } = useReleaseNavigation();
    const isEmbedded = new URLSearchParams(window.location.search).get("embed") === "1";

    return (
        <MantineProvider forceColorScheme="dark" theme={theme}>
            <div className={isEmbedded ? "site site-embedded" : "site"}>
                <Container size="lg" className="site-container">
                    {!isEmbedded && <SiteHeader onNavigateHome={closeRelease} />}
                    {selectedRelease ? (
                        <ReleasePage release={selectedRelease} onBack={closeRelease} />
                    ) : selectedVersion ? (
                        <UnavailableReleasePage version={selectedVersion} />
                    ) : isArchivePage ? (
                        <AllReleasesPage
                            releases={releases}
                            onOpenRelease={openRelease}
                            onBack={closeRelease}
                        />
                    ) : (
                        <HomePage
                            releases={releases}
                            onOpenRelease={openRelease}
                            onOpenArchive={openArchive}
                        />
                    )}
                    {!isEmbedded && <SiteFooter />}
                </Container>
            </div>
        </MantineProvider>
    );
};
