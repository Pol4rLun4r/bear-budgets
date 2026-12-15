import { afterEach, describe, expect, it, vi } from "vitest";

const { capturedOptions } = vi.hoisted(() => ({
    capturedOptions: { devTools: undefined as boolean | undefined },
}));

vi.mock("electron", () => {
    class MockBrowserWindow {
        webContents = {
            getZoomFactor: () => 1,
            setZoomFactor: vi.fn(),
            setWindowOpenHandler: vi.fn(),
            on: vi.fn(),
            session: { setSpellCheckerLanguages: vi.fn() },
        };

        constructor(options: { webPreferences?: { devTools?: boolean } }) {
            capturedOptions.devTools = options.webPreferences?.devTools;
        }

        isDestroyed = () => false;
        getContentSize = () => [1200, 800];
        maximize = vi.fn();
        on = vi.fn();
        loadURL = vi.fn();
        loadFile = vi.fn();
    }

    class MockMenu {
        append = vi.fn();
        popup = vi.fn();
    }

    return {
        app: {
            isPackaged: false,
            getAppPath: () => process.cwd(),
        },
        BrowserWindow: MockBrowserWindow,
        Menu: MockMenu,
        MenuItem: vi.fn(),
    };
});

import { createMainWindow } from "../../windows/mainWindow.js";

describe("main window", () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        capturedOptions.devTools = undefined;
    });

    it("enables DevTools in production", () => {
        vi.stubEnv("NODE_ENV", "production");

        createMainWindow();

        expect(capturedOptions.devTools).toBe(true);
    });
});
