import { CELL_SIZE } from "$constants";
import type { Grid, GridItem, Tile } from "$types";
import { writable, get } from "svelte/store";
import { playMatStore } from "./PlayMatStore";

function initializeGrid(rows: number, cols: number): Grid {
  const grid: Grid = [];
  for (let i = 0; i < rows; i++) {
    const row: Tile[] = [];
    for (let j = 0; j < cols; j++) {
      row.push({
        id: `tile-${i}-${j}`,
        position: { x: j, y: i },
        coordinates: {
          x: Math.floor(j * CELL_SIZE) + CELL_SIZE / 2,
          y: Math.floor(i * CELL_SIZE) + CELL_SIZE / 2
        },
        walkable: true,
        items: [],
      });
    }
    grid.push(row);
  }
  return grid;
}

const createGridStore = () => {
  let rows = 10;
  let cols = 16;

  const { subscribe, update, set } = writable<Grid>(initializeGrid(rows, cols));

  playMatStore.subscribe(dims => {
    if (dims.rows !== rows || dims.cols !== cols) {
      rows = dims.rows;
      cols = dims.cols;
      set(initializeGrid(rows, cols));
    }
  });

  const addItem = (item: GridItem) => {
    update(grid => {
      const { x, y } = getGridCoordinates(item.x, item.y);
      grid[y][x].items.push(item);
      return grid;
    })
  }

  /** Replace every item on the grid, e.g. after the grid was rebuilt for a new play mat size */
  const setItems = (items: GridItem[]) => {
    update(grid => {
      for (const row of grid) {
        for (const cell of row) cell.items = [];
      }
      for (const item of items) {
        const { x, y } = getGridCoordinates(item.x, item.y);
        grid[y]?.[x]?.items.push(item);
      }
      return grid;
    })
  }

  const removeItem = (itemId: string) => {
    update(grid => {
      for (let row of grid) {
        for (let cell of row) {
          const index = cell.items.findIndex(item => item.id === itemId);
          if (index !== -1) {
            cell.items.splice(index, 1);
            return grid;
          }
        }
      }
      return grid;
    })
  }

  const getGridCoordinates = (x: number, y: number) => {
    return {
      x: Math.floor(x / CELL_SIZE),
      y: Math.floor(y / CELL_SIZE)
    }
  }

  const resetGrid = () => {
    update(_state => {
      return initializeGrid(rows, cols);
    })
  }

  return {
    subscribe,
    addItem,
    setItems,
    removeItem,
    getGridCoordinates,
    resetGrid,
  }
}

export const gridStore = createGridStore();
export type GridStore = typeof gridStore;
