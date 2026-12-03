export const randomInteger = (minimum: number, maximum: number): number =>
    Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;

export const randomMoney = (minimum: number, maximum: number): number =>
    Number((randomInteger(minimum * 100, maximum * 100) / 100).toFixed(2));

export const randomOptionalMoney = (probability: number, maximum: number): number | undefined =>
    Math.random() < probability ? randomMoney(1, maximum) : undefined;

export const randomDateInPast = (days: number): string => {
    const secondsInRange = days * 24 * 60 * 60;
    const date = new Date(Date.now() - randomInteger(0, secondsInRange - 1) * 1000);
    const pad = (value: number) => String(value).padStart(2, "0");

    return [
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
        `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`,
    ].join(" ");
};

export const randomItem = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
        throw new Error("Não é possível selecionar um valor de uma lista vazia.");
    }

    return items[randomInteger(0, items.length - 1)]!;
};

export const shuffle = <T>(items: readonly T[]): T[] => {
    const shuffled = [...items];

    for (let index = shuffled.length - 1; index > 0; index--) {
        const swapIndex = randomInteger(0, index);
        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex]!, shuffled[index]!];
    }

    return shuffled;
};
