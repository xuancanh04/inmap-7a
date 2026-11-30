import type { Point2D, PolygonVertex } from '../types';

export function calculatePolygonCentroid(vertices: PolygonVertex[]): Point2D {
  if (!vertices || vertices.length === 0) {
    return { x: 0, z: 0 };
  }
  if (vertices.length === 1) {
    return { x: vertices[0].x, z: vertices[0].z };
  }
  if (vertices.length === 2) {
    return {
      x: Math.round(((vertices[0].x + vertices[1].x) / 2) * 100) / 100,
      z: Math.round(((vertices[0].z + vertices[1].z) / 2) * 100) / 100,
    };
  }

  let signedArea = 0;
  let cx = 0;
  let cz = 0;
  const n = vertices.length;

  for (let i = 0; i < n; i++) {
    const current = vertices[i];
    const next = vertices[(i + 1) % n];

    const cross = current.x * next.z - next.x * current.z;
    signedArea += cross;
    cx += (current.x + next.x) * cross;
    cz += (current.z + next.z) * cross;
  }

  signedArea *= 0.5;

  if (Math.abs(signedArea) < 1e-5) {
    const sum = vertices.reduce(
      (acc, v) => ({ x: acc.x + v.x, z: acc.z + v.z }),
      { x: 0, z: 0 }
    );
    return {
      x: Math.round((sum.x / n) * 100) / 100,
      z: Math.round((sum.z / n) * 100) / 100,
    };
  }

  cx = cx / (6 * signedArea);
  cz = cz / (6 * signedArea);

  return {
    x: Math.round(cx * 100) / 100,
    z: Math.round(cz * 100) / 100,
  };
}

export function calculatePolygonArea(vertices: PolygonVertex[]): number {
  if (!vertices || vertices.length < 3) return 0;
  let area = 0;
  const n = vertices.length;
  for (let i = 0; i < n; i++) {
    const cur = vertices[i];
    const nxt = vertices[(i + 1) % n];
    area += cur.x * nxt.z - nxt.x * cur.z;
  }
  return Math.round(Math.abs(area / 2) * 10) / 10;
}

// Kiểm tra điểm (x, z) có nằm bên trong đa giác phòng không (Ray casting algorithm)
export function isPointInPolygon(point: Point2D, polygon: PolygonVertex[]): boolean {
  if (!polygon || polygon.length < 3) return false;
  let inside = false;
  const n = polygon.length;

  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i].x;
    const zi = polygon[i].z;
    const xj = polygon[j].x;
    const zj = polygon[j].z;

    const intersect =
      zi > point.z !== zj > point.z &&
      point.x < ((xj - xi) * (point.z - zi)) / (zj - zi) + xi;

    if (intersect) inside = !inside;
  }

  return inside;
}

// Nhận diện phòng hoặc khu vực người dùng đang đứng hoặc đang ở gần
export function identifyUserLocation(
  point: Point2D | null,
  currentFloor: number,
  rooms: { id: string; name: string; floor: number; polygon: PolygonVertex[]; center: Point2D }[]
): { roomName: string; isInside: boolean; distance: number } | null {
  if (!point) return null;

  const floorRooms = rooms.filter((r) => r.floor === currentFloor);
  if (floorRooms.length === 0) return null;

  // 1. Kiểm tra xem người dùng có đang đứng bên trong phòng nào không
  for (const r of floorRooms) {
    if (isPointInPolygon(point, r.polygon)) {
      return { roomName: r.name, isInside: true, distance: 0 };
    }
  }

  // 2. Nếu đang ở ngoài hành lang, tìm phòng hoặc khu vực có tâm gần nhất
  let nearestRoom = floorRooms[0];
  let minDistance = Infinity;

  for (const r of floorRooms) {
    const d = Math.hypot(r.center.x - point.x, r.center.z - point.z);
    if (d < minDistance) {
      minDistance = d;
      nearestRoom = r;
    }
  }

  const roundedDist = Math.round(minDistance * 10) / 10;
  return {
    roomName: nearestRoom.name,
    isInside: false,
    distance: roundedDist,
  };
}
