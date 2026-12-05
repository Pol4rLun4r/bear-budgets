// electron
import { app } from "electron";

// database
import type { Database } from "better-sqlite3";
import { logError } from "../utils/logError.js";

type GetDatabase = () => Database | undefined;

/** Configura o ciclo de vida do aplicativo */
export const setupAppLifeCycle = (getDB: GetDatabase) => {

    // garante que o banco de dados seja fechado corretamente quando o aplicativo for encerrado
    app.on("before-quit", () => {
        try {
            getDB()?.close();
        } catch {
            logError("Error closing database.");
        }
    });

    process.on("uncaughtException", () => {
        logError("Unhandled application exception; shutting down.");
        app.quit();
    });
    process.on("unhandledRejection", () => {
        logError("Unhandled application rejection; shutting down.");
        app.quit();
    });
}