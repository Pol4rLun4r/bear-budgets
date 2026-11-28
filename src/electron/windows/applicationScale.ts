interface ApplicationScaleOptions {
    autoScale: boolean;
    scalePercent: number;
    width: number;
    height: number;
}

export const getApplicationZoomFactor = ({
    autoScale,
    scalePercent,
    width,
    height,
}: ApplicationScaleOptions): number => {
    if (!autoScale) return scalePercent / 100;

    if (width <= 1280 && height <= 670) return 0.8;

    return 1;
};
