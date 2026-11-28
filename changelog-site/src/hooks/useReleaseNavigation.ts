import { useEffect, useState } from "react";

import { releases } from "../data/releases";
import type { Release } from "../types/release";

const getSelectedVersion = () => {
    const releasePathPrefix = `${import.meta.env.BASE_URL}changelogs/`;
    const pathname = window.location.pathname;

    if (pathname.startsWith(releasePathPrefix)) {
        return pathname.slice(releasePathPrefix.length).split("/")[0] || null;
    }

    return null;
};

export const useReleaseNavigation = () => {
    const [selectedVersion, setSelectedVersion] = useState(getSelectedVersion);
    const selectedRelease = releases.find((release) => release.version === selectedVersion);

    useEffect(() => {
        const syncVersion = () => setSelectedVersion(getSelectedVersion());

        window.addEventListener("popstate", syncVersion);
        return () => window.removeEventListener("popstate", syncVersion);
    }, []);

    const openRelease = (release: Release) => {
        const releasePath = `${import.meta.env.BASE_URL}changelogs/${encodeURIComponent(release.version)}/`;
        window.history.pushState(null, "", `${releasePath}${window.location.search}`);
        setSelectedVersion(release.version);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const closeRelease = () => {
        window.history.pushState(null, "", `${import.meta.env.BASE_URL}${window.location.search}`);
        setSelectedVersion(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return { selectedRelease, openRelease, closeRelease };
};
