import path from "path";
import { app } from "electron";

// utils
import { isDev, isTest, isTestDatabase } from "./env.js";

/** função para obter a pasta de dados do aplicativo */
export const getAppDataDirectoryPath = () =>
    path.join(app.getPath("documents"), "bear-budgets-folder");

/** função para obter o caminho do arquivo de preload */
export const getPreloadPath = () => {
    const name = path.join("dist-electron", "preload.cjs");
    const resolved = app.isPackaged
        ? path.resolve(process.resourcesPath, name)
        : path.resolve(app.getAppPath(), name);
    return path.normalize(resolved);
};

/** função para obter o caminho do arquivo de UI */
export function getUIPath() {
    return path.normalize(
        path.resolve(app.getAppPath(), "dist-react", "index.html"),
    );
}

/** função para obter o caminho dos assets */
export function getAssetPath() {
    return path.normalize(
        path.resolve(app.getAppPath(), isDev() ? "." : "..", "src", "assets"),
    );
}

/** função para obter o caminho do banco de dados */
export const getDBPath = () => {
    if (isDev()) return ":memory:"

    if (isTest()) return ":memory:"

    if(isTestDatabase()) return path.join(getAppDataDirectoryPath(), "bear-budgets-test-database.db");

    return path.join(getAppDataDirectoryPath(), "bear-budgets.db");
}

/** função para obter o caminho do arquivo de configurações */
export const getSettingsPath = (dbPath = getDBPath()) => {
    const directory = dbPath === ":memory:"
        ? getAppDataDirectoryPath()
        : path.dirname(dbPath);

    return path.join(directory, "bear-budgets-settings.json");
};

/** função para obter o caminho do arquivo de margens personalizadas */
export const getMarginsPath = (dbPath = getDBPath()) =>
    path.join(path.dirname(getSettingsPath(dbPath)), "bear-budgets-margins.json");

/** função para obter o caminho das condições de pagamento personalizadas */
export const getPaymentConditionsPath = (dbPath = getDBPath()) =>
    path.join(path.dirname(getSettingsPath(dbPath)), "bear-budgets-payment-conditions.json");

/** função para obter o caminho das configurações de e-mail dos pedidos */
export const getOrderEmailSettingsPath = (dbPath = getDBPath()) =>
    path.join(path.dirname(getSettingsPath(dbPath)), "bear-budgets-order-email.json");

/** função para obter o caminho dos apelidos dos status de orçamento */
export const getQuotationStatusAliasesPath = (dbPath = getDBPath()) =>
    path.join(path.dirname(getSettingsPath(dbPath)), "bear-budgets-status-aliases.json");

/** função para obter o caminho dos prompts personalizados */
export const getPromptScriptsPath = (dbPath = getDBPath()) =>
    path.join(path.dirname(getSettingsPath(dbPath)), "bear-budgets-prompt-scripts.json");