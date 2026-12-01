import type { AllAttributes, Colors } from "toyAttributes";

export type DropZone = "PlayMat" | "ToyBox" | "Baby";

export interface DragData {
  id: string,
  width: number,
  height: number,
}

export type ToyName = 
  | "abcBlocks"
  | "abacus"
  | "ball"
  | "castle"
  | "ducky"
  | "pyramidStack"
  | "rattle"
  | "teddy"
  | "train";

export type AttributeCategory =
  | "Shape"
  | "Color"
  | "Pattern"
  | "Sound"
  | "Other";

export type Color = typeof Colors[number];

export type ToyAttribute = typeof AllAttributes[number];

export type ToyAttributes = {
  [key in ToyAttribute]?: {
    value: number,
    category: AttributeCategory
  }
}

export type ToyData = {
  name: ToyName,
  attributes: ToyAttributes, // 0-1
}

export type InteractionType = "move" | "sound" | "drop";

export type Interaction = {
  type: InteractionType,
  timestamp: number
}

export type ToyState = {
  id: string,
  loc: DropZone,
  position: { x: number, y: number },
  interactions?: Interaction[],
  data: ToyData,
  /** 0–maxFreshness. Fades over time; boosted when the player moves or plays with the toy */
  freshness: number,
  /** Cap on freshness (0–1). Shrinks while the toy is out of the toy box, recovers inside it */
  maxFreshness: number,
}

export type BabyState =
  | "IDLE"
  | "MOVING"
  | "PLAYING"
  | "PICKING_UP_OBJECT"
  | "DROPPING_OBJECT";

export type BabyData = {
  state: BabyState,
  position: { x: number, y: number },
  currentToy: ToyState | null,
  boredom: number,               // 0-1
  aversions: ToyAttributes,      // 0-1
  preferences: ToyAttributes,    // 0-1
}

export type DebugData = {
  appraisals: AppraisalScore[],
  selectedAppraisal: AppraisalScore | null
}

export type AppraisalScore = {
  name: string,
  score: number,
  considerations: ConsiderationScore[]
}

export type ConsiderationScore = {
  name: string,
  score: number,
}

export type Position = {
  x: number,
  y: number
}

export type GridItem = {
  id: string,
  x: number,
  y: number,
}

export type Tile = {
  id: string,
  position: Position,
  coordinates: Position,
  walkable: boolean,
  items: GridItem[],
}

export type Grid = Tile[][];
