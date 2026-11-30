/** prompt personalizado para preparar itens antes da importação */
type CustomPromptScript = {
    id: string;
    title: string;
    color: string;
    prompt: string;
};

/** dados necessários para criar ou atualizar um prompt personalizado */
type NewCustomPromptScript = Omit<CustomPromptScript, "id">;
