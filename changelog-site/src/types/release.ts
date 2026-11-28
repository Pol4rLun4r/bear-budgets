export interface Release {
    version: string;
    date: string;
    dateLabel: string;
    title: string;
    summary: string;
    content: string;
    isDraft?: boolean;
}
