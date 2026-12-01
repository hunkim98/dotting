import {
  BaseFileExporter,
  CompositedPixelGrid,
  ExportContext,
} from "./BaseFileExporter";
import { NoDataToMakeSvgError } from "../utils/error";

export class SvgExporter extends BaseFileExporter {
  readonly extension = "svg";
  readonly mimeType = "image/svg+xml";

  serialize(context: ExportContext, grid: CompositedPixelGrid): string {
    const { gridSquareLength } = context;
    const bounds = this.getTrimmedBounds(grid);

    if (bounds.pixels.length === 0) {
      throw new NoDataToMakeSvgError();
    }

    const svgDom = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const svgWidth =
      (bounds.maxColumnOrder - bounds.minColumnOrder + 1) * gridSquareLength;
    const svgHeight =
      (bounds.maxRowOrder - bounds.minRowOrder + 1) * gridSquareLength;
    svgDom.setAttribute("width", `${svgWidth}`);
    svgDom.setAttribute("height", `${svgHeight}`);

    for (const { rowIndex, columnIndex, color } of bounds.pixels) {
      const svgRect = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "rect",
      );
      const correctedRowIndex = rowIndex - bounds.minRowOrder;
      const correctedColumnIndex = columnIndex - bounds.minColumnOrder;
      svgRect.setAttribute("y", `${correctedRowIndex * gridSquareLength}`);
      svgRect.setAttribute("x", `${correctedColumnIndex * gridSquareLength}`);
      svgRect.setAttribute("width", `${gridSquareLength}`);
      svgRect.setAttribute("height", `${gridSquareLength}`);
      svgRect.setAttribute("fill", `${color}`);
      svgDom.appendChild(svgRect);
    }

    const svgString = new XMLSerializer().serializeToString(svgDom);
    return `data:${this.mimeType};charset=utf-8,${encodeURIComponent(
      svgString,
    )}`;
  }
}
