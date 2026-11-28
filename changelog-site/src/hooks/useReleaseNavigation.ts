import { useEffect, useState } from "react";

import { releases } from "../data/releases";
import type { Release } from "../types/release";

interface ReleaseNavigationState {
    selectedVersion: string | null;
    isArchivePage: boolean;
}

const getNavigationState = (): ReleaseNavigationState => {
    const releasePathPrefix = `${import.meta.env.BASE_URL}changelogs/`;
    const pathname = window.location.pathname;
    const archivePath = releasePathPrefix.slice(0, -1);

    if (pathname.startsWith(releasePathPrefix)) {
        const selectedVersion = pathname.slice(releasePathPrefix.length).split("/")[0] || null;

        return {
            selectedVersion,
            isArchivePage: selectedVersion === null,
        };
    }

    return {
        selectedVersion: null,
        isArchivePage: pathname === archivePath,
    };
};

export const useReleaseNavigation = () => {
    const [navigationState, setNavigationState] = useState(getNavigationState);
    const { selectedVersion, isArchivePage } = navigationState;
    const selectedRelease = releases.find((release) => release.version === selectedVersion);

    useEffect(() => {
        const syncRoute = () => setNavigationState(getNavigationState());

        window.addEventListener("popstate", syncRoute);
        return () => window.removeEventListener("popstate", syncRoute);
    }, []);

    const openRelease = (release: Release) => {
        const releasePath = `${import.meta.env.BASE_URL}changelogs/${encodeURIComponent(release.version)}/`;
        window.history.pushState(null, "", `${releasePath}${window.location.search}`);
        setNavigationState({ selectedVersion: release.version, isArchivePage: false });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const openArchive = () => {
        const archivePath = `${import.meta.env.BASE_URL}changelogs/`;
        window.history.pushState(null, "", `${archivePath}${window.location.search}`);
        setNavigationState({ selectedVersion: null, isArchivePage: true });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const closeRelease = () => {
        window.history.pushState(null, "", `${import.meta.env.BASE_URL}${window.location.search}`);
        setNavigationState({ selectedVersion: null, isArchivePage: false });
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return { selectedRelease, selectedVersion, isArchivePage, openRelease, openArchive, closeRelease };
};
