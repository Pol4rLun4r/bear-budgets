// tipos das margens personalizadas do aplicativo

/** margem personalizada salva no aplicativo, identificada por um id. */
type CustomMargin = {
    id: string;
    name: string;
    percentage: number;
};

/** dados necessários para criar uma margem personalizada antes da geração do id. */
type NewCustomMargin = Omit<CustomMargin, "id">;
