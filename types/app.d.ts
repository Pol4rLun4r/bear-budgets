// tipos globais dos estados de atualização e novidades do aplicativo

/** versão do aplicativo, definida no momento da compilação */
declare const __APP_VERSION__: string;

/** estado das novidades do aplicativo */
type ChangeLogState = {
    version: string;
    unread: boolean;
};

/** status da atualização do aplicativo */
type AppUpdateStatus =
    | "idle"
    | "unsupported"
    | "checking"
    | "not-available"
    | "available"
    | "downloading"
    | "downloaded"
    | "preparing"
    | "installing"
    | "finalizing"
    | "error";

/** estado da atualização do aplicativo */
type AppUpdateState = {
    status: AppUpdateStatus;
    version?: string;
    percent?: number;
    error?: string;
    automatic?: boolean;
};
