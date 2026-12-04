// @vitest-environment happy-dom

import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
    markup: "40",
}));

vi.mock("@/app/reduxHooks", () => ({
    useAppDispatch: () => vi.fn(),
    useAppSelector: (selector: (value: unknown) => unknown) =>
        selector({
            itemForm: {
                form: {
                    item_form_add: {
                        item_values: { markup: state.markup },
                    },
                },
            },
        }),
}));

vi.mock("@/hooks/useCustomMargins", () => ({
    default: () => [],
}));

vi.mock("@mantine/core", async () => {
    const { createElement } = await import("react");

    return {
        Select: (props: {
            value: string;
            data: { items?: { label: string; value: string }[] }[];
            searchValue: string;
            onSearchChange: (value: string) => void;
        }) => {
            const option = props.data
                .flatMap(({ items }) => items ?? [])
                .find(({ value }) => value === props.value);

            return createElement("div", null,
                createElement("input", {
                    value: props.searchValue || option?.label || "",
                    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                        props.onSearchChange(event.currentTarget.value),
                }),
                createElement("button", {
                    type: "button",
                    onClick: () => props.onSearchChange("40"),
                }, "Search markup"),
            );
        },
        Text: ({ children }: { children: React.ReactNode }) => children,
        Tooltip: ({ children }: { children: React.ReactNode }) => children,
    };
});

import Markup from "./Markup";

describe("Markup", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        state.markup = "40";
        container = document.createElement("div");
        document.body.append(container);
        root = createRoot(container);
        Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
    });

    it("shows a historical markup after replacing an active search", () => {
        const renderMarkup = () => root.render(createElement(Markup, { scope: "item_form_add" }));
        act(renderMarkup);

        const input = container.querySelector("input");
        expect(input).not.toBeNull();

        act(() => container.querySelector("button")?.click());
        expect(input?.value).toBe("40");

        state.markup = "65";
        act(renderMarkup);

        expect(input?.value).toBe("65% Markup");
    });
});
