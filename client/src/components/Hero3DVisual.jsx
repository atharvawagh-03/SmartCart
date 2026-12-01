import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Generates smooth closed rounded-rectangle perimeter points in the XZ plane.
 * Sampling intermediate points along straight edges prevents CatmullRomCurve3
 * from bowing or creating pinched corners.
 */
function createRoundedRectPoints(width, depth, y, radius, cornerSegs = 10) {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);
  const pts = [];

  const pushLine = (x1, z1, x2, z2, steps = 4) => {
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      pts.push(new THREE.Vector3(x1 + (x2 - x1) * t, y, z1 + (z2 - z1) * t));
    }
  };

  const pushArc = (cx, cz, startAngle, endAngle) => {
    for (let i = 0; i <= cornerSegs; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / cornerSegs;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r));
    }
  };

  // Front-right corner (+x, +z) -> Front-left (-x, +z) -> Back-left (-x, -z) -> Back-right (+x, -z)
  pushArc(hw - r, hd - r, 0, Math.PI / 2);
  pushLine(hw - r, hd, -hw + r, hd);
  pushArc(-hw + r, hd - r, Math.PI / 2, Math.PI);
  pushLine(-hw, hd - r, -hw, -hd + r);
  pushArc(-hw + r, -hd + r, Math.PI, (Math.PI * 3) / 2);
  pushLine(-hw + r, -hd, hw - r, -hd);
  pushArc(hw - r, -hd + r, (Math.PI * 3) / 2, Math.PI * 2);
  pushLine(hw, -hd + r, hw, hd - r);

  return pts;
}

/**
 * Helper to create a smooth cylinder connecting two 3D points.
 */
function createStrutBetween(p1, p2, radius, material, radialSegs = 14) {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegs);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.copy(p1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

const Hero3DVisual = () => {
  const containerRef = useRef(null);
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ── Scene, Camera, Renderer ──
    const scene = new THREE.Scene();

    const width = container.clientWidth;
    const height = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(2.9, 2.25, 5.85);
    camera.lookAt(0, 0.2, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;

    container.appendChild(renderer.domElement);

    // ── Studio Lighting ──
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.15);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b82f6, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.8);
    keyLight.position.set(6, 8, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x3b82f6, 2.0);
    fillLight.position.set(-6, 3, -2);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0x93c5fd, 3.2, 20);
    rimLight.position.set(0, 5, -4);
    scene.add(rimLight);

    // ── Ground Contact Shadow Plane ──
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d');
    const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
    gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.18)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);

    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(3.9, 3.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = -1.36;
    scene.add(shadowMesh);

    // ── Smooth Materials ──
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe4e4e7,
      metalness: 0.92,
      roughness: 0.16,
    });

    const wireMat = new THREE.MeshStandardMaterial({
      color: 0xb4b4bd,
      metalness: 0.88,
      roughness: 0.22,
    });

    const brandBlueMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.25,
      roughness: 0.28,
    });

    const softBlueMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      metalness: 0.2,
      roughness: 0.35,
    });

    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.12,
      roughness: 0.78,
    });

    const packageKraftMat = new THREE.MeshStandardMaterial({
      color: 0xd98a36,
      roughness: 0.68,
      metalness: 0.04,
    });

    const whiteLabelMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.05,
    });

    const gadgetMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.82,
      roughness: 0.2,
    });

    const screenMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      emissive: 0x1e40af,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.3,
    });

    const slateBoxMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.35,
    });

    const emeraldBagMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.55,
      metalness: 0.08,
    });

    const amberGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xb45309,
      metalness: 0.1,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const creamJarMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.25,
      metalness: 0.1,
    });

    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.2,
    });

    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.75,
      metalness: 0.05,
    });

    // ── Main Cart Assembly Group ──
    const cartRoot = new THREE.Group();
    scene.add(cartRoot);

    // Basket taper dimensions
    const topW = 2.16;
    const topD = 1.52;
    const topY = 0.8;
    const topR = 0.19;

    const botW = 1.84;
    const botD = 1.26;
    const botY = -0.2;
    const botR = 0.15;

    // 1. SMOOTH TUBULAR TOP RIM (no jagged wireframe box)
    const rimCurve = new THREE.CatmullRomCurve3(
      createRoundedRectPoints(topW, topD, topY, topR, 12),
      true,
      'centripetal',
      0.1
    );
    const rimTube = new THREE.Mesh(
      new THREE.TubeGeometry(rimCurve, 120, 0.032, 16, true),
      chromeMat
    );
    cartRoot.add(rimTube);

    // Subtle smooth cobalt bumper accent on front top corners
    const frontAccentCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(topW / 2 - 0.12, topY, -topD / 2 + 0.12),
      new THREE.Vector3(topW / 2, topY, 0),
      new THREE.Vector3(topW / 2 - 0.12, topY, topD / 2 - 0.12),
    ]);
    const frontBumper = new THREE.Mesh(
      new THREE.TubeGeometry(frontAccentCurve, 32, 0.036, 16, false),
      brandBlueMat
    );
    cartRoot.add(frontBumper);

    // 2. SMOOTH BASKET BOTTOM PERIMETER + FLOOR WIRE GRID
    const floorCurve = new THREE.CatmullRomCurve3(
      createRoundedRectPoints(botW, botD, botY, botR, 12),
      true,
      'centripetal',
      0.1
    );
    const floorTube = new THREE.Mesh(
      new THREE.TubeGeometry(floorCurve, 120, 0.026, 16, true),
      chromeMat
    );
    cartRoot.add(floorTube);

    // Cross floor wires so items rest on a smooth realistic grid
    for (let x = -0.72; x <= 0.72; x += 0.18) {
      const wire = createStrutBetween(
        new THREE.Vector3(x, botY, -botD / 2 + 0.03),
        new THREE.Vector3(x, botY, botD / 2 - 0.03),
        0.01,
        wireMat,
        10
      );
      cartRoot.add(wire);
    }
    for (let z = -0.46; z <= 0.46; z += 0.18) {
      const wire = createStrutBetween(
        new THREE.Vector3(-botW / 2 + 0.03, botY, z),
        new THREE.Vector3(botW / 2 - 0.03, botY, z),
        0.01,
        wireMat,
        10
      );
      cartRoot.add(wire);
    }

    // 3. TAPERED VERTICAL BASKET WIRE RIBS (smooth 12-seg cylinders)
    // Front & back wall ribs
    for (let x = -0.82; x <= 0.82; x += 0.205) {
      const ratioX = x / (topW / 2);
      const bx = ratioX * (botW / 2);

      cartRoot.add(
        createStrutBetween(
          new THREE.Vector3(bx, botY, botD / 2),
          new THREE.Vector3(x, topY, topD / 2),
          0.011,
          wireMat,
          12
        )
      );
      cartRoot.add(
        createStrutBetween(
          new THREE.Vector3(bx, botY, -botD / 2),
          new THREE.Vector3(x, topY, -topD / 2),
          0.011,
          wireMat,
          12
        )
      );
    }

    // Left & right side wall ribs
    for (let z = -0.5; z <= 0.5; z += 0.2) {
      const ratioZ = z / (topD / 2);
      const bz = ratioZ * (botD / 2);

      cartRoot.add(
        createStrutBetween(
          new THREE.Vector3(-botW / 2, botY, bz),
          new THREE.Vector3(-topW / 2, topY, z),
          0.011,
          wireMat,
          12
        )
      );
      cartRoot.add(
        createStrutBetween(
          new THREE.Vector3(botW / 2, botY, bz),
          new THREE.Vector3(topW / 2, topY, z),
          0.011,
          wireMat,
          12
        )
      );
    }

    // Smooth tapered horizontal wire rungs around basket
    [0.05, 0.3, 0.55].forEach((lvl) => {
      const t = (lvl - botY) / (topY - botY);
      const w = botW + (topW - botW) * t;
      const d = botD + (topD - botD) * t;
      const r = botR + (topR - botR) * t;
      const rungCurve = new THREE.CatmullRomCurve3(
        createRoundedRectPoints(w, d, lvl, r, 10),
        true,
        'centripetal',
        0.1
      );
      const rungMesh = new THREE.Mesh(
        new THREE.TubeGeometry(rungCurve, 100, 0.012, 12, true),
        wireMat
      );
      cartRoot.add(rungMesh);
    });

    // 4. CONTINUOUS SMOOTH ERGONOMIC PUSH HANDLE
    const handlePoints = [
      new THREE.Vector3(-topW / 2 + 0.05, topY, -0.54),
      new THREE.Vector3(-1.16, 1.02, -0.54),
      new THREE.Vector3(-1.26, 1.21, -0.52),
      new THREE.Vector3(-1.28, 1.24, -0.38),
      new THREE.Vector3(-1.28, 1.24, 0),
      new THREE.Vector3(-1.28, 1.24, 0.38),
      new THREE.Vector3(-1.26, 1.21, 0.52),
      new THREE.Vector3(-1.16, 1.02, 0.54),
      new THREE.Vector3(-topW / 2 + 0.05, topY, 0.54),
    ];
    const handleCurve = new THREE.CatmullRomCurve3(handlePoints, false, 'centripetal', 0.25);
    const handleTube = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 80, 0.028, 16, false),
      chromeMat
    );
    cartRoot.add(handleTube);

    // Smooth capsule grip sleeve in brand blue
    const handleGrip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.043, 0.78, 12, 24),
      brandBlueMat
    );
    handleGrip.position.set(-1.28, 1.24, 0);
    handleGrip.rotation.x = Math.PI / 2;
    cartRoot.add(handleGrip);

    // 5. SMOOTH LOWER CHASSIS & ROUNDED TRAY RACK
    const baseY = -1.04;
    const baseCurve = new THREE.CatmullRomCurve3(
      createRoundedRectPoints(1.76, 1.22, baseY, 0.16, 12),
      true,
      'centripetal',
      0.1
    );
    const baseFrame = new THREE.Mesh(
      new THREE.TubeGeometry(baseCurve, 100, 0.032, 16, true),
      chromeMat
    );
    cartRoot.add(baseFrame);

    // Lower tray wire ribs (smooth rack instead of a sharp slab)
    for (let z = -0.45; z <= 0.45; z += 0.15) {
      cartRoot.add(
        createStrutBetween(
          new THREE.Vector3(-0.84, baseY, z),
          new THREE.Vector3(0.84, baseY, z),
          0.011,
          wireMat,
          10
        )
      );
    }

    // 4 smooth curved support struts connecting chassis to basket floor
    const strutSpecs = [
      [new THREE.Vector3(0.7, baseY, 0.56), new THREE.Vector3(0.75, -0.62, 0.58), new THREE.Vector3(0.68, botY, 0.54)],
      [new THREE.Vector3(0.7, baseY, -0.56), new THREE.Vector3(0.75, -0.62, -0.58), new THREE.Vector3(0.68, botY, -0.54)],
      [new THREE.Vector3(-0.7, baseY, 0.56), new THREE.Vector3(-0.78, -0.62, 0.58), new THREE.Vector3(-0.68, botY, 0.54)],
      [new THREE.Vector3(-0.7, baseY, -0.56), new THREE.Vector3(-0.78, -0.62, -0.58), new THREE.Vector3(-0.68, botY, -0.54)],
    ];
    strutSpecs.forEach((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.25);
      const strut = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.028, 16, false),
        chromeMat
      );
      cartRoot.add(strut);
    });

    // 6. SMOOTH CASTER WHEELS
    const wheelPositions = [
      [0.72, -1.21, 0.56],
      [0.72, -1.21, -0.56],
      [-0.72, -1.21, 0.56],
      [-0.72, -1.21, -0.56],
    ];

    const wheelMeshes = [];

    wheelPositions.forEach(([x, y, z]) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(x, y, z);

      // Smooth rounded caster stem
      const stem = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.036, 0.09, 10, 18),
        chromeMat
      );
      stem.position.set(0, 0.1, 0);
      wheelGroup.add(stem);

      // High-poly smooth tire
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.04, 20, 40),
        rubberMat
      );
      tire.rotation.y = Math.PI / 2;
      wheelGroup.add(tire);

      // Smooth chrome hub & domed axle cap
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.068, 24),
        chromeMat
      );
      hub.rotation.z = Math.PI / 2;
      wheelGroup.add(hub);

      const capL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), softBlueMat);
      capL.position.x = 0.035;
      wheelGroup.add(capL);

      const capR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), softBlueMat);
      capR.position.x = -0.035;
      wheelGroup.add(capR);

      cartRoot.add(wheelGroup);
      wheelMeshes.push(tire);
    });

    // 7. SMOOTHED SHOPPING ITEMS LOADED INSIDE THE CART

    // Item A: Rounded Delivery Parcel Box with Blue Tape & Shipping Label
    const parcelGroup = new THREE.Group();
    parcelGroup.position.set(-0.36, 0.14, -0.15);
    parcelGroup.rotation.set(0.03, 0.16, -0.05);

    const parcelBox = new THREE.Mesh(
      new RoundedBoxGeometry(0.72, 0.54, 0.56, 5, 0.045),
      packageKraftMat
    );
    parcelGroup.add(parcelBox);

    const tapeH = new THREE.Mesh(
      new RoundedBoxGeometry(0.73, 0.09, 0.57, 4, 0.02),
      brandBlueMat
    );
    parcelGroup.add(tapeH);

    const tapeV = new THREE.Mesh(
      new RoundedBoxGeometry(0.09, 0.55, 0.57, 4, 0.02),
      brandBlueMat
    );
    parcelGroup.add(tapeV);

    const shippingLabel = new THREE.Mesh(
      new RoundedBoxGeometry(0.24, 0.015, 0.16, 2, 0.006),
      whiteLabelMat
    );
    shippingLabel.position.set(0.16, 0.272, 0.12);
    parcelGroup.add(shippingLabel);

    cartRoot.add(parcelGroup);

    // Item B: Sleek Aluminum Laptop propped at back-left
    const laptopGroup = new THREE.Group();
    laptopGroup.position.set(-0.42, 0.44, 0.34);
    laptopGroup.rotation.set(-0.24, 0.2, -0.1);

    const laptopBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.72, 0.5, 0.045, 5, 0.02),
      chromeMat
    );
    laptopGroup.add(laptopBody);

    const laptopScreen = new THREE.Mesh(
      new RoundedBoxGeometry(0.64, 0.42, 0.01, 4, 0.005),
      gadgetMat
    );
    laptopScreen.position.z = -0.022;
    laptopGroup.add(laptopScreen);

    const laptopGlowDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 16, 12),
      softBlueMat
    );
    laptopGlowDot.scale.z = 0.3;
    laptopGlowDot.position.z = 0.022;
    laptopGroup.add(laptopGlowDot);

    cartRoot.add(laptopGroup);

    // Item C: Footwear / Sneaker Box (front-right base)
    const shoeBoxGroup = new THREE.Group();
    shoeBoxGroup.position.set(0.42, 0.02, 0.16);
    shoeBoxGroup.rotation.set(0.0, -0.2, 0.04);

    const shoeBoxBase = new THREE.Mesh(
      new RoundedBoxGeometry(0.62, 0.34, 0.44, 5, 0.035),
      slateBoxMat
    );
    shoeBoxGroup.add(shoeBoxBase);

    const shoeBoxLid = new THREE.Mesh(
      new RoundedBoxGeometry(0.65, 0.09, 0.47, 4, 0.025),
      brandBlueMat
    );
    shoeBoxLid.position.y = 0.14;
    shoeBoxGroup.add(shoeBoxLid);

    const shoeBoxTag = new THREE.Mesh(
      new RoundedBoxGeometry(0.16, 0.06, 0.015, 2, 0.005),
      whiteLabelMat
    );
    shoeBoxTag.position.set(0.15, 0, 0.22);
    shoeBoxGroup.add(shoeBoxTag);

    cartRoot.add(shoeBoxGroup);

    // Item D: Flagship Smartphone with Rounded Bezel & Triple Camera Island
    const phoneGroup = new THREE.Group();
    phoneGroup.position.set(0.54, 0.46, -0.2);
    phoneGroup.rotation.set(-0.2, 0.45, 0.14);

    const phoneBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.36, 0.74, 0.048, 5, 0.022),
      gadgetMat
    );
    phoneGroup.add(phoneBody);

    const phoneScreen = new THREE.Mesh(
      new RoundedBoxGeometry(0.32, 0.68, 0.012, 4, 0.006),
      screenMat
    );
    phoneScreen.position.z = 0.022;
    phoneGroup.add(phoneScreen);

    const cameraBump = new THREE.Mesh(
      new RoundedBoxGeometry(0.14, 0.15, 0.018, 4, 0.008),
      slateBoxMat
    );
    cameraBump.position.set(-0.08, 0.25, -0.026);
    phoneGroup.add(cameraBump);

    [
      [-0.11, 0.28],
      [-0.05, 0.25],
      [-0.11, 0.22],
    ].forEach(([lx, ly]) => {
      const lens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.012, 18),
        chromeMat
      );
      lens.rotation.x = Math.PI / 2;
      lens.position.set(lx, ly, -0.034);
      phoneGroup.add(lens);
    });

    cartRoot.add(phoneGroup);

    // Item E: Actual 3D Wireless Over-Ear Headphones resting on top of the Parcel
    const headphoneGroup = new THREE.Group();
    headphoneGroup.position.set(-0.18, 0.57, -0.02);
    headphoneGroup.rotation.set(0.38, 0.42, -0.18);

    const headband = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.026, 18, 40, Math.PI),
      gadgetMat
    );
    headphoneGroup.add(headband);

    [-0.22, 0.22].forEach((sideX) => {
      const earCup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.105, 0.055, 24),
        slateBoxMat
      );
      earCup.rotation.z = Math.PI / 2;
      earCup.position.set(sideX, -0.02, 0);
      headphoneGroup.add(earCup);

      const earPad = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.026, 16, 28),
        cushionMat
      );
      earPad.rotation.y = Math.PI / 2;
      earPad.position.set(sideX > 0 ? sideX - 0.025 : sideX + 0.025, -0.02, 0);
      headphoneGroup.add(earPad);

      const earRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.008, 12, 28),
        softBlueMat
      );
      earRing.rotation.y = Math.PI / 2;
      earRing.position.set(sideX > 0 ? sideX + 0.028 : sideX - 0.028, -0.02, 0);
      headphoneGroup.add(earRing);
    });

    cartRoot.add(headphoneGroup);

    // Item F: Portable Cylindrical Bluetooth Speaker (front-left)
    const speakerGroup = new THREE.Group();
    speakerGroup.position.set(0.05, 0.02, -0.34);
    speakerGroup.rotation.set(0.14, 0.28, Math.PI / 2 - 0.12);

    const speakerBody = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.115, 0.26, 14, 24),
      brandBlueMat
    );
    speakerGroup.add(speakerBody);

    [-0.16, 0.16].forEach((capY) => {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.025, 24),
        rubberMat
      );
      cap.position.y = capY;
      speakerGroup.add(cap);
    });

    cartRoot.add(speakerGroup);

    // Item G: Boutique Fashion Shopping Bag with Curved Handles (mid-right)
    const bagGroup = new THREE.Group();
    bagGroup.position.set(-0.04, 0.34, 0.34);
    bagGroup.rotation.set(0.06, -0.28, 0.05);

    const bagBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.38, 0.5, 0.22, 5, 0.042),
      emeraldBagMat
    );
    bagGroup.add(bagBody);

    [-0.075, 0.075].forEach((hz) => {
      const bagHandle = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.013, 12, 28, Math.PI),
        whiteLabelMat
      );
      bagHandle.position.set(0, 0.24, hz);
      bagGroup.add(bagHandle);
    });

    cartRoot.add(bagGroup);

    // Item H: Skincare Serum Bottle & Cream Jar resting on top of the Sneaker Box
    const beautyGroup = new THREE.Group();
    beautyGroup.position.set(0.42, 0.34, 0.18);

    const serumBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.2, 24),
      amberGlassMat
    );
    serumBody.position.set(-0.09, 0.02, 0.04);
    beautyGroup.add(serumBody);

    const serumShoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 20, 16),
      amberGlassMat
    );
    serumShoulder.position.set(-0.09, 0.12, 0.04);
    beautyGroup.add(serumShoulder);

    const serumCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.04, 0.045, 20),
      goldAccentMat
    );
    serumCollar.position.set(-0.09, 0.19, 0.04);
    beautyGroup.add(serumCollar);

    const serumBulb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.022, 0.038, 10, 16),
      whiteLabelMat
    );
    serumBulb.position.set(-0.09, 0.23, 0.04);
    beautyGroup.add(serumBulb);

    const creamJar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.082, 0.1, 24),
      creamJarMat
    );
    creamJar.position.set(0.11, -0.02, -0.04);
    beautyGroup.add(creamJar);

    const creamLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.032, 24),
      goldAccentMat
    );
    creamLid.position.set(0.11, 0.042, -0.04);
    beautyGroup.add(creamLid);

    cartRoot.add(beautyGroup);

    // Item I: Extra Bulk Box resting smoothly on the Lower Chassis Tray
    const lowerBoxGroup = new THREE.Group();
    lowerBoxGroup.position.set(0.02, -0.87, 0);
    lowerBoxGroup.rotation.set(0, 0.06, 0);

    const lowerBox = new THREE.Mesh(
      new RoundedBoxGeometry(0.76, 0.28, 0.54, 5, 0.035),
      slateBoxMat
    );
    lowerBoxGroup.add(lowerBox);

    const lowerBoxStripe = new THREE.Mesh(
      new RoundedBoxGeometry(0.77, 0.06, 0.55, 4, 0.015),
      softBlueMat
    );
    lowerBoxStripe.position.y = 0.04;
    lowerBoxGroup.add(lowerBoxStripe);

    cartRoot.add(lowerBoxGroup);

    // 8. SMOOTH FLOATING KINETIC SMART BADGE
    const badgeGroup = new THREE.Group();
    badgeGroup.position.set(1.22, 0.92, 0.58);

    const badgeRingOuter = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.02, 16, 48),
      softBlueMat
    );
    badgeGroup.add(badgeRingOuter);

    const badgeRingInner = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.014, 14, 40),
      chromeMat
    );
    badgeRingInner.rotation.x = Math.PI / 3;
    badgeGroup.add(badgeRingInner);

    const badgeCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0x60a5fa,
        emissive: 0x2563eb,
        emissiveIntensity: 0.45,
        metalness: 0.7,
        roughness: 0.12,
        clearcoat: 1.0,
      })
    );
    badgeGroup.add(badgeCore);
    cartRoot.add(badgeGroup);

    // ── Mouse & Touch Drag Interaction ──
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0.45;
    let targetY = 0.15;
    let isDragging = false;
    let previousPointerX = 0;
    let previousPointerY = 0;

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      if (isDragging) {
        const deltaX = e.clientX - previousPointerX;
        const deltaY = e.clientY - previousPointerY;
        targetX += deltaX * 0.008;
        targetY += deltaY * 0.008;
        previousPointerX = e.clientX;
        previousPointerY = e.clientY;
      } else {
        mouseX = x * 0.25;
        mouseY = y * 0.15;
      }
    };

    const handlePointerDown = (e) => {
      isDragging = true;
      setIsInteracting(true);
      previousPointerX = e.clientX;
      previousPointerY = e.clientY;
    };

    const handlePointerUp = () => {
      isDragging = false;
      setIsInteracting(false);
    };

    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);

    // ── Resize Observer ──
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight || 420;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    // ── Animation Loop ──
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      if (!isDragging) {
        targetX += 0.0025;
      }

      cartRoot.rotation.y += (targetX + mouseX - cartRoot.rotation.y) * 0.05;
      cartRoot.rotation.x += (targetY - mouseY - cartRoot.rotation.x) * 0.05;

      const floatY = Math.sin(elapsedTime * 1.8) * 0.06;
      cartRoot.position.y = floatY;
      shadowMesh.scale.setScalar(1 + floatY * 0.8);

      badgeGroup.position.y = 0.92 + Math.sin(elapsedTime * 2.5) * 0.08;
      badgeRingOuter.rotation.y = elapsedTime * 1.4;
      badgeRingInner.rotation.z = elapsedTime * 1.8;

      wheelMeshes.forEach((tire, idx) => {
        tire.rotation.x = elapsedTime * (0.8 + idx * 0.1);
      });

      renderer.render(scene, camera);
    };

    animate();

    // ── Cleanup ──
    return () => {
      cancelAnimationFrame(animationFrameId);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);

      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }

      const disposedMaterials = new Set();
      scene.traverse((obj) => {
        if (obj.geometry) {
          obj.geometry.dispose();
        }
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!disposedMaterials.has(m)) {
              m.dispose();
              disposedMaterials.add(m);
            }
          });
        }
      });

      shadowTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[380px] sm:min-h-[440px] flex items-center justify-center select-none">
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        title="Click and drag to rotate the SmartCart 3D model 360°"
      />

      {/* 3D Model Spec Badges */}
      <div className="absolute top-3 right-3 pointer-events-none hidden sm:flex items-center gap-2">
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/70 dark:bg-black/40 text-blue-600 dark:text-blue-400 border border-blue-500/20 backdrop-blur-xs">
          SMARTCART · LOADED
        </span>
      </div>

      <div className="absolute bottom-3 right-3 pointer-events-none">
        <span
          className={`text-[10px] font-mono px-2 py-1 rounded-md border transition-colors ${
            isInteracting
              ? 'bg-blue-600/20 text-blue-600 dark:text-blue-400 border-blue-500/30'
              : 'bg-white/80 dark:bg-black/50 text-slate-700 dark:text-white/50 border-slate-200 dark:border-white/10 backdrop-blur-xs'
          }`}
        >
          {isInteracting ? 'ROTATING MODEL' : 'DRAG TO ROTATE 360°'}
        </span>
      </div>
    </div>
  );
};

export default Hero3DVisual;
