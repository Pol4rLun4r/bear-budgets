import { useEffect, useState } from "react";

import { releases } from "../data/releases";
import type { Release } from "../types/release";

const getSelectedVersion = () => new URLSearchParams(window.location.search).get("versao");

export const useReleaseNavigation = () => {
    const [selectedVersion, setSelectedVersion] = useState(getSelectedVersion);
    const selectedRelease = releases.find((release) => release.version === selectedVersion);

    useEffect(() => {
        const syncVersion = () => setSelectedVersion(getSelectedVersion());

        window.addEventListener("popstate", syncVersion);
        return () => window.removeEventListener("popstate", syncVersion);
    }, []);

    const openRelease = (release: Release) => {
        window.history.pushState(null, "", `?versao=${release.version}`);
        setSelectedVersion(release.version);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const closeRelease = () => {
        window.history.pushState(null, "", window.location.pathname);
        setSelectedVersion(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return { selectedRelease, openRelease, closeRelease };
};
