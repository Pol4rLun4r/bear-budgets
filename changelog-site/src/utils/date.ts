export const formatReleaseMonth = (date: string) =>
    new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" })
        .format(new Date(`${date}T12:00:00`))
        .replace(".", "")
        .replace(/\s+de\s+/i, " ")
        .toUpperCase();
