import { Anchor, Image, Modal } from "@mantine/core";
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
                    />
                )}
            </Modal>
        </>
    );
};
