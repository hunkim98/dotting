import Editor from "../../components/Canvas/Editor";
import {
  BaseFileExporter,
  CompositedPixelGrid,
  ExportContext,
} from "../../exporters";
import {
  NoDataToMakeSvgError,
  UnrecognizedDownloadOptionError,
} from "../../utils/error";

class MockCsvExporter extends BaseFileExporter {
  readonly extension = "csv";
  readonly mimeType = "text/csv";

  serialize(_context: ExportContext, grid: CompositedPixelGrid): string {
    const rows = grid.allRowKeys.map(rowKey =>
      grid.allColumnKeys
        .map(colKey => grid.data.get(rowKey)?.get(colKey)?.color || "")
        .join(","),
    );
    return `data:${this.mimeType};charset=utf-8,${encodeURIComponent(
      rows.join("\n"),
    )}`;
  }
}

describe("test downloadFile and downloadImage exporters", () => {
  let editor: Editor;
  let clickSpy: jest.SpyInstance;
  let createElementSpy: jest.SpyInstance;
  let createdAnchors: Array<HTMLAnchorElement>;

  beforeEach(() => {
    const divElement = document.createElement("div");
    const interactionCanvas = divElement.appendChild(
      document.createElement("canvas"),
    );
    const gridCanvas = divElement.appendChild(document.createElement("canvas"));
    const dataCanvas = divElement.appendChild(document.createElement("canvas"));
    const backgroundCanvas = divElement.appendChild(
      document.createElement("canvas"),
    );
    const foregroundCanvas = divElement.appendChild(
      document.createElement("canvas"),
    );

    editor = new Editor({
      gridCanvas,
      interactionCanvas,
      dataCanvas,
      backgroundCanvas,
      foregroundCanvas,
      width: 800,
      height: 800,
    });

    createdAnchors = [];
    const originalCreateElement = document.createElement.bind(document);
    createElementSpy = jest
      .spyOn(document, "createElement")
      .mockImplementation((tagName: string) => {
        const element = originalCreateElement(tagName);
        if (tagName === "a") {
          createdAnchors.push(element as HTMLAnchorElement);
        }
        return element;
      });
    clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    createElementSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it("downloads PNG with default filename and draws grid lines once", () => {
    editor.colorPixels([{ rowIndex: 0, columnIndex: 0, color: "#ff0000" }]);
    const strokeSpy = jest.spyOn(
      CanvasRenderingContext2D.prototype,
      "stroke",
    );

    editor.downloadImage({ type: "png", isGridVisible: true });

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(createdAnchors[0].download).toBe("dotting.png");
    expect(createdAnchors[0].href).toContain("data:image/png");
    // 10 columns -> 11 vertical lines, 10 rows -> 11 horizontal lines = 22 strokes total
    expect(strokeSpy).toHaveBeenCalledTimes(
      editor.getColumnCount() + 1 + (editor.getRowCount() + 1),
    );
  });

  it("throws NoDataToMakeSvgError when exporting empty canvas as SVG", () => {
    expect(() => editor.downloadImage({ type: "svg" })).toThrow(
      NoDataToMakeSvgError,
    );
  });

  it("exports SVG with valid bounds when pixels are only on negative indices", () => {
    editor.colorPixels([{ rowIndex: -2, columnIndex: -3, color: "#00ff00" }]);

    editor.downloadImage({ type: "svg" });

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(createdAnchors[0].download).toBe("dotting.svg");
    const svgXml = decodeURIComponent(
      createdAnchors[0].href.replace("data:image/svg+xml;charset=utf-8,", ""),
    );
    expect(svgXml).toContain('width="20"');
    expect(svgXml).toContain('height="20"');
    expect(svgXml).toContain('x="0"');
    expect(svgXml).toContain('y="0"');
    expect(svgXml).not.toContain("NaN");
  });

  it("composites visible layers and skips hidden layers on export", () => {
    editor.colorPixels([{ rowIndex: 0, columnIndex: 0, color: "#ff0000" }]);
    editor.addLayer("layer2", 0);
    editor.setCurrentLayer("layer2");
    editor.colorPixels(
      [{ rowIndex: 0, columnIndex: 1, color: "#0000ff" }],
      "layer2",
    );
    editor.hideLayer("layer1");

    editor.downloadImage({ type: "svg" });

    const svgXml = decodeURIComponent(
      createdAnchors[0].href.replace("data:image/svg+xml;charset=utf-8,", ""),
    );
    expect(svgXml).toContain("#0000ff");
    expect(svgXml).not.toContain("#ff0000");
  });

  it("exports JSON with custom filename", () => {
    editor.colorPixels([{ rowIndex: 0, columnIndex: 0, color: "#123456" }]);

    editor.downloadImage({ type: "json", filename: "my-sprite" });

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(createdAnchors[0].download).toBe("my-sprite.json");
    const jsonText = decodeURIComponent(
      createdAnchors[0].href.replace("data:application/json;charset=utf-8,", ""),
    );
    const parsed = JSON.parse(jsonText);
    expect(parsed.layers).toHaveLength(1);
    expect(parsed.layers[0].data[0][0].color).toBe("#123456");
  });

  it("supports custom BaseFileExporter subclasses via downloadFile", () => {
    editor.colorPixels([{ rowIndex: 0, columnIndex: 0, color: "#abcdef" }]);

    editor.downloadFile(new MockCsvExporter(), { filename: "custom" });

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(createdAnchors[0].download).toBe("custom.csv");
    expect(createdAnchors[0].href).toContain("data:text/csv");
  });

  it("throws UnrecognizedDownloadOptionError for unknown download types", () => {
    expect(() =>
      editor.downloadImage({ type: "bmp" as unknown as "png" }),
    ).toThrow(UnrecognizedDownloadOptionError);
  });
});
