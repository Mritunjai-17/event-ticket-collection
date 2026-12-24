import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface StadiumSeatGeometries {
  upholstery: THREE.BufferGeometry;
  frame: THREE.BufferGeometry;
}

/**
 * Creates a realistic beveled stadium seat geometry split into two shared
 * instanced parts: contoured upholstery (cushion + curved backrest) and
 * dark structural frame (armrests + pedestal mount).
 */
export function createRealisticSeatGeometries(): StadiumSeatGeometries {
  // 1. Contoured seat cushion (extruded rounded rectangle profile)
  const cushionShape = new THREE.Shape();
  const cw = 0.21;
  const cd = 0.2;
  const cr = 0.04;
  cushionShape.moveTo(-cw + cr, -cd);
  cushionShape.lineTo(cw - cr, -cd);
  cushionShape.quadraticCurveTo(cw, -cd, cw, -cd + cr);
  cushionShape.lineTo(cw, cd - cr);
  cushionShape.quadraticCurveTo(cw, cd, cw - cr, cd);
  cushionShape.lineTo(-cw + cr, cd);
  cushionShape.quadraticCurveTo(-cw, cd, -cw, cd - cr);
  cushionShape.lineTo(-cw, -cd + cr);
  cushionShape.quadraticCurveTo(-cw, -cd, -cw + cr, -cd);

  const cushion = new THREE.ExtrudeGeometry(cushionShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 4,
  });
  cushion.rotateX(Math.PI / 2);
  cushion.translate(0, 0.27, 0.03);

  // 2. Curved ergonomic backrest (extruded arc profile)
  const backShape = new THREE.Shape();
  const bw = 0.21;
  const bt = 0.045;
  const curve = 0.055;
  backShape.moveTo(-bw, -curve);
  backShape.quadraticCurveTo(0, 0.02, bw, -curve);
  backShape.lineTo(bw, -curve + bt);
  backShape.quadraticCurveTo(0, 0.02 + bt, -bw, -curve + bt);
  backShape.closePath();

  const backrest = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 5,
  });
  backrest.rotateX(-Math.PI / 2 - 0.14);
  backrest.translate(0, 0.24, -0.17);

  const upholstery = mergeGeometries([cushion, backrest], false);
  cushion.dispose();
  backrest.dispose();

  // 3. Structural frame: pedestal mount + dual armrests
  const pedestal = new THREE.BoxGeometry(0.12, 0.22, 0.14);
  pedestal.translate(0, 0.11, -0.02);

  const crossBar = new THREE.BoxGeometry(0.42, 0.045, 0.12);
  crossBar.translate(0, 0.2, -0.02);

  const leftPost = new THREE.BoxGeometry(0.035, 0.22, 0.04);
  leftPost.translate(-0.225, 0.3, -0.05);

  const rightPost = new THREE.BoxGeometry(0.035, 0.22, 0.04);
  rightPost.translate(0.225, 0.3, -0.05);

  const leftArm = new THREE.BoxGeometry(0.048, 0.032, 0.28);
  leftArm.translate(-0.225, 0.41, 0.02);

  const rightArm = new THREE.BoxGeometry(0.048, 0.032, 0.28);
  rightArm.translate(0.225, 0.41, 0.02);

  const frame = mergeGeometries(
    [pedestal, crossBar, leftPost, rightPost, leftArm, rightArm],
    false
  );
  pedestal.dispose();
  crossBar.dispose();
  leftPost.dispose();
  rightPost.dispose();
  leftArm.dispose();
  rightArm.dispose();

  return { upholstery, frame };
}
