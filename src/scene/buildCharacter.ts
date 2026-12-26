import * as THREE from 'three';

export interface CharacterRig {
  root: THREE.Group;
  bodyVisual: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  contactShadow: THREE.Mesh;
  updateGait: (distanceDelta: number, isMoving: boolean, dt: number) => void;
}

/**
 * Builds a composite 10-part cozy architectural exploration character
 * pivoted cleanly at bottom-center (y = 0) with gait synced to distance traveled.
 */
export function buildCharacter(contactShadowMap: THREE.Texture): CharacterRig {
  const root = new THREE.Group();
  root.name = 'PlayerCharacter';

  const bodyVisual = new THREE.Group();
  root.add(bodyVisual);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6bc98, roughness: 0.72, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x3b6058, roughness: 0.82, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.88, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3a414c, roughness: 0.85, metalness: 0.04 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2c, roughness: 0.62, metalness: 0.08 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x3a281d, roughness: 0.78, metalness: 0.05 });

  // Legs pivoted at hip height (y = 0.76)
  const makeLeg = (xOffset: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.76, 0);

    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.66, 12), pantsMat);
    trouser.position.y = -0.34;
    trouser.castShadow = true;
    legGroup.add(trouser);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), shoeMat);
    shoe.position.set(0, -0.71, -0.04);
    shoe.castShadow = true;
    legGroup.add(shoe);

    return legGroup;
  };

  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  bodyVisual.add(leftLeg, rightLeg);

  // Torso (primary silhouette + collar accent)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.56, 14), jacketMat);
  torso.position.y = 1.04;
  torso.scale.set(1.12, 1, 0.78);
  torso.castShadow = true;
  bodyVisual.add(torso);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.25), shirtMat);
  innerShirt.position.set(0, 1.07, -0.05);
  bodyVisual.add(innerShirt);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 16), jacketMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.32;
  bodyVisual.add(collar);

  // Arms pivoted at shoulder height (y = 1.25) with rounded shoulder joints
  const makeArm = (xOffset: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOffset, 1.25, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), jacketMat);
    shoulder.position.y = 0.0;
    shoulder.castShadow = true;
    armGroup.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.44, 10), jacketMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), skinMat);
    hand.position.y = -0.46;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = makeArm(-0.24);
  const rightArm = makeArm(0.24);
  bodyVisual.add(leftArm, rightArm);

  // Head + Hair + Glasses/Detail (faces -Z)
  const head = new THREE.Group();
  head.position.set(0, 1.48, 0);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.12, 10), skinMat);
  neck.position.y = -0.1;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), skinMat);
  skull.scale.set(0.96, 1.05, 0.98);
  skull.castShadow = true;
  head.add(skull);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hairCap.position.set(0, 0.025, 0.015);
  hairCap.rotation.x = 0.25;
  hairCap.castShadow = true;
  head.add(hairCap);

  // Subtle nose & brow direction read facing -Z
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.04), skinMat);
  nose.position.set(0, -0.01, -0.15);
  head.add(nose);

  bodyVisual.add(head);

  // Soft contact shadow disc directly under feet (y = 0.015)
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 24),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  root.add(contactShadow);

  let walkPhase = 0;

  const updateGait = (distanceDelta: number, isMoving: boolean, dt: number) => {
    const damp = 1 - Math.exp(-12 * dt);
    if (isMoving && distanceDelta > 0.0002) {
      walkPhase += distanceDelta * 4.4;
      const swing = Math.sin(walkPhase) * 0.56;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.72;
      rightArm.rotation.x = swing * 0.72;
      bodyVisual.position.y = Math.abs(Math.sin(walkPhase)) * 0.045;
      head.rotation.y = Math.sin(walkPhase * 0.5) * 0.04;
    } else {
      leftLeg.rotation.x = THREE.MathUtils.lerp(leftLeg.rotation.x, 0, damp);
      rightLeg.rotation.x = THREE.MathUtils.lerp(rightLeg.rotation.x, 0, damp);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, 0, damp);
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, 0, damp);
      bodyVisual.position.y = THREE.MathUtils.lerp(bodyVisual.position.y, 0, damp);
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, 0, damp);
    }
  };

  return {
    root,
    bodyVisual,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    contactShadow,
    updateGait,
  };
}
