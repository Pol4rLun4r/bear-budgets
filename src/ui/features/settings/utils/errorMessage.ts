const errorMessage = (error: unknown) =>
    error instanceof Error ? error.message : "Tente novamente.";

export default errorMessage;
