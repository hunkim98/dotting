import { DottingData, PixelModifyItem } from "../components/Canvas/types";
import { DottingDataLayer } from "../helpers/DottingDataLayer";
import {
  createColumnKeyOrderMapfromData,
  createRowKeyOrderMapfromData,
  getColumnCountFromData,
  getColumnKeysFromData,
  getRowCountFromData,
  getRowKeysFromData,
} from "../utils/data";

export interface ExportContext {
  layers: Array<DottingDataLayer>;
  gridSquareLength: number;
  columnCount: number;
  rowCount: number;
  isGridVisible?: boolean;
  filename?: string;
}

export interface CompositedPixelGrid {
  data: DottingData;
  allRowKeys: Array<number>;
  allColumnKeys: Array<number>;
  rowKeyOrderMap: Map<number, number>;
  columnKeyOrderMap: Map<number, number>;
  columnCount: number;
  rowCount: number;
}

export interface TrimmedBounds {
  minRowOrder: number;
  maxRowOrder: number;
  minColumnOrder: number;
  maxColumnOrder: number;
  pixels: Array<PixelModifyItem>;
}

/**
 * Base template for exporting Dotting canvas data to a downloadable file.
 * Subclasses implement `extension`, `mimeType`, and `serialize()`.
 */
export abstract class BaseFileExporter {
  abstract readonly extension: string;
  abstract readonly mimeType: string;

  /**
   * Composites all visible layers from bottom to top into a single DottingData map.
   */
  protected compositeVisibleLayers(
    layers: Array<DottingDataLayer>,
  ): CompositedPixelGrid {
    const baseData = layers[0]?.getData() ?? new Map();
    const allRowKeys = getRowKeysFromData(baseData);
    const allColumnKeys = getColumnKeysFromData(baseData);
    const { rowKeyOrderMap } = createRowKeyOrderMapfromData(baseData);
    const { columnKeyOrderMap } = createColumnKeyOrderMapfromData(baseData);
    const composited: DottingData = new Map();

    const orderedLayers = layers
      .slice()
      .reverse()
      .filter(layer => layer.getIsVisible());

    for (const rowKey of allRowKeys) {
      const rowMap = new Map<number, { color: string }>();
      for (const columnKey of allColumnKeys) {
        let color = "";
        for (const layer of orderedLayers) {
          const layerColor = layer
            .getData()
            .get(rowKey)
            ?.get(columnKey)?.color;
          if (layerColor) {
            color = layerColor;
          }
        }
        rowMap.set(columnKey, { color });
      }
      composited.set(rowKey, rowMap);
    }

    return {
      data: composited,
      allRowKeys,
      allColumnKeys,
      rowKeyOrderMap,
      columnKeyOrderMap,
      columnCount: getColumnCountFromData(baseData),
      rowCount: getRowCountFromData(baseData),
    };
  }

  /**
   * Computes trimmed bounding box in 0-based order coordinates for non-empty pixels.
   */
  protected getTrimmedBounds(grid: CompositedPixelGrid): TrimmedBounds {
    let minRowOrder = Infinity;
    let maxRowOrder = -Infinity;
    let minColumnOrder = Infinity;
    let maxColumnOrder = -Infinity;
    const pixels: Array<PixelModifyItem> = [];

    for (let i = 0; i < grid.allRowKeys.length; i++) {
      const rowKey = grid.allRowKeys[i];
      for (let j = 0; j < grid.allColumnKeys.length; j++) {
        const columnKey = grid.allColumnKeys[j];
        const color = grid.data.get(rowKey)?.get(columnKey)?.color;
        if (color) {
          minRowOrder = Math.min(minRowOrder, i);
          maxRowOrder = Math.max(maxRowOrder, i);
          minColumnOrder = Math.min(minColumnOrder, j);
          maxColumnOrder = Math.max(maxColumnOrder, j);
          pixels.push({
            rowIndex: i,
            columnIndex: j,
            color,
          });
        }
      }
    }

    return {
      minRowOrder,
      maxRowOrder,
      minColumnOrder,
      maxColumnOrder,
      pixels,
    };
  }

  /**
   * Serializes the composited pixel grid into a downloadable data URL.
   */
  abstract serialize(context: ExportContext, grid: CompositedPixelGrid): string;

  /**
   * Template method that composites layers, serializes output, and triggers download.
   */
  download(context: ExportContext): void {
    const grid = this.compositeVisibleLayers(context.layers);
    const dataUrl = this.serialize(context, grid);
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = `${context.filename || "dotting"}.${this.extension}`;
    anchor.click();
  }
}
