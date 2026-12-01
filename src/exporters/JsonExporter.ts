import {
  BaseFileExporter,
  CompositedPixelGrid,
  ExportContext,
} from "./BaseFileExporter";

export class JsonExporter extends BaseFileExporter {
  readonly extension = "json";
  readonly mimeType = "application/json";

  serialize(context: ExportContext, _grid: CompositedPixelGrid): string {
    const payload = {
      columnCount: context.columnCount,
      rowCount: context.rowCount,
      gridSquareLength: context.gridSquareLength,
      layers: context.layers.map(layer => ({
        id: layer.getId(),
        isVisible: layer.getIsVisible(),
        data: layer.getDataArray(),
      })),
    };
    return `data:${this.mimeType};charset=utf-8,${encodeURIComponent(
      JSON.stringify(payload, null, 2),
    )}`;
  }
}
