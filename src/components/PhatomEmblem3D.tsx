import { useMemo } from 'react';
import * as THREE from 'three';

function createHexPoints(radius: number, rotationOffset = Math.PI / 6): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 + rotationOffset;
    pts.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  return pts;
}

function shapeFromPoints(pts: THREE.Vector2[]): THREE.Shape {
  const shape = new THREE.Shape();
  pts.forEach((p, idx) => {
    if (idx === 0) shape.moveTo(p.x, p.y);
    else shape.lineTo(p.x, p.y);
  });
  shape.closePath();
  return shape;
}

function pathFromPoints(pts: THREE.Vector2[]): THREE.Path {
  const path = new THREE.Path();
  pts.forEach((p, idx) => {
    if (idx === 0) path.moveTo(p.x, p.y);
    else path.lineTo(p.x, p.y);
  });
  path.closePath();
  return path;
}

function normalizeExtrudeUVs(geo: THREE.BufferGeometry, uvScale = 0.42) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * uvScale + 0.5, uv.getY(i) * uvScale + 0.5);
  }
  uv.needsUpdate = true;
}

export interface PhatomEmblemGeometries {
  outerFrame: THREE.ExtrudeGeometry;
  innerRing: THREE.ExtrudeGeometry;
  monogramP: THREE.ExtrudeGeometry;
}

/**
 * Builds the procedural Phatom Hex-P Emblem:
 *  - Precision chamfered hexagonal outer housing
 *  - Stepped inner hexagonal bezel ring
 *  - Architectural geometric "P" core monolith
 */
export function buildPhatomEmblemGeometries(): PhatomEmblemGeometries {
  // 1. Outer Hexagonal Housing with hollow aperture
  const outerShape = shapeFromPoints(createHexPoints(1.22));
  const outerHole = pathFromPoints(createHexPoints(0.84).reverse());
  outerShape.holes.push(outerHole);

  const outerFrame = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.065,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 12,
  });
  outerFrame.center();
  normalizeExtrudeUVs(outerFrame, 0.38);
  outerFrame.computeVertexNormals();

  // 2. Stepped Inner Accent Bezel (slightly deeper, catches light along inner bevel)
  const bezelShape = shapeFromPoints(createHexPoints(0.88));
  const bezelHole = pathFromPoints(createHexPoints(0.72).reverse());
  bezelShape.holes.push(bezelHole);

  const innerRing = new THREE.ExtrudeGeometry(bezelShape, {
    depth: 0.44,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.035,
    bevelOffset: 0,
    bevelSegments: 3,
    curveSegments: 12,
  });
  innerRing.center();
  normalizeExtrudeUVs(innerRing, 0.45);
  innerRing.computeVertexNormals();

  // 3. Architectural Geometric "P" Monolith centered inside the hex aperture
  const pShape = new THREE.Shape();
  // Chamfered architectural P silhouette (fits cleanly inside r = 0.68)
  pShape.moveTo(-0.32, -0.54);
  pShape.lineTo(-0.08, -0.54);
  pShape.lineTo(-0.08, -0.06);
  pShape.lineTo(0.24, -0.06);
  pShape.lineTo(0.40, 0.10);
  pShape.lineTo(0.40, 0.38);
  pShape.lineTo(0.24, 0.54);
  pShape.lineTo(-0.32, 0.54);
  pShape.closePath();

  // Counter hole inside the P bowl (chamfered octagonal-rect aperture)
  const pHole = new THREE.Path();
  pHole.moveTo(-0.08, 0.14);
  pHole.lineTo(0.14, 0.14);
  pHole.lineTo(0.18, 0.18);
  pHole.lineTo(0.18, 0.30);
  pHole.lineTo(0.14, 0.34);
  pHole.lineTo(-0.08, 0.34);
  pHole.closePath();
  pShape.holes.push(pHole);

  const monogramP = new THREE.ExtrudeGeometry(pShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelOffset: 0,
    bevelSegments: 4,
    curveSegments: 12,
  });
  monogramP.center();
  normalizeExtrudeUVs(monogramP, 0.55);
  monogramP.computeVertexNormals();

  return { outerFrame, innerRing, monogramP };
}

export function usePhatomEmblemGeometries(): PhatomEmblemGeometries {
  return useMemo(() => buildPhatomEmblemGeometries(), []);
}
