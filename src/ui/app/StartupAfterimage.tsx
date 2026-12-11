import sansImage from "@/assets/sans.jpg";

import classes from "./StartupAfterimage.module.css";

export const STARTUP_AFTERIMAGE_DURATION_MS = 200;

export const AfterimageArtwork = ({
    preview = false,
    animate = false,
}: {
    preview?: boolean;
    animate?: boolean;
}) => {
    const className = preview
        ? `${classes.previewArtwork} ${animate ? classes.previewArtworkAnimated : ""}`
        : classes.artwork;

    return <img className={className} src={sansImage} alt="" aria-hidden="true" />;
};

const StartupAfterimage = ({ visible }: { visible: boolean }) => (
    visible ? (
        <div className={classes.afterimage} aria-hidden="true">
            <AfterimageArtwork />
        </div>
    ) : null
);

export default StartupAfterimage;
