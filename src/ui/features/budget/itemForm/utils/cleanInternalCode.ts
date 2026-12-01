export const cleanInternalCode = (value: string) => value.replace(/[^\p{L}\p{N}]/gu, "");
