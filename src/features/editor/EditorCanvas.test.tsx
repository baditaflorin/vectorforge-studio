import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDefaultDocument } from "../vector/model";
import { EditorCanvas } from "./EditorCanvas";
import type { Tool } from "./types";

function pressOnShape(tool: Tool) {
  const calls = {
    select: vi.fn(),
    pen: vi.fn(),
    shape: vi.fn(),
  };
  const { container } = render(
    <EditorCanvas
      document={createDefaultDocument()}
      tool={tool}
      zoom={1}
      selectedElementId={null}
      selectedNode={null}
      penDraft={null}
      shapeDraft={null}
      onPreviewDocument={vi.fn()}
      onCommitDocument={vi.fn()}
      onCommitSnapshot={vi.fn()}
      onSelectElement={calls.select}
      onSelectNode={vi.fn()}
      onPenDraftChange={calls.pen}
      onShapeDraftChange={calls.shape}
    />,
  );
  const shape = container.querySelector(".element");
  if (!shape) {
    throw new Error("The demo has no shape.");
  }
  fireEvent.pointerDown(shape, { clientX: 300, clientY: 200 });
  return calls;
}

describe("EditorCanvas", () => {
  beforeEach(() => {
    // jsdom has no SVG geometry: one unit is one pixel here.
    Object.assign(SVGSVGElement.prototype, {
      createSVGPoint: () => ({
        x: 0,
        y: 0,
        matrixTransform() {
          return { x: this.x, y: this.y };
        },
      }),
      getScreenCTM: () => ({ inverse: () => ({}) }),
    });
    Object.assign(Element.prototype, { setPointerCapture: () => undefined });
  });
  afterEach(cleanup);

  it.each(["rect", "ellipse"] as const)(
    "begins a new %s on top of another shape",
    (tool) => {
      const calls = pressOnShape(tool);
      const point = { x: 300, y: 200 };
      expect(calls.shape).toHaveBeenCalledWith({
        type: tool,
        start: point,
        current: point,
      });
      expect(calls.select).not.toHaveBeenCalled();
    },
  );

  it("begins a new path on top of another shape", () => {
    const calls = pressOnShape("pen");
    expect(calls.pen).toHaveBeenCalledTimes(1);
    expect(calls.pen.mock.calls[0][0].nodes[0].point).toEqual({
      x: 300,
      y: 200,
    });
    expect(calls.select).not.toHaveBeenCalled();
  });

  it.each(["select", "node"] as const)(
    "selects the shape with the %s tool",
    (tool) => {
      const calls = pressOnShape(tool);
      expect(calls.select).toHaveBeenCalledTimes(1);
      expect(calls.pen).not.toHaveBeenCalled();
      expect(calls.shape).not.toHaveBeenCalled();
    },
  );
});
