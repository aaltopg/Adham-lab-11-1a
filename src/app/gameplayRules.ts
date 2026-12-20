export type WindRoute = "watch" | "gust";
export type BridgeApproach = "wide-base" | "side-brace";
export type BridgeSlots = Array<string | null>;

export const WIND_ROUTE_TARGETS: Record<WindRoute, number[]> = {
  watch: [42, 60, 38, 55],
  gust: [38, 60, 42, 55],
};
export const WIND_PASS_TOLERANCE = 18;

export function canPassWindGate(playerHeight: number, targetHeight: number): boolean {
  return Math.abs(playerHeight - targetHeight) <= WIND_PASS_TOLERANCE;
}

export function placeBridgePiece(slots: BridgeSlots, pieceId: string, slotIndex: number): BridgeSlots | null {
  if (slotIndex < 0 || slotIndex >= slots.length || slots[slotIndex] !== null || slots.includes(pieceId)) return null;
  return slots.map((piece, index) => index === slotIndex ? pieceId : piece);
}

export function removeBridgePiece(slots: BridgeSlots, slotIndex: number): BridgeSlots | null {
  if (slotIndex < 0 || slotIndex >= slots.length || slots[slotIndex] === null) return null;
  return slots.map((piece, index) => index === slotIndex ? null : piece);
}

export type BridgePieceRole = "anchor" | "brace" | "keystone";

export type BridgePieceSpec = {
  id: string;
  number: number;
  role: BridgePieceRole;
  label: string;
};

export const BRIDGE_MAX_MISTAKES = 3;

export const BRIDGE_ROLE_LABELS: Record<BridgePieceRole, string> = {
  anchor: "طرف",
  brace: "دعامة",
  keystone: "قوس",
};

export const BRIDGE_PIECES: BridgePieceSpec[] = [
  { id: "a", number: 1, role: "anchor", label: "طرف" },
  { id: "b", number: 2, role: "brace", label: "دعامة" },
  { id: "c", number: 3, role: "keystone", label: "قوس" },
  { id: "d", number: 4, role: "brace", label: "دعامة" },
  { id: "e", number: 5, role: "anchor", label: "طرف" },
];

export const BRIDGE_BLUEPRINTS: Record<BridgeApproach, BridgePieceRole[]> = {
  "wide-base": ["anchor", "brace", "keystone", "brace", "anchor"],
  "side-brace": ["brace", "anchor", "keystone", "anchor", "brace"],
};

const BRIDGE_TRAY_ORDER: Record<BridgeApproach, string[]> = {
  "wide-base": ["d", "a", "e", "c", "b"],
  "side-brace": ["e", "c", "b", "a", "d"],
};

export function getBridgePieceSpec(pieceId: string | null | undefined): BridgePieceSpec | null {
  if (!pieceId) return null;
  return BRIDGE_PIECES.find((piece) => piece.id === pieceId) ?? null;
}

export function getShuffledBridgePieceIds(approach: BridgeApproach): string[] {
  return [...BRIDGE_TRAY_ORDER[approach]];
}

export function isBridgeSlotMatch(approach: BridgeApproach, slotIndex: number, pieceId: string): boolean {
  const blueprint = BRIDGE_BLUEPRINTS[approach];
  const spec = getBridgePieceSpec(pieceId);
  if (!spec || slotIndex < 0 || slotIndex >= blueprint.length) return false;
  return blueprint[slotIndex] === spec.role;
}

export function isBridgeSolved(approach: BridgeApproach, slots: BridgeSlots): boolean {
  const blueprint = BRIDGE_BLUEPRINTS[approach];
  if (slots.length !== blueprint.length) return false;
  return slots.every((pieceId, index) => Boolean(pieceId) && isBridgeSlotMatch(approach, index, pieceId!));
}

