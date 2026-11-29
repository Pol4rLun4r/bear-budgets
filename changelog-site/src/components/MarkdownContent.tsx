import { Anchor, Image, Modal } from "@mantine/core";
import { IconSparkles, IconTool, IconTrendingUp } from "@tabler/icons-react";
import Markdown from "react-markdown";
import { useState } from "react";

interface MarkdownContentProps {
    content: string;
}

const resolveImageSource = (source: string | undefined) => {
    if (!source) return "";
    if (/^https?:\/\//i.test(source)) return source;

    return `${import.meta.env.BASE_URL}${source.replace(/^\.\//, "")}`;
};

const getSectionIcon = (title: string) => {
    if (title.startsWith("Nova funcionalidade")) {
        return { Icon: IconSparkles, className: "new-feature" };
    }

    if (title === "Melhorias") {
        return { Icon: IconTrendingUp, className: "improvements" };
    }

    if (title === "Correções") {
        return { Icon: IconTool, className: "corrections" };
    }

    return null;
};

export const MarkdownContent = ({ content }: MarkdownContentProps) => {
    const [selectedImage, setSelectedImage] = useState<{ src: string; alt: string } | null>(null);

    return (
        <>
            <div className="markdown-content">
                <Markdown
                    components={{
                        img: ({ src, alt }) => {
                            const imageSource = resolveImageSource(src);
                            const imageAlt = alt ?? "";

                            return (
                                <button
                                    type="button"
                                    className="markdown-image-button"
                                    aria-label={imageAlt ? `Ampliar imagem: ${imageAlt}` : "Ampliar imagem"}
                                    onClick={() => setSelectedImage({ src: imageSource, alt: imageAlt })}
                                >
                                    <Image src={imageSource} alt="" radius="lg" />
                                </button>
                            );
                        },
                        h2: ({ children }) => {
                            const title = typeof children === "string" ? children : "";
                            const section = getSectionIcon(title);
                            const SectionIcon = section?.Icon;

                            return (
                                <h2 className={`markdown-section-heading ${section?.className ?? ""}`}>
                                    {SectionIcon && (
                                        <span className="markdown-section-icon" aria-hidden="true">
                                            <SectionIcon size={22} stroke={1.8} />
                                        </span>
                                    )}
                                    <span>{children}</span>
                                </h2>
                            );
                        },
                        a: ({ href, children }) => (
                            <Anchor href={href} target="_blank" rel="noreferrer" underline="always">
                                {children}
                            </Anchor>
                        ),
                    }}
                >
                    {content}
                </Markdown>
            </div>

            <Modal
                opened={selectedImage !== null}
                onClose={() => setSelectedImage(null)}
                title={selectedImage?.alt || "Visualização da imagem"}
                centered
                size="min(94vw, 1400px)"
                className="image-preview-modal"
                overlayProps={{ backgroundOpacity: 0.82, blur: 4 }}
            >
                {selectedImage && (
                    <Image
                        src={selectedImage.src}
                        alt={selectedImage.alt}
                        className="image-preview"
                        w="auto"
                        fit="contain"
                    />
                )}
            </Modal>
        </>
    );
};
