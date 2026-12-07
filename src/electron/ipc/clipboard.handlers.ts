import electron from "electron";

import { ipcMainHandle } from "../utils/electron.js";

const clipboardHandlers = () => {
    ipcMainHandle("clipboard:write", ({ text, html }) => {
        electron.clipboard.write({
            text,
            ...(html === undefined ? {} : { html }),
        });
    });
};

export default clipboardHandlers;
