import {
  BaseFileExporter,
  CompositedPixelGrid,
  ExportContext,
} from "./BaseFileExporter";

export class PngExporter extends BaseFileExporter {
  readonly extension = "png";
  readonly mimeType = "image/png";

  serialize(context: ExportContext, grid: CompositedPixelGrid): string {
    const { gridSquareLength, isGridVisible } = context;
    const {
      data,
      allRowKeys,
      allColumnKeys,
      rowKeyOrderMap,
      columnKeyOrderMap,
      columnCount,
      rowCount,
    } = grid;

    const imageCanvas = document.createElement("canvas");
    imageCanvas.width = columnCount * gridSquareLength;
    imageCanvas.height = rowCount * gridSquareLength;
    const imageContext = imageCanvas.getContext("2d")!;

    for (const rowIndex of allRowKeys) {
      for (const columnIndex of allColumnKeys) {
        const relativeRowIndex = rowKeyOrderMap.get(rowIndex);
        const relativeColumnIndex = columnKeyOrderMap.get(columnIndex);
        const pixel = data.get(rowIndex)?.get(columnIndex);
        if (
          pixel &&
          pixel.color &&
          relativeRowIndex !== undefined &&
          relativeColumnIndex !== undefined
        ) {
          imageContext.save();
          imageContext.fillStyle = pixel.color;
          imageContext.fillRect(
            relativeColumnIndex * gridSquareLength,
            relativeRowIndex * gridSquareLength,
            gridSquareLength,
            gridSquareLength,
          );
          imageContext.restore();
        }
      }
    }

    if (isGridVisible) {
      imageContext.save();
      imageContext.strokeStyle = "#000000";
      imageContext.lineWidth = 1;
      for (let i = 0; i <= columnCount; i++) {
        imageContext.beginPath();
        imageContext.moveTo(i * gridSquareLength, 0);
        imageContext.lineTo(i * gridSquareLength, rowCount * gridSquareLength);
        imageContext.stroke();
        imageContext.closePath();
      }
      for (let j = 0; j <= rowCount; j++) {
        imageContext.beginPath();
        imageContext.moveTo(0, j * gridSquareLength);
        imageContext.lineTo(
          columnCount * gridSquareLength,
          j * gridSquareLength,
        );
        imageContext.stroke();
        imageContext.closePath();
      }
      imageContext.restore();
    }

    return imageCanvas.toDataURL(this.mimeType);
  }
}
