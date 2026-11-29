import type { ParsedTextItem } from "../utils/parseItemsText"

export const createNewReferenceValue = "new-reference"

export type ExistingReference = ItemReference & { id: number }

export interface ImportPreviewItem extends ParsedTextItem {
    candidates: ExistingReference[];
    selectedReferenceId: string | null;
}

export interface ImportLineError {
    line: number;
    message: string;
}

export interface ImportItemsAnalysis {
    items: ImportPreviewItem[];
    errors: ImportLineError[];
}

export interface ImportItemsState extends ImportItemsAnalysis {
    activeStep: "input" | "review";
    text: string;
    searchError: string | null;
    status: "idle" | "analyzing" | "failed";
    requestId?: string;
}
