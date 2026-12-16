// Hyprland's dwindle layout as plain data: every workspace is a binary tree.
// A new window splits the focused window's area in two, along its longer side.

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type SplitDirection = "horizontal" | "vertical";

export type DwindleNode =
  | { kind: "leaf"; id: string }
  | {
      kind: "split";
      direction: SplitDirection; // horizontal = side by side, vertical = stacked
      ratio: number; // share of the first child, 0..1
      first: DwindleNode;
      second: DwindleNode;
    };

export function leafIds(node: DwindleNode | null): string[] {
  if (!node) {
    return [];
  }
  return node.kind === "leaf" ? [node.id] : [...leafIds(node.first), ...leafIds(node.second)];
}

export function containsLeaf(node: DwindleNode | null, id: string): boolean {
  return leafIds(node).includes(id);
}

function splitRect(rect: Rect, direction: SplitDirection, ratio: number, gap: number): [Rect, Rect] {
  if (direction === "horizontal") {
    const firstWidth = Math.round((rect.width - gap) * ratio);
    return [
      { ...rect, width: firstWidth },
      { ...rect, x: rect.x + firstWidth + gap, width: rect.width - firstWidth - gap },
    ];
  }
  const firstHeight = Math.round((rect.height - gap) * ratio);
  return [
    { ...rect, height: firstHeight },
    { ...rect, y: rect.y + firstHeight + gap, height: rect.height - firstHeight - gap },
  ];
}

export function computeLayout(node: DwindleNode | null, area: Rect, gap: number): Map<string, Rect> {
  const result = new Map<string, Rect>();
  const walk = (current: DwindleNode, rect: Rect) => {
    if (current.kind === "leaf") {
      result.set(current.id, rect);
      return;
    }
    const [a, b] = splitRect(rect, current.direction, current.ratio, gap);
    walk(current.first, a);
    walk(current.second, b);
  };
  if (node) {
    walk(node, area);
  }
  return result;
}

// Insert `newId` next to `targetId` (the focused window). Without a target the new
// window splits the last leaf, which is what Hyprland does when nothing is focused.
export function insertLeaf(
  root: DwindleNode | null,
  newId: string,
  targetId: string | null,
  area: Rect,
  gap: number
): DwindleNode {
  const leaf: DwindleNode = { kind: "leaf", id: newId };
  if (!root) {
    return leaf;
  }

  const ids = leafIds(root);
  const target = targetId && ids.includes(targetId) ? targetId : ids[ids.length - 1];
  const targetRect = computeLayout(root, area, gap).get(target) ?? area;
  const direction: SplitDirection =
    targetRect.width >= targetRect.height ? "horizontal" : "vertical";

  const replace = (node: DwindleNode): DwindleNode => {
    if (node.kind === "leaf") {
      return node.id === target
        ? { kind: "split", direction, ratio: 0.5, first: node, second: leaf }
        : node;
    }
    return { ...node, first: replace(node.first), second: replace(node.second) };
  };
  return replace(root);
}

export function removeLeaf(root: DwindleNode | null, id: string): DwindleNode | null {
  if (!root) {
    return null;
  }
  if (root.kind === "leaf") {
    return root.id === id ? null : root;
  }
  const first = removeLeaf(root.first, id);
  const second = removeLeaf(root.second, id);
  if (!first) {
    return second;
  }
  if (!second) {
    return first;
  }
  return { ...root, first, second };
}

// Flip the split that directly contains `id` (Hyprland's "togglesplit")
export function toggleSplit(root: DwindleNode | null, id: string): DwindleNode | null {
  if (!root || root.kind === "leaf") {
    return root;
  }
  const isDirectChild = (node: DwindleNode) => node.kind === "leaf" && node.id === id;
  if (isDirectChild(root.first) || isDirectChild(root.second)) {
    return { ...root, direction: root.direction === "horizontal" ? "vertical" : "horizontal" };
  }
  return { ...root, first: toggleSplit(root.first, id)!, second: toggleSplit(root.second, id)! };
}

export function swapLeaves(root: DwindleNode | null, a: string, b: string): DwindleNode | null {
  if (!root) {
    return null;
  }
  if (root.kind === "leaf") {
    if (root.id === a) {
      return { kind: "leaf", id: b };
    }
    if (root.id === b) {
      return { kind: "leaf", id: a };
    }
    return root;
  }
  return { ...root, first: swapLeaves(root.first, a, b)!, second: swapLeaves(root.second, a, b)! };
}

export type FocusDirection = "left" | "right" | "up" | "down";

// Closest window whose centre lies in `direction` from the focused window's centre
export function neighbourInDirection(
  rects: Map<string, Rect>,
  fromId: string,
  direction: FocusDirection
): string | null {
  const from = rects.get(fromId);
  if (!from) {
    return null;
  }
  const cx = from.x + from.width / 2;
  const cy = from.y + from.height / 2;

  let best: { id: string; score: number } | null = null;
  rects.forEach((rect, id) => {
    if (id === fromId) {
      return;
    }
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    const dx = x - cx;
    const dy = y - cy;
    const inDirection =
      (direction === "left" && dx < -1) ||
      (direction === "right" && dx > 1) ||
      (direction === "up" && dy < -1) ||
      (direction === "down" && dy > 1);
    if (!inDirection) {
      return;
    }
    const along = direction === "left" || direction === "right" ? Math.abs(dx) : Math.abs(dy);
    const across = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
    const score = along + across * 2;
    if (!best || score < best.score) {
      best = { id, score };
    }
  });
  return (best as { id: string } | null)?.id ?? null;
}
