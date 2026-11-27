// lê e grava o arquivo de configurações, incluindo gravação atômica e tratamento de erros */

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/** verifica com segurança se um erro contém um código específico do sistema de arquivos */
export const isErrorWithCode = (error: unknown, code: string): boolean =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code;

/** lê o conteúdo textual do arquivo de configurações */
export const readSettingsFile = (filePath: string): Promise<string> =>
    readFile(filePath, "utf8");

/** persiste as configurações por substituição atômica e remove temporários em caso de falha */
export const persistSettings = async (filePath: string, settings: AppSettings): Promise<void> => {
    await mkdir(path.dirname(filePath), { recursive: true });

    const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporaryPath, `${JSON.stringify(settings, null, 2)}\n`, {
            encoding: "utf8",
            flag: "wx",
        });
        await rename(temporaryPath, filePath);
    } catch (error) {
        try {
            await unlink(temporaryPath);
        } catch (cleanupError) {
            if (!isErrorWithCode(cleanupError, "ENOENT")) {
                console.error("Failed to remove temporary settings file:", cleanupError);
            }
        }
        throw error;
    }
};
