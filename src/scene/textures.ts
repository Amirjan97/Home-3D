import * as THREE from 'three';

export interface ProceduralTextureSet {
  whiteBrickMap: THREE.CanvasTexture;
  redBrickMap: THREE.CanvasTexture;
  tanBrickMap: THREE.CanvasTexture;
  plinthMap: THREE.CanvasTexture;
  amberPlankMap: THREE.CanvasTexture;
  parquetMap: THREE.CanvasTexture;
  laminateMap: THREE.CanvasTexture;
  tileMap: THREE.CanvasTexture;
  carpetMap: THREE.CanvasTexture;
  redCarpetMap: THREE.CanvasTexture;
  brownRugMap: THREE.CanvasTexture;
  kitchenWallMap: THREE.CanvasTexture;
  bathTileMap: THREE.CanvasTexture;
  toiletTileMap: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  snowMap: THREE.CanvasTexture;
  roofMap: THREE.CanvasTexture;
  streetSignMap: THREE.CanvasTexture;
  calligraphyMap: THREE.CanvasTexture;
  paintingRiverMap: THREE.CanvasTexture;
  paintingBridgeMap: THREE.CanvasTexture;
  paintingForestMap: THREE.CanvasTexture;
  greyFenceMap: THREE.CanvasTexture;
  polycarbonateMap: THREE.CanvasTexture;
  porchTileMap: THREE.CanvasTexture;
  tamburPanelMap: THREE.CanvasTexture;
  burgundyMatMap: THREE.CanvasTexture;
  carvedWoodDoorMap: THREE.CanvasTexture;
  archedWoodDoorMap: THREE.CanvasTexture;
  vagonkaMap: THREE.CanvasTexture;
  predbannikTileMap: THREE.CanvasTexture;
  hallOvalRugMap: THREE.CanvasTexture;
  hallSofaMap: THREE.CanvasTexture;
  oakArchedDoorMap: THREE.CanvasTexture;
  hallPinkFloralMap: THREE.CanvasTexture;
  hallCertMap: THREE.CanvasTexture;
  bathFloorDiagMap: THREE.CanvasTexture;
  toiletFloorMap: THREE.CanvasTexture;
  toiletRugMap: THREE.CanvasTexture;
  bathMatMap: THREE.CanvasTexture;
  atlantFrontMap: THREE.CanvasTexture;
  bathDetergentBagMap: THREE.CanvasTexture;
  kitchenBacksplashMap: THREE.CanvasTexture;
  kitchenGraniteMap: THREE.CanvasTexture;
  worldMapCalendarMap: THREE.CanvasTexture;
  fridgeMagnetsMap: THREE.CanvasTexture;
  kitchenTableclothMap: THREE.CanvasTexture;
  kitchenTvScreenMap: THREE.CanvasTexture;
  greenBedWallMap: THREE.CanvasTexture;
  greyBedWallMap: THREE.CanvasTexture;
  greenBedSpreadMap: THREE.CanvasTexture;
  greenBagGeoMap: THREE.CanvasTexture;
  greyBedQuiltMap: THREE.CanvasTexture;
  greyDamaskCurtainMap: THREE.CanvasTexture;
  greyPcScreenMap: THREE.CanvasTexture;
  polkaDotChairMap: THREE.CanvasTexture;
  sideTableGraniteMap: THREE.CanvasTexture;
  livingWallMap: THREE.CanvasTexture;
  livingCurtainMap: THREE.CanvasTexture;
  livingFloralSofaMap: THREE.CanvasTexture;
  livingTapestryMap: THREE.CanvasTexture;
  livingDaybedThrowMap: THREE.CanvasTexture;
  livingClockMap: THREE.CanvasTexture;
  livingPawBlanketMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function makeTex(
  canvas: HTMLCanvasElement,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, aniso);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function drawBrickCanvas(
  baseColors: string[],
  mortarColor: string,
  rows = 12,
  cols = 6,
): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = mortarColor;
  ctx.fillRect(0, 0, 512, 512);

  const rowH = 512 / rows;
  const colW = 512 / cols;
  const gap = 3;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 1 ? colW / 2 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const y = r * rowH;
      ctx.fillStyle = baseColors[(r * 5 + col * 3 + 17) % baseColors.length];
      ctx.fillRect(x + gap, y + gap, colW - gap * 2, rowH - gap * 2);
      // Subtle top highlight for realistic relief
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + gap, y + gap, colW - gap * 2, 3);
    }
  }
  return c;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const all: THREE.Texture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. White silicate brick (House 12 facade)
  const whiteBrickC = drawBrickCanvas(
    ['#e3e4df', '#dcded9', '#e8e8e4', '#d6d8d3', '#e0e1dc'],
    '#4c5054',
    14,
    6,
  );
  const whiteBrickMap = reg(makeTex(whiteBrickC, maxAnisotropy, 3.2, 1.8));

  // 2. Red terracotta masonry brick (Porch & Garage)
  const redBrickC = drawBrickCanvas(
    ['#8d3325', '#7d2c20', '#9a3a2b', '#863022', '#74281d'],
    '#c4bcb2',
    12,
    5,
  );
  const redBrickMap = reg(makeTex(redBrickC, maxAnisotropy, 2.2, 1.8));

  // 3. Tan/cream silicate brick (Neighbor wall & Brick stack)
  const tanBrickC = drawBrickCanvas(
    ['#c8b594', '#bfa986', '#cfbda0', '#b7a17d'],
    '#665e53',
    12,
    5,
  );
  const tanBrickMap = reg(makeTex(tanBrickC, maxAnisotropy, 3.5, 2.0));

  // 4. Dark chocolate vertical corrugated plinth cladding
  const [plinthC, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#251c18';
  pCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    pCtx.fillStyle = '#332721';
    pCtx.fillRect(x, 0, 6, 256);
    pCtx.fillStyle = '#18110e';
    pCtx.fillRect(x + 6, 0, 4, 256);
  }
  const plinthMap = reg(makeTex(plinthC, maxAnisotropy, 8, 1));

  // 5. Signature glossy reddish-amber lacquered wooden floor planks (House 12 interior!)
  const [amberC, aCtx] = makeCanvas(512, 512);
  aCtx.fillStyle = '#8b3d17';
  aCtx.fillRect(0, 0, 512, 512);
  const plankCount = 8;
  const plankW = 512 / plankCount;
  const amberTones = ['#9a441a', '#a64c1f', '#8e3d17', '#b05323', '#964219'];
  for (let i = 0; i < plankCount; i++) {
    aCtx.fillStyle = amberTones[i % amberTones.length];
    aCtx.fillRect(i * plankW + 1, 0, plankW - 2, 512);
    // Natural wood grain streaks
    aCtx.strokeStyle = 'rgba(56, 20, 6, 0.16)';
    aCtx.lineWidth = 1.5;
    for (let g = 0; g < 10; g++) {
      const gx = i * plankW + 4 + ((g * 7 + i * 11) % (plankW - 8));
      aCtx.beginPath();
      aCtx.moveTo(gx, 0);
      aCtx.bezierCurveTo(gx + 3, 170, gx - 3, 340, gx + 1, 512);
      aCtx.stroke();
    }
    // Seam line
    aCtx.fillStyle = '#5a240c';
    aCtx.fillRect(i * plankW, 0, 2, 512);
  }
  const amberPlankMap = reg(makeTex(amberC, maxAnisotropy, 2.8, 2.8));

  // 6. Veranda parquet-checker linoleum floor
  const [parqC, pqCtx] = makeCanvas(256, 256);
  const sq = 64;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      pqCtx.fillStyle = (r + col) % 2 === 0 ? '#a97a49' : '#96693c';
      pqCtx.fillRect(col * sq, r * sq, sq, sq);
      pqCtx.strokeStyle = 'rgba(65,40,18,0.22)';
      for (let k = 0; k < 4; k++) {
        if ((r + col) % 2 === 0) {
          pqCtx.strokeRect(col * sq + k * 16, r * sq, 16, sq);
        } else {
          pqCtx.strokeRect(col * sq, r * sq + k * 16, sq, 16);
        }
      }
    }
  }
  const parquetMap = reg(makeTex(parqC, maxAnisotropy, 3, 3));

  // 7. Light laminate
  const [lamC, lCtx] = makeCanvas(256, 256);
  lCtx.fillStyle = '#c8a77b';
  lCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    lCtx.fillStyle = y % 64 === 0 ? '#cca97d' : '#bf9c70';
    lCtx.fillRect(0, y + 1, 256, 30);
  }
  const laminateMap = reg(makeTex(lamC, maxAnisotropy, 3, 3));

  // 8. Grey ceramic tile (Предбанник / utility / bathroom base)
  const [tileC, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#9b9fa3';
  tCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      tCtx.fillStyle = (r + col) % 2 === 0 ? '#c4c7ca' : '#b8bcc0';
      tCtx.fillRect(col * 64 + 2, r * 64 + 2, 60, 60);
    }
  }
  const tileMap = reg(makeTex(tileC, maxAnisotropy, 3, 3));

  // 9. Woven carpet texture
  const [carpC, cpCtx] = makeCanvas(128, 128);
  cpCtx.fillStyle = '#cbbca6';
  cpCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      cpCtx.fillStyle = (x + y) % 8 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
      cpCtx.fillRect(x, y, 2, 2);
    }
  }
  const carpetMap = reg(makeTex(carpC, maxAnisotropy, 4, 4));

  // 10. Vibrant red-orange floral Tambur carpet (IMG_5527, IMG_5529)
  const [rcC, rcCtx] = makeCanvas(256, 256);
  rcCtx.fillStyle = '#9e1c10';
  rcCtx.fillRect(0, 0, 256, 256);
  rcCtx.strokeStyle = '#d97a1e';
  rcCtx.lineWidth = 7;
  rcCtx.strokeRect(10, 10, 236, 236);
  rcCtx.strokeStyle = '#5c140c';
  rcCtx.lineWidth = 3;
  rcCtx.strokeRect(20, 20, 216, 216);
  for (let i = 0; i < 140; i++) {
    const x = 22 + ((i * 53) % 212);
    const y = 22 + ((i * 71) % 212);
    rcCtx.fillStyle =
      i % 4 === 0 ? '#eb9f2a' : i % 4 === 1 ? '#d94518' : i % 4 === 2 ? '#6e7e2e' : '#f2c14e';
    rcCtx.beginPath();
    rcCtx.arc(x, y, 4 + (i % 5), 0, Math.PI * 2);
    rcCtx.fill();
  }
  const redCarpetMap = reg(makeTex(rcC, maxAnisotropy, 1, 1));

  // 11. Ornate dark-brown & beige traditional Прихожая carpet (IMG_5536, IMG_5538, IMG_5542)
  const [brC, brCtx] = makeCanvas(256, 256);
  brCtx.fillStyle = '#1f1612';
  brCtx.fillRect(0, 0, 256, 256);
  brCtx.fillStyle = '#c8b89d';
  brCtx.fillRect(10, 10, 236, 236);
  brCtx.strokeStyle = '#38251a';
  brCtx.lineWidth = 10;
  brCtx.strokeRect(22, 22, 212, 212);
  brCtx.strokeStyle = '#9c8668';
  brCtx.lineWidth = 3;
  brCtx.strokeRect(32, 32, 192, 192);
  // Rich repeating traditional dark-brown & cream damask floral scrolls
  for (let gy = 48; gy <= 208; gy += 32) {
    for (let gx = 48; gx <= 208; gx += 32) {
      brCtx.fillStyle = (gx + gy) % 64 === 0 ? '#3a261b' : '#6c513c';
      brCtx.beginPath();
      brCtx.moveTo(gx, gy - 12);
      brCtx.lineTo(gx + 11, gy);
      brCtx.lineTo(gx, gy + 12);
      brCtx.lineTo(gx - 11, gy);
      brCtx.closePath();
      brCtx.fill();
      brCtx.fillStyle = '#dfd3be';
      brCtx.beginPath();
      brCtx.arc(gx, gy, 4, 0, Math.PI * 2);
      brCtx.fill();
    }
  }
  brCtx.strokeStyle = '#2d1c13';
  brCtx.lineWidth = 4;
  brCtx.beginPath();
  brCtx.ellipse(128, 128, 52, 68, 0, 0, Math.PI * 2);
  brCtx.stroke();
  brCtx.fillStyle = '#d7c9b0';
  brCtx.beginPath();
  brCtx.ellipse(128, 128, 28, 38, 0, 0, Math.PI * 2);
  brCtx.fill();
  brCtx.fillStyle = '#472f21';
  brCtx.beginPath();
  brCtx.arc(128, 128, 12, 0, Math.PI * 2);
  brCtx.fill();
  const brownRugMap = reg(makeTex(brC, maxAnisotropy, 1, 1));

  // 12. Kitchen warm vertical cream-beige striped wallpaper (IMG_5573..IMG_5577!)
  const [kwC, kwCtx] = makeCanvas(256, 256);
  kwCtx.fillStyle = '#ede7d5';
  kwCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    kwCtx.fillStyle = '#e0d8c2';
    kwCtx.fillRect(x, 0, 14, 256);
    kwCtx.fillStyle = '#c5bc9f';
    kwCtx.fillRect(x + 15, 0, 2, 256);
    kwCtx.fillStyle = '#f5f0e2';
    kwCtx.fillRect(x + 18, 0, 3, 256);
  }
  const kitchenWallMap = reg(makeTex(kwC, maxAnisotropy, 5, 1));

  // 13. Bathroom 1-to-1 glossy warm-white vertical tiles + burgundy-brown wainscot & diamond frieze + accent tiles (IMG_5566..IMG_5570!)
  const [btC, btCtx] = makeCanvas(512, 512);
  btCtx.fillStyle = '#d4cec6';
  btCtx.fillRect(0, 0, 512, 512);
  // Top 66% (y = 0..336): 5 rows x 6 cols of glossy warm-white vertical ceramic tiles
  const rowH = 67;
  const colW = 85;
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 6; col++) {
      const tx = col * colW + 2;
      const ty = r * rowH + 2;
      btCtx.fillStyle = (r + col) % 2 === 0 ? '#f6f4ee' : '#f2efe8';
      btCtx.fillRect(tx, ty, colW - 3, rowH - 3);
      // Glossy top sheen highlight
      btCtx.fillStyle = 'rgba(255,255,255,0.45)';
      btCtx.fillRect(tx, ty, colW - 3, 4);
      // Scattered ornate burgundy-cream diamond accent tiles (IMG_5567, IMG_5568, IMG_5569!)
      if ((r === 1 && col === 2) || (r === 2 && col === 5) || (r === 3 && col === 1)) {
        const ax = tx + 24;
        const ay = ty + 14;
        btCtx.fillStyle = '#5a231c';
        btCtx.fillRect(ax, ay, 34, 38);
        btCtx.strokeStyle = '#d9bea8';
        btCtx.lineWidth = 2;
        btCtx.strokeRect(ax + 3, ay + 3, 28, 32);
        btCtx.fillStyle = '#9c5a4a';
        btCtx.beginPath();
        btCtx.moveTo(ax + 17, ay + 7);
        btCtx.lineTo(ax + 26, ay + 19);
        btCtx.lineTo(ax + 17, ay + 31);
        btCtx.lineTo(ax + 8, ay + 19);
        btCtx.closePath();
        btCtx.fill();
      }
    }
  }
  // Thin decorative ornamental burgundy-cream frieze border (бордюр, y = 336..356)
  btCtx.fillStyle = '#e8dfd4';
  btCtx.fillRect(0, 336, 512, 20);
  btCtx.fillStyle = '#61251d';
  btCtx.fillRect(0, 337, 512, 3);
  btCtx.fillRect(0, 353, 512, 3);
  for (let fx = 8; fx < 512; fx += 24) {
    btCtx.fillStyle = '#7b3428';
    btCtx.beginPath();
    btCtx.moveTo(fx, 341);
    btCtx.lineTo(fx + 8, 346);
    btCtx.lineTo(fx, 351);
    btCtx.lineTo(fx - 8, 346);
    btCtx.closePath();
    btCtx.fill();
  }
  // Bottom 30% (y = 358..512): 2 rows of deep glossy burgundy-chocolate tiles
  for (let r = 0; r < 2; r++) {
    const ty = 358 + r * 77;
    for (let col = 0; col < 6; col++) {
      const tx = col * colW + 2;
      btCtx.fillStyle = (r + col) % 2 === 0 ? '#421914' : '#4a1e18';
      btCtx.fillRect(tx, ty, colW - 3, 74);
      btCtx.fillStyle = 'rgba(255,255,255,0.09)';
      btCtx.fillRect(tx, ty, colW - 3, 4);
    }
  }
  const bathTileMap = reg(makeTex(btC, maxAnisotropy, 1.5, 1));

  // 14. Toilet 1-to-1 wall finish: top 32% warm creamy-beige textured plaster + bottom 68% sky-blue/white horizontal wave tiles (IMG_5563..IMG_5565!)
  const [ttC, ttCtx] = makeCanvas(512, 512);
  // Top 32% (y = 0..164): warm creamy-beige plaster
  ttCtx.fillStyle = '#eadcc0';
  ttCtx.fillRect(0, 0, 512, 166);
  for (let i = 0; i < 650; i++) {
    ttCtx.fillStyle = i % 2 === 0 ? 'rgba(255,250,238,0.28)' : 'rgba(195,176,142,0.18)';
    ttCtx.fillRect((i * 47) % 512, (i * 29) % 164, 6, 4);
  }
  // Bottom 68% (y = 166..512): glossy sky-blue & white horizontal wavy ceramic tile bands
  const tileTopY = 166;
  const tileH = 512 - tileTopY;
  const waveGrad = ttCtx.createLinearGradient(0, tileTopY, 0, 512);
  waveGrad.addColorStop(0.0, '#72bddb');
  waveGrad.addColorStop(0.14, '#c7e5f2');
  waveGrad.addColorStop(0.28, '#46a3ca');
  waveGrad.addColorStop(0.42, '#b9e0f0');
  waveGrad.addColorStop(0.56, '#3996bf');
  waveGrad.addColorStop(0.72, '#a8d7ec');
  waveGrad.addColorStop(0.86, '#3f99c2');
  waveGrad.addColorStop(1.0, '#62b3d6');
  ttCtx.fillStyle = waveGrad;
  ttCtx.fillRect(0, tileTopY, 512, tileH);
  // Soft diagonal wave shimmer highlights across tiles
  for (let wy = tileTopY + 12; wy < 512; wy += 48) {
    ttCtx.fillStyle = 'rgba(255,255,255,0.24)';
    ttCtx.beginPath();
    ttCtx.moveTo(0, wy);
    ttCtx.bezierCurveTo(170, wy - 14, 340, wy + 14, 512, wy);
    ttCtx.lineTo(512, wy + 16);
    ttCtx.bezierCurveTo(340, wy + 30, 170, wy + 2, 0, wy + 16);
    ttCtx.closePath();
    ttCtx.fill();
  }
  // Crisp white grout lines on square tiles (8x6 grid in tiled region)
  ttCtx.strokeStyle = 'rgba(242,248,252,0.72)';
  ttCtx.lineWidth = 2.5;
  for (let y = tileTopY; y <= 512; y += 57.5) {
    ttCtx.beginPath();
    ttCtx.moveTo(0, y);
    ttCtx.lineTo(512, y);
    ttCtx.stroke();
  }
  for (let x = 0; x <= 512; x += 64) {
    ttCtx.beginPath();
    ttCtx.moveTo(x, tileTopY);
    ttCtx.lineTo(x, 512);
    ttCtx.stroke();
  }
  const toiletTileMap = reg(makeTex(ttC, maxAnisotropy, 1.0, 1));

  // 15. Subtle plaster bump
  const [bumpC, bCtx] = makeCanvas(128, 128);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const v = 116 + ((i * 29) % 24);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect((i * 37) % 128, (i * 53) % 128, 2, 2);
  }
  const plasterBump = reg(makeTex(bumpC, maxAnisotropy, 4, 4, false));

  // 16. Summer grass
  const [grC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#6c9253';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    gCtx.fillStyle = i % 2 === 0 ? '#789e5d' : '#5e8446';
    gCtx.fillRect((i * 47) % 256, (i * 83) % 256, 3, 5);
  }
  const grassMap = reg(makeTex(grC, maxAnisotropy, 16, 16));

  // 17. Winter snow ground
  const [snC, snCtx] = makeCanvas(256, 256);
  snCtx.fillStyle = '#e7eff7';
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    snCtx.fillStyle = i % 2 === 0 ? '#f4f8fc' : '#d8e4f0';
    snCtx.fillRect((i * 41) % 256, (i * 67) % 256, 5, 4);
  }
  const snowMap = reg(makeTex(snC, maxAnisotropy, 14, 14));

  // 18. Corrugated dark slate/metal roof
  const [rfC, rfCtx] = makeCanvas(256, 256);
  rfCtx.fillStyle = '#384049';
  rfCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    rfCtx.fillStyle = '#47515c';
    rfCtx.fillRect(x, 0, 6, 256);
    rfCtx.fillStyle = '#2a3037';
    rfCtx.fillRect(x + 8, 0, 4, 256);
  }
  const roofMap = reg(makeTex(rfC, maxAnisotropy, 6, 3));

  // 19. Authentic Street Sign: "2 нче Центральная ур. / ул. Центральная 2-я | 12" (IMG_5486)
  const [signC, sCtx] = makeCanvas(512, 144);
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, 512, 144);
  sCtx.fillStyle = '#183768';
  sCtx.fillRect(8, 8, 496, 128);
  sCtx.strokeStyle = '#ffffff';
  sCtx.lineWidth = 4;
  sCtx.strokeRect(14, 14, 484, 116);
  sCtx.beginPath();
  sCtx.moveTo(378, 14);
  sCtx.lineTo(378, 130);
  sCtx.stroke();
  sCtx.fillStyle = '#ffffff';
  sCtx.font = 'bold 28px sans-serif';
  sCtx.fillText('2 нче Центральная ур.', 28, 56);
  sCtx.font = 'bold 31px sans-serif';
  sCtx.fillText('ул. Центральная 2-я', 28, 102);
  sCtx.font = 'bold 74px sans-serif';
  sCtx.fillText('12', 396, 98);
  const streetSignMap = reg(makeTex(signC, maxAnisotropy, 1, 1));

  // 20. Gold-on-dark calligraphy plaque above entrance door (IMG_5490)
  const [calC, calCtx] = makeCanvas(512, 180);
  calCtx.fillStyle = '#5c4327';
  calCtx.fillRect(0, 0, 512, 180);
  calCtx.fillStyle = '#1d1b18';
  calCtx.fillRect(16, 16, 480, 148);
  calCtx.strokeStyle = '#c8a355';
  calCtx.lineWidth = 4;
  calCtx.strokeRect(24, 24, 464, 132);
  calCtx.beginPath();
  calCtx.arc(76, 90, 34, 0, Math.PI * 2);
  calCtx.arc(436, 90, 34, 0, Math.PI * 2);
  calCtx.stroke();
  // Decorative calligraphic gold wave lines
  calCtx.strokeStyle = '#dfc076';
  calCtx.lineWidth = 3;
  for (let row = 0; row < 4; row++) {
    const y = 56 + row * 22;
    calCtx.beginPath();
    calCtx.moveTo(132, y);
    for (let x = 140; x <= 380; x += 20) {
      calCtx.quadraticCurveTo(x - 10, y - 8 + (x % 3) * 4, x, y);
    }
    calCtx.stroke();
  }
  const calligraphyMap = reg(makeTex(calC, maxAnisotropy, 1, 1));

  // 21. Real Room Paintings (River landscape, Bridge valley, Forest lake)
  const makePainting = (
    skyTop: string,
    skyBot: string,
    hillColor: string,
    waterColor: string,
    treeColor: string,
  ) => {
    const [pc, p] = makeCanvas(384, 256);
    const sg = p.createLinearGradient(0, 0, 0, 135);
    sg.addColorStop(0, skyTop);
    sg.addColorStop(1, skyBot);
    p.fillStyle = sg;
    p.fillRect(0, 0, 384, 256);
    p.fillStyle = hillColor;
    p.beginPath();
    p.moveTo(0, 150);
    p.quadraticCurveTo(110, 100, 210, 138);
    p.quadraticCurveTo(310, 95, 384, 142);
    p.lineTo(384, 256);
    p.lineTo(0, 256);
    p.closePath();
    p.fill();
    p.fillStyle = waterColor;
    p.beginPath();
    p.moveTo(160, 148);
    p.quadraticCurveTo(195, 195, 120, 256);
    p.lineTo(255, 256);
    p.quadraticCurveTo(220, 195, 225, 148);
    p.closePath();
    p.fill();
    p.fillStyle = treeColor;
    for (const [tx, ty, tr] of [[52, 124, 34], [95, 134, 26], [308, 112, 42], [352, 128, 30]]) {
      p.beginPath();
      p.arc(tx, ty, tr, 0, Math.PI * 2);
      p.fill();
    }
    return reg(makeTex(pc, maxAnisotropy, 1, 1));
  };

  // Detailed sunlit blue river & oak trees painting (West wall of Зал, IMG_5593, IMG_5595, IMG_5596)
  const [prC, prCtx] = makeCanvas(512, 320);
  const prSky = prCtx.createLinearGradient(0, 0, 0, 180);
  prSky.addColorStop(0, '#4f7fb3');
  prSky.addColorStop(0.55, '#9ab8d8');
  prSky.addColorStop(1, '#dce3dc');
  prCtx.fillStyle = prSky;
  prCtx.fillRect(0, 0, 512, 180);
  // Soft clouds
  prCtx.fillStyle = 'rgba(255,252,245,0.62)';
  for (const [cx, cy, rx, ry] of [[95, 58, 62, 18], [210, 44, 78, 22], [360, 62, 58, 16]]) {
    prCtx.beginPath();
    prCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    prCtx.fill();
  }
  // Distant misty ridge
  prCtx.fillStyle = '#6f8268';
  prCtx.beginPath();
  prCtx.moveTo(0, 180);
  prCtx.quadraticCurveTo(140, 130, 290, 162);
  prCtx.quadraticCurveTo(420, 136, 512, 174);
  prCtx.lineTo(512, 220);
  prCtx.lineTo(0, 220);
  prCtx.closePath();
  prCtx.fill();
  // Meadow banks
  prCtx.fillStyle = '#4e6334';
  prCtx.fillRect(0, 174, 512, 146);
  prCtx.fillStyle = '#8b8048';
  prCtx.beginPath();
  prCtx.moveTo(0, 240);
  prCtx.quadraticCurveTo(120, 200, 210, 260);
  prCtx.lineTo(0, 320);
  prCtx.closePath();
  prCtx.fill();
  // Winding reflective blue river
  const rvG = prCtx.createLinearGradient(0, 180, 0, 320);
  rvG.addColorStop(0, '#a6bed4');
  rvG.addColorStop(0.5, '#5982ac');
  rvG.addColorStop(1, '#314f6e');
  prCtx.fillStyle = rvG;
  prCtx.beginPath();
  prCtx.moveTo(220, 176);
  prCtx.quadraticCurveTo(280, 210, 195, 252);
  prCtx.quadraticCurveTo(140, 285, 260, 320);
  prCtx.lineTo(395, 320);
  prCtx.quadraticCurveTo(285, 280, 305, 232);
  prCtx.quadraticCurveTo(315, 195, 252, 176);
  prCtx.closePath();
  prCtx.fill();
  // Lush right-bank oak trees & reflections
  for (const [tx, ty, r, col] of [
    [405, 136, 48, '#2b4222'],
    [458, 122, 54, '#24381c'],
    [352, 154, 34, '#3a5429'],
    [420, 152, 30, '#4f6834'],
    [62, 162, 36, '#364d26'],
    [22, 148, 42, '#273a1d'],
  ] as [number, number, number, string][]) {
    prCtx.fillStyle = col;
    prCtx.beginPath();
    prCtx.arc(tx, ty, r, 0, Math.PI * 2);
    prCtx.fill();
  }
  // Golden sunlight shore highlights
  prCtx.fillStyle = 'rgba(218, 200, 138, 0.55)';
  prCtx.fillRect(0, 286, 175, 14);
  prCtx.fillRect(350, 268, 162, 16);
  const paintingRiverMap = reg(makeTex(prC, maxAnisotropy, 1, 1));

  // Detailed stone arch bridge & ruins painting (East wall of Зал, IMG_5592, IMG_5594, IMG_5597, IMG_5598)
  const [bridgePaintC, bridgePaintCtx] = makeCanvas(512, 320);
  const bridgeSky = bridgePaintCtx.createLinearGradient(0, 0, 0, 175);
  bridgeSky.addColorStop(0, '#626f78');
  bridgeSky.addColorStop(0.6, '#aba99b');
  bridgeSky.addColorStop(1, '#d8d2be');
  bridgePaintCtx.fillStyle = bridgeSky;
  bridgePaintCtx.fillRect(0, 0, 512, 175);
  // Distant dark moody mountain slope
  bridgePaintCtx.fillStyle = '#4c523b';
  bridgePaintCtx.beginPath();
  bridgePaintCtx.moveTo(0, 165);
  bridgePaintCtx.quadraticCurveTo(130, 96, 260, 138);
  bridgePaintCtx.quadraticCurveTo(385, 86, 512, 146);
  bridgePaintCtx.lineTo(512, 230);
  bridgePaintCtx.lineTo(0, 230);
  bridgePaintCtx.closePath();
  bridgePaintCtx.fill();
  // Dark olive hillside
  bridgePaintCtx.fillStyle = '#383d28';
  bridgePaintCtx.beginPath();
  bridgePaintCtx.moveTo(0, 195);
  bridgePaintCtx.quadraticCurveTo(210, 152, 512, 204);
  bridgePaintCtx.lineTo(512, 320);
  bridgePaintCtx.lineTo(0, 320);
  bridgePaintCtx.closePath();
  bridgePaintCtx.fill();
  // Water channel passing under the stone bridge
  const bridgeWaterGrad = bridgePaintCtx.createLinearGradient(0, 210, 0, 320);
  bridgeWaterGrad.addColorStop(0, '#8d9699');
  bridgeWaterGrad.addColorStop(0.5, '#4b5a60');
  bridgeWaterGrad.addColorStop(1, '#2a3538');
  bridgePaintCtx.fillStyle = bridgeWaterGrad;
  bridgePaintCtx.beginPath();
  bridgePaintCtx.moveTo(110, 215);
  bridgePaintCtx.lineTo(430, 215);
  bridgePaintCtx.lineTo(490, 320);
  bridgePaintCtx.lineTo(75, 320);
  bridgePaintCtx.closePath();
  bridgePaintCtx.fill();
  // Old stone castle/mill ruin on left bank
  bridgePaintCtx.fillStyle = '#756a56';
  bridgePaintCtx.fillRect(36, 108, 72, 118);
  bridgePaintCtx.fillStyle = '#574e3d';
  bridgePaintCtx.fillRect(92, 128, 34, 98);
  bridgePaintCtx.fillStyle = '#b4a58b';
  bridgePaintCtx.fillRect(42, 114, 16, 108);
  // Multi-arch stone bridge spanning the river
  bridgePaintCtx.fillStyle = '#8b7f68';
  bridgePaintCtx.fillRect(108, 178, 316, 22);
  bridgePaintCtx.fillStyle = '#5e5544';
  bridgePaintCtx.fillRect(108, 198, 316, 36);
  // Bridge piers & dark arch openings
  for (const ax of [158, 228, 298, 368]) {
    bridgePaintCtx.fillStyle = '#252822';
    bridgePaintCtx.beginPath();
    bridgePaintCtx.arc(ax, 234, 24, Math.PI, 0);
    bridgePaintCtx.fill();
    bridgePaintCtx.fillStyle = '#a0957c';
    bridgePaintCtx.fillRect(ax - 35, 196, 12, 42);
  }
  // Light top stone parapet railing
  bridgePaintCtx.fillStyle = '#bfb398';
  bridgePaintCtx.fillRect(108, 174, 316, 6);
  // Dark foreground framing bushes
  bridgePaintCtx.fillStyle = '#24291b';
  bridgePaintCtx.beginPath();
  bridgePaintCtx.arc(28, 260, 56, 0, Math.PI * 2);
  bridgePaintCtx.arc(478, 268, 62, 0, Math.PI * 2);
  bridgePaintCtx.fill();
  const paintingBridgeMap = reg(makeTex(bridgePaintC, maxAnisotropy, 1, 1));
  const paintingForestMap = makePainting('#8e8570', '#c7beaa', '#473e30', '#5a635e', '#322b20');

  // 22. Corrugated grey metal back fence (профлист, IMG_5524)
  const [gfC, gfCtx] = makeCanvas(256, 256);
  gfCtx.fillStyle = '#8b949c';
  gfCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    gfCtx.fillStyle = 'rgba(255,255,255,0.16)';
    gfCtx.fillRect(x, 0, 5, 256);
    gfCtx.fillStyle = 'rgba(20,28,36,0.22)';
    gfCtx.fillRect(x + 7, 0, 6, 256);
  }
  const greyFenceMap = reg(makeTex(gfC, maxAnisotropy, 12, 1));

  // 23. Weathered ribbed greenhouse polycarbonate (парник, IMG_5524)
  const [pcC, pcCtx] = makeCanvas(256, 256);
  pcCtx.fillStyle = '#aeb7b3';
  pcCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    pcCtx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(65,75,70,0.15)';
    pcCtx.fillRect(x, 0, 3, 256);
  }
  pcCtx.fillStyle = 'rgba(90,95,88,0.18)';
  pcCtx.fillRect(0, 185, 256, 71);
  const polycarbonateMap = reg(makeTex(pcC, maxAnisotropy, 4, 2));

  // 24. Beige porcelain porch steps tile (IMG_5520)
  const [ptC, ptCtx] = makeCanvas(256, 256);
  ptCtx.fillStyle = '#b49e8c';
  ptCtx.fillRect(0, 0, 256, 256);
  ptCtx.strokeStyle = '#7c6a5d';
  ptCtx.lineWidth = 4;
  for (let i = 0; i <= 256; i += 64) {
    ptCtx.beginPath();
    ptCtx.moveTo(i, 0);
    ptCtx.lineTo(i, 256);
    ptCtx.stroke();
    ptCtx.beginPath();
    ptCtx.moveTo(0, i);
    ptCtx.lineTo(256, i);
    ptCtx.stroke();
  }
  const porchTileMap = reg(makeTex(ptC, maxAnisotropy, 2, 2));

  // 25. Tambur light-grey vertical wood-grain PVC/MDF wall & ceiling panels (IMG_5527, IMG_5528, IMG_5529)
  const [tpC, tpCtx] = makeCanvas(256, 256);
  tpCtx.fillStyle = '#bbbcba';
  tpCtx.fillRect(0, 0, 256, 256);
  const panelCount = 4;
  const panelW = 256 / panelCount;
  const panelShades = ['#bcbdb9', '#c3c4c0', '#b7b8b5', '#c0c1be'];
  for (let p = 0; p < panelCount; p++) {
    tpCtx.fillStyle = panelShades[p % panelShades.length];
    tpCtx.fillRect(p * panelW + 1, 0, panelW - 2, 256);
    // Soft vertical brushed wood-grain lines
    for (let s = 0; s < 14; s++) {
      const sx = p * panelW + 3 + ((s * 9 + p * 7) % (panelW - 6));
      tpCtx.fillStyle = s % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(72,74,72,0.1)';
      tpCtx.fillRect(sx, 0, 1.5, 256);
    }
    // Crisp narrow vertical panel joint seam
    tpCtx.fillStyle = '#8b8d8a';
    tpCtx.fillRect(p * panelW, 0, 1.5, 256);
  }
  const tamburPanelMap = reg(makeTex(tpC, maxAnisotropy, 3.2, 1.4));

  // 26. Tambur burgundy entrance runner mat with green-white striped borders (IMG_5527, IMG_5528)
  const [bmC, bmCtx] = makeCanvas(256, 256);
  bmCtx.fillStyle = '#6c1824';
  bmCtx.fillRect(0, 0, 256, 256);
  // Subtle woven nap noise
  for (let i = 0; i < 420; i++) {
    bmCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(20,0,5,0.08)';
    bmCtx.fillRect((i * 43) % 256, (i * 67) % 256, 4, 2);
  }
  // Left & right green-and-white striped borders
  const drawStripeBorder = (x0: number) => {
    bmCtx.fillStyle = '#24583c';
    bmCtx.fillRect(x0, 0, 26, 256);
    bmCtx.fillStyle = '#d7dad5';
    bmCtx.fillRect(x0 + 5, 0, 4, 256);
    bmCtx.fillRect(x0 + 17, 0, 4, 256);
    bmCtx.fillStyle = '#3b7a57';
    bmCtx.fillRect(x0 + 10, 0, 6, 256);
  };
  drawStripeBorder(0);
  drawStripeBorder(230);
  // Subtle cream fringe along top & bottom edges
  bmCtx.fillStyle = '#d9d4c8';
  for (let fx = 4; fx < 252; fx += 6) {
    bmCtx.fillRect(fx, 0, 2, 7);
    bmCtx.fillRect(fx, 249, 2, 7);
  }
  const burgundyMatMap = reg(makeTex(bmC, maxAnisotropy, 1, 1));

  // 27. Carved warm walnut wooden interior door leaf with oval arched panel (IMG_5529)
  const [cwC, cwCtx] = makeCanvas(256, 512);
  cwCtx.fillStyle = '#733e1c';
  cwCtx.fillRect(0, 0, 256, 512);
  // Subtle vertical walnut grain
  for (let x = 0; x < 256; x += 4) {
    cwCtx.fillStyle = x % 8 === 0 ? 'rgba(42,18,6,0.16)' : 'rgba(180,108,52,0.12)';
    cwCtx.fillRect(x, 0, 2, 512);
  }
  // Outer carved molding rectangle
  cwCtx.strokeStyle = '#3f1e0b';
  cwCtx.lineWidth = 8;
  cwCtx.strokeRect(20, 24, 216, 464);
  cwCtx.strokeStyle = '#99582c';
  cwCtx.lineWidth = 3;
  cwCtx.strokeRect(26, 30, 204, 452);
  // Upper large oval arched medallion (exact signature shape from IMG_5529!)
  cwCtx.fillStyle = '#824722';
  cwCtx.beginPath();
  cwCtx.ellipse(128, 195, 68, 128, 0, 0, Math.PI * 2);
  cwCtx.fill();
  cwCtx.strokeStyle = '#3c1b09';
  cwCtx.lineWidth = 7;
  cwCtx.stroke();
  cwCtx.strokeStyle = '#a46133';
  cwCtx.lineWidth = 3;
  cwCtx.beginPath();
  cwCtx.ellipse(128, 195, 58, 116, 0, 0, Math.PI * 2);
  cwCtx.stroke();
  // Lower twin carved inset panels
  for (const px of [38, 136]) {
    cwCtx.fillStyle = '#7d4420';
    cwCtx.fillRect(px, 354, 82, 112);
    cwCtx.strokeStyle = '#3c1b09';
    cwCtx.lineWidth = 5;
    cwCtx.strokeRect(px, 354, 82, 112);
    cwCtx.strokeStyle = '#9f5d30';
    cwCtx.lineWidth = 2;
    cwCtx.strokeRect(px + 6, 360, 70, 100);
  }
  const carvedWoodDoorMap = reg(makeTex(cwC, maxAnisotropy, 1, 1));

  // 27b. Warm reddish-walnut arched-panel interior wooden door (IMG_5537, IMG_5541, IMG_5542!)
  const [awC, awCtx] = makeCanvas(256, 512);
  awCtx.fillStyle = '#7c3f1c';
  awCtx.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 4) {
    awCtx.fillStyle = x % 8 === 0 ? 'rgba(42,16,5,0.16)' : 'rgba(195,120,58,0.12)';
    awCtx.fillRect(x, 0, 2, 512);
  }
  // Upper cathedral-arched inset panel
  const drawArchPanel = (yTop: number, yBot: number, archH: number) => {
    awCtx.fillStyle = '#8b4a24';
    awCtx.beginPath();
    awCtx.moveTo(36, yBot);
    awCtx.lineTo(36, yTop + archH);
    awCtx.quadraticCurveTo(128, yTop - archH * 0.45, 220, yTop + archH);
    awCtx.lineTo(220, yBot);
    awCtx.closePath();
    awCtx.fill();
    awCtx.strokeStyle = '#3f1c09';
    awCtx.lineWidth = 6;
    awCtx.stroke();
    awCtx.strokeStyle = '#ab6636';
    awCtx.lineWidth = 2.5;
    awCtx.beginPath();
    awCtx.moveTo(44, yBot - 8);
    awCtx.lineTo(44, yTop + archH + 6);
    awCtx.quadraticCurveTo(128, yTop - archH * 0.25, 212, yTop + archH + 6);
    awCtx.lineTo(212, yBot - 8);
    awCtx.closePath();
    awCtx.stroke();
  };
  drawArchPanel(42, 315, 36);
  drawArchPanel(345, 472, 22);
  const archedWoodDoorMap = reg(makeTex(awC, maxAnisotropy, 1, 1));

  // 27c. Warm honey vertical pine вагонка wall & sauna door paneling (IMG_5540, IMG_5541!)
  const [vgC, vgCtx] = makeCanvas(256, 256);
  vgCtx.fillStyle = '#be7c3e';
  vgCtx.fillRect(0, 0, 256, 256);
  const slats = 6;
  const slatW = 256 / slats;
  const slatTones = ['#c58344', '#b87638', '#cc8c4d', '#ba793b', '#c28141', '#b47234'];
  for (let i = 0; i < slats; i++) {
    vgCtx.fillStyle = slatTones[i % slatTones.length];
    vgCtx.fillRect(i * slatW + 2, 0, slatW - 4, 256);
    // Pine wood grain & occasional warm knot
    vgCtx.strokeStyle = 'rgba(92,46,14,0.16)';
    vgCtx.lineWidth = 1.4;
    for (let g = 0; g < 6; g++) {
      const gx = i * slatW + 5 + ((g * 7 + i * 5) % (slatW - 10));
      vgCtx.beginPath();
      vgCtx.moveTo(gx, 0);
      vgCtx.bezierCurveTo(gx + 2, 90, gx - 2, 175, gx, 256);
      vgCtx.stroke();
    }
    if (i % 2 === 0) {
      vgCtx.fillStyle = 'rgba(85,42,14,0.34)';
      vgCtx.beginPath();
      vgCtx.ellipse(i * slatW + slatW * 0.52, 54 + i * 34, 4, 7, 0.2, 0, Math.PI * 2);
      vgCtx.fill();
    }
    // Deep tongue-and-groove V-seam
    vgCtx.fillStyle = '#6f3e19';
    vgCtx.fillRect(i * slatW, 0, 2.5, 256);
    vgCtx.fillStyle = 'rgba(255,220,175,0.18)';
    vgCtx.fillRect(i * slatW + 2.5, 0, 1.5, 256);
  }
  const vagonkaMap = reg(makeTex(vgC, maxAnisotropy, 2.6, 1.4));

  // 27d. Large crisp light-grey square ceramic floor tile for Предбанник (IMG_5540, IMG_5541!)
  const [pbC, pbCtx] = makeCanvas(256, 256);
  pbCtx.fillStyle = '#5a5f63';
  pbCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 2; r++) {
    for (let col = 0; col < 2; col++) {
      pbCtx.fillStyle = (r + col) % 2 === 0 ? '#bfc3c5' : '#b7bbbe';
      pbCtx.fillRect(col * 128 + 3, r * 128 + 3, 122, 122);
      pbCtx.fillStyle = 'rgba(255,255,255,0.08)';
      pbCtx.fillRect(col * 128 + 3, r * 128 + 3, 122, 5);
    }
  }
  const predbannikTileMap = reg(makeTex(pbC, maxAnisotropy, 3.2, 3.2));

  // 27e. Oval beige herringbone-woven Hall rug with burgundy-brown floral scrolls & scalloped border (IMG_5555, IMG_5561!)
  const [orC, orCtx] = makeCanvas(256, 512);
  orCtx.fillStyle = '#c8ba96';
  orCtx.fillRect(0, 0, 256, 512);
  // Herringbone braided woven texture
  for (let y = 0; y < 512; y += 8) {
    for (let x = 0; x < 256; x += 12) {
      orCtx.fillStyle = (x / 12 + y / 8) % 2 === 0 ? '#b7a67e' : '#d6c9a8';
      orCtx.fillRect(x, y, 10, 6);
    }
  }
  // Double oval burgundy-brown borders
  orCtx.strokeStyle = '#6f2e22';
  orCtx.lineWidth = 8;
  orCtx.beginPath();
  orCtx.ellipse(128, 256, 114, 240, 0, 0, Math.PI * 2);
  orCtx.stroke();
  orCtx.strokeStyle = '#8b7352';
  orCtx.lineWidth = 4;
  orCtx.beginPath();
  orCtx.ellipse(128, 256, 98, 222, 0, 0, Math.PI * 2);
  orCtx.stroke();
  // End floral medallions (like IMG_5555!)
  for (const cy of [104, 408]) {
    orCtx.fillStyle = '#75462d';
    orCtx.beginPath();
    orCtx.ellipse(128, cy, 34, 48, 0.35, 0, Math.PI * 2);
    orCtx.fill();
    orCtx.fillStyle = '#dfd3b5';
    orCtx.beginPath();
    orCtx.ellipse(128, cy, 18, 26, -0.25, 0, Math.PI * 2);
    orCtx.fill();
    orCtx.fillStyle = '#8e3828';
    orCtx.beginPath();
    orCtx.arc(128, cy, 9, 0, Math.PI * 2);
    orCtx.fill();
  }
  const hallOvalRugMap = reg(makeTex(orC, maxAnisotropy, 1, 1));

  // 27f. Grey/charcoal/cream geometric patterned upholstery for Hall folding sofa (IMG_5555, IMG_5558, IMG_5559!)
  const [hsC, hsCtx] = makeCanvas(256, 256);
  hsCtx.fillStyle = '#9b9a96';
  hsCtx.fillRect(0, 0, 256, 256);
  const sofaShades = ['#c6c3bc', '#66635e', '#3c3a37', '#aba79f', '#7e7a74'];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const x = col * 32;
      const y = row * 32;
      hsCtx.fillStyle = sofaShades[(row * 3 + col * 5) % sofaShades.length];
      hsCtx.beginPath();
      hsCtx.moveTo(x + 2, y + 4);
      hsCtx.lineTo(x + 28, y + 2);
      hsCtx.lineTo(x + 30, y + 26);
      hsCtx.lineTo(x + 4, y + 30);
      hsCtx.closePath();
      hsCtx.fill();
      hsCtx.strokeStyle = '#2c2a28';
      hsCtx.lineWidth = 1.6;
      hsCtx.strokeRect(x + 7, y + 7, 16, 16);
      hsCtx.fillStyle = (row + col) % 2 === 0 ? '#dbd8d0' : '#4a4642';
      hsCtx.fillRect(x + 11, y + 11, 8, 8);
    }
  }
  const hallSofaMap = reg(makeTex(hsC, maxAnisotropy, 3.2, 1.8));

  // 27g. Warm honey/orange-oak arched-panel interior door for beveled Туалет door (IMG_5561, IMG_5562, IMG_5558!)
  const [odC, odCtx] = makeCanvas(256, 512);
  odCtx.fillStyle = '#a4571c';
  odCtx.fillRect(0, 0, 256, 512);
  for (let x = 0; x < 256; x += 4) {
    odCtx.fillStyle = x % 8 === 0 ? 'rgba(72,30,6,0.14)' : 'rgba(235,152,68,0.16)';
    odCtx.fillRect(x, 0, 2, 512);
  }
  const drawOakArch = (yTop: number, yBot: number, archH: number) => {
    odCtx.fillStyle = '#b46222';
    odCtx.beginPath();
    odCtx.moveTo(36, yBot);
    odCtx.lineTo(36, yTop + archH);
    odCtx.quadraticCurveTo(128, yTop - archH * 0.45, 220, yTop + archH);
    odCtx.lineTo(220, yBot);
    odCtx.closePath();
    odCtx.fill();
    odCtx.strokeStyle = '#5e2c0b';
    odCtx.lineWidth = 6;
    odCtx.stroke();
    odCtx.strokeStyle = '#d4823b';
    odCtx.lineWidth = 2.5;
    odCtx.beginPath();
    odCtx.moveTo(44, yBot - 8);
    odCtx.lineTo(44, yTop + archH + 6);
    odCtx.quadraticCurveTo(128, yTop - archH * 0.25, 212, yTop + archH + 6);
    odCtx.lineTo(212, yBot - 8);
    odCtx.closePath();
    odCtx.stroke();
  };
  drawOakArch(42, 315, 36);
  drawOakArch(345, 472, 22);
  const oakArchedDoorMap = reg(makeTex(odC, maxAnisotropy, 1, 1));

  // 27h. Bright pink rose floral canvas leaning on Hall carved dresser (IMG_5559, IMG_5561!)
  const [pfC, pfCtx] = makeCanvas(256, 256);
  pfCtx.fillStyle = '#f2b8cb';
  pfCtx.fillRect(0, 0, 256, 256);
  const petals: [number, number, number, string][] = [
    [95, 115, 62, '#d8386d'],
    [168, 128, 56, '#e65889'],
    [130, 82, 48, '#f47ca5'],
    [122, 165, 50, '#c2265a'],
    [60, 178, 38, '#4e7c44'],
    [200, 74, 34, '#3d6b38'],
  ];
  for (const [px, py, pr, col] of petals) {
    pfCtx.fillStyle = col;
    pfCtx.beginPath();
    pfCtx.arc(px, py, pr, 0, Math.PI * 2);
    pfCtx.fill();
    pfCtx.fillStyle = 'rgba(255,240,245,0.28)';
    pfCtx.beginPath();
    pfCtx.arc(px - pr * 0.2, py - pr * 0.2, pr * 0.45, 0, Math.PI * 2);
    pfCtx.fill();
  }
  const hallPinkFloralMap = reg(makeTex(pfC, maxAnisotropy, 1, 1));

  // 27i. White framed certificate standing in front of pink floral canvas on dresser (IMG_5559, IMG_5561!)
  const [hcC, hcCtx] = makeCanvas(256, 192);
  hcCtx.fillStyle = '#f7f6f2';
  hcCtx.fillRect(0, 0, 256, 192);
  hcCtx.strokeStyle = '#c89d4e';
  hcCtx.lineWidth = 10;
  hcCtx.strokeRect(14, 14, 228, 164);
  hcCtx.fillStyle = '#4e4840';
  hcCtx.fillRect(62, 42, 132, 12);
  hcCtx.fillStyle = '#8b8378';
  for (let ly = 72; ly <= 132; ly += 16) {
    hcCtx.fillRect(48, ly, 160, 6);
  }
  hcCtx.fillStyle = '#b9363e';
  hcCtx.beginPath();
  hcCtx.arc(192, 148, 12, 0, Math.PI * 2);
  hcCtx.fill();
  const hallCertMap = reg(makeTex(hcC, maxAnisotropy, 1, 1));

  // 27j. Dark chocolate-brown diagonal square floor tiles inside Ванная (IMG_5562!)
  const [bdC, bdCtx] = makeCanvas(256, 256);
  bdCtx.fillStyle = '#4d2219';
  bdCtx.fillRect(0, 0, 256, 256);
  bdCtx.strokeStyle = '#9c8675';
  bdCtx.lineWidth = 3;
  for (let k = -256; k <= 512; k += 64) {
    bdCtx.beginPath();
    bdCtx.moveTo(k, 0);
    bdCtx.lineTo(k + 256, 256);
    bdCtx.stroke();
    bdCtx.beginPath();
    bdCtx.moveTo(k, 256);
    bdCtx.lineTo(k + 256, 0);
    bdCtx.stroke();
  }
  const bathFloorDiagMap = reg(makeTex(bdC, maxAnisotropy, 2.5, 2.5));

  // 27k. Light sky-blue marbled ceramic floor tiles inside Туалет (IMG_5564!)
  const [tfC, tfCtx] = makeCanvas(256, 256);
  tfCtx.fillStyle = '#8ec0da';
  tfCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      tfCtx.fillStyle = (r + c) % 2 === 0 ? '#97c7df' : '#85b8d4';
      tfCtx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
      tfCtx.fillStyle = 'rgba(255,255,255,0.16)';
      tfCtx.fillRect(c * 64 + 6, r * 64 + 6, 24, 16);
    }
  }
  const toiletFloorMap = reg(makeTex(tfC, maxAnisotropy, 2, 2));

  // 27l. Dark olive-brown & cream ornate floral medallion rug inside Туалет (IMG_5563, IMG_5564, IMG_5565!)
  const [trC, trCtx] = makeCanvas(256, 256);
  trCtx.fillStyle = '#3d3325';
  trCtx.fillRect(0, 0, 256, 256);
  trCtx.strokeStyle = '#c4b18e';
  trCtx.lineWidth = 10;
  trCtx.strokeRect(12, 12, 232, 232);
  trCtx.strokeStyle = '#5e4b32';
  trCtx.lineWidth = 5;
  trCtx.strokeRect(24, 24, 208, 208);
  // Central ornate cream & brown floral medallion
  trCtx.fillStyle = '#ccb996';
  trCtx.beginPath();
  trCtx.ellipse(128, 128, 72, 84, 0, 0, Math.PI * 2);
  trCtx.fill();
  trCtx.fillStyle = '#4a3d2b';
  trCtx.beginPath();
  trCtx.ellipse(128, 128, 42, 50, 0, 0, Math.PI * 2);
  trCtx.fill();
  trCtx.fillStyle = '#dfd0b2';
  trCtx.beginPath();
  trCtx.arc(128, 128, 22, 0, Math.PI * 2);
  trCtx.fill();
  // Corner floral accents
  for (const [cx, cy] of [
    [52, 52],
    [204, 52],
    [52, 204],
    [204, 204],
  ]) {
    trCtx.fillStyle = '#b9a37e';
    trCtx.beginPath();
    trCtx.arc(cx, cy, 16, 0, Math.PI * 2);
    trCtx.fill();
  }
  const toiletRugMap = reg(makeTex(trC, maxAnisotropy, 1, 1));

  // 27m. Beige-grey geometric woven bath mat with dark-brown double border (IMG_5566, IMG_5567!)
  const [bathMatC, bathMatCtx] = makeCanvas(256, 256);
  bathMatCtx.fillStyle = '#b8ae9f';
  bathMatCtx.fillRect(0, 0, 256, 256);
  bathMatCtx.strokeStyle = '#2d241f';
  bathMatCtx.lineWidth = 14;
  bathMatCtx.strokeRect(10, 10, 236, 236);
  bathMatCtx.strokeStyle = '#dfd8cd';
  bathMatCtx.lineWidth = 4;
  bathMatCtx.strokeRect(22, 22, 212, 212);
  bathMatCtx.strokeStyle = '#3a3029';
  bathMatCtx.lineWidth = 6;
  bathMatCtx.strokeRect(30, 30, 196, 196);
  // Subtle woven geometric diamond/grid center
  for (let y = 38; y < 216; y += 14) {
    for (let x = 38; x < 216; x += 14) {
      bathMatCtx.fillStyle = (Math.floor(x / 14) + Math.floor(y / 14)) % 2 === 0 ? '#9e9588' : '#cec5b8';
      bathMatCtx.fillRect(x, y, 11, 11);
      bathMatCtx.fillStyle = '#534941';
      bathMatCtx.fillRect(x + 4, y + 4, 3, 3);
    }
  }
  const bathMatMap = reg(makeTex(bathMatC, maxAnisotropy, 1, 1));

  // 27n. Silver-grey ATLANT Smart Action front-loading washing machine control panel (IMG_5568!)
  const [afC, afCtx] = makeCanvas(256, 96);
  afCtx.fillStyle = '#b9bec2';
  afCtx.fillRect(0, 0, 256, 96);
  // Left detergent drawer
  afCtx.fillStyle = '#c8cdd1';
  afCtx.fillRect(8, 10, 74, 72);
  afCtx.strokeStyle = '#6f757a';
  afCtx.lineWidth = 2;
  afCtx.strokeRect(8, 10, 74, 72);
  afCtx.fillStyle = '#1f262c';
  afCtx.font = 'bold 11px sans-serif';
  afCtx.fillText('ATLANT', 16, 30);
  afCtx.fillStyle = '#545c63';
  afCtx.fillRect(14, 42, 62, 10);
  // Center program dial
  afCtx.fillStyle = '#34393e';
  afCtx.beginPath();
  afCtx.arc(128, 48, 22, 0, Math.PI * 2);
  afCtx.fill();
  afCtx.fillStyle = '#d8dde0';
  afCtx.beginPath();
  afCtx.arc(128, 48, 16, 0, Math.PI * 2);
  afCtx.fill();
  // Right black LED digital display + circular buttons
  afCtx.fillStyle = '#15181c';
  afCtx.fillRect(172, 24, 70, 26);
  afCtx.fillStyle = '#4ad496';
  afCtx.font = 'bold 13px monospace';
  afCtx.fillText('0:45', 192, 42);
  for (let bx = 176; bx <= 236; bx += 12) {
    afCtx.fillStyle = '#7c838a';
    afCtx.beginPath();
    afCtx.arc(bx, 66, 4.5, 0, Math.PI * 2);
    afCtx.fill();
  }
  const atlantFrontMap = reg(makeTex(afC, maxAnisotropy, 1, 1));

  // 27o. Purple washing powder "МЕГА УПАКОВКА" bag on tub rim (IMG_5566, IMG_5567!)
  const [dbC, dbCtx] = makeCanvas(256, 256);
  dbCtx.fillStyle = '#6b2575';
  dbCtx.fillRect(0, 0, 256, 256);
  dbCtx.fillStyle = '#f2cc30';
  dbCtx.fillRect(0, 48, 256, 30);
  dbCtx.fillStyle = '#4a124f';
  dbCtx.font = 'bold 22px sans-serif';
  dbCtx.fillText('МЕГА УПАКОВКА', 28, 70);
  const sunG = dbCtx.createRadialGradient(128, 155, 8, 128, 155, 76);
  sunG.addColorStop(0, '#ffd85c');
  sunG.addColorStop(0.5, '#d65c32');
  sunG.addColorStop(1, '#6b2575');
  dbCtx.fillStyle = sunG;
  dbCtx.fillRect(24, 92, 208, 126);
  dbCtx.fillStyle = '#f5f2f7';
  dbCtx.fillRect(0, 208, 256, 48);
  const bathDetergentBagMap = reg(makeTex(dbC, maxAnisotropy, 1, 1));

  // 27p. Kitchen glossy cream-white square ceramic backsplash tile (фартук, IMG_5576, IMG_5577!)
  const [kbC, kbCtx] = makeCanvas(256, 256);
  kbCtx.fillStyle = '#b9b2a8';
  kbCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      kbCtx.fillStyle = (r + c) % 2 === 0 ? '#f4f0e8' : '#efeae0';
      kbCtx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
      kbCtx.fillStyle = 'rgba(255,255,255,0.45)';
      kbCtx.fillRect(c * 64 + 3, r * 64 + 3, 58, 5);
    }
  }
  const kitchenBacksplashMap = reg(makeTex(kbC, maxAnisotropy, 4, 1.5));

  // 27q. Speckled warm grey-beige granite kitchen countertop (столешница, IMG_5576, IMG_5577!)
  const [kgC, kgCtx] = makeCanvas(256, 256);
  kgCtx.fillStyle = '#c5c2b9';
  kgCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const gx = (i * 73) % 256;
    const gy = (i * 139) % 256;
    kgCtx.fillStyle = i % 3 === 0 ? '#8c8982' : i % 3 === 1 ? '#e2dfd7' : '#64625d';
    kgCtx.fillRect(gx, gy, 2 + (i % 2), 2 + ((i + 1) % 2));
  }
  const kitchenGraniteMap = reg(makeTex(kgC, maxAnisotropy, 4, 2));

  // 27r. «ПОЛИТИЧЕСКАЯ КАРТА МИРА» wall poster + clipped mountain goat wall calendar (IMG_5576, IMG_5577!)
  const [wmC, wmCtx] = makeCanvas(512, 360);
  wmCtx.fillStyle = '#f4f3ef';
  wmCtx.fillRect(0, 0, 512, 360);
  wmCtx.strokeStyle = '#c8ccd0';
  wmCtx.lineWidth = 4;
  wmCtx.strokeRect(4, 4, 504, 352);
  // Crisp sky-blue oceans with subtle latitude/longitude graticule
  wmCtx.fillStyle = '#a8d5ea';
  wmCtx.fillRect(16, 36, 480, 250);
  wmCtx.strokeStyle = 'rgba(255,255,255,0.45)';
  wmCtx.lineWidth = 1;
  for (let gx = 48; gx < 490; gx += 40) {
    wmCtx.beginPath();
    wmCtx.moveTo(gx, 36);
    wmCtx.lineTo(gx, 286);
    wmCtx.stroke();
  }
  for (let gy = 68; gy < 280; gy += 36) {
    wmCtx.beginPath();
    wmCtx.moveTo(16, gy);
    wmCtx.lineTo(496, gy);
    wmCtx.stroke();
  }
  // Political map header
  wmCtx.fillStyle = '#233b56';
  wmCtx.font = 'bold 17px sans-serif';
  wmCtx.fillText('ПОЛИТИЧЕСКАЯ КАРТА МИРА', 132, 26);
  // Stylized pastel continents (Americas, Eurasia/Russia pink, Africa yellow, Australia peach)
  wmCtx.fillStyle = '#d8e8a4'; // N America
  wmCtx.fillRect(42, 66, 98, 72);
  wmCtx.fillStyle = '#f2c894'; // S America
  wmCtx.fillRect(102, 154, 54, 88);
  wmCtx.fillStyle = '#f0b8c8'; // Russia / N Eurasia
  wmCtx.fillRect(236, 54, 198, 66);
  wmCtx.fillStyle = '#e5cf86'; // Europe + Middle East + Asia
  wmCtx.fillRect(216, 118, 168, 56);
  wmCtx.fillStyle = '#f5df8c'; // Africa
  wmCtx.fillRect(226, 148, 78, 92);
  wmCtx.fillStyle = '#eab48a'; // Australia
  wmCtx.fillRect(382, 198, 66, 44);
  // Bottom row of world country flags along map legend
  const flagCols = ['#d93838', '#2c6eb5', '#3c944c', '#e6b82e', '#7e4894', '#d97828'];
  for (let fi = 0; fi < 28; fi++) {
    const fx = 20 + fi * 17;
    wmCtx.fillStyle = flagCols[fi % flagCols.length];
    wmCtx.fillRect(fx, 296, 13, 9);
    wmCtx.fillStyle = flagCols[(fi + 2) % flagCols.length];
    wmCtx.fillRect(fx, 312, 13, 9);
  }
  // Clipped rectangular wall calendar on right edge with mountain goat photo & monthly date grid (IMG_5576, IMG_5577!)
  wmCtx.fillStyle = 'rgba(0,0,0,0.18)';
  wmCtx.fillRect(388, 44, 110, 186);
  wmCtx.fillStyle = '#e4e8ec';
  wmCtx.fillRect(386, 42, 108, 82);
  // Stylized mountain ridge & white mountain goat silhouette
  wmCtx.fillStyle = '#8d8072';
  wmCtx.beginPath();
  wmCtx.moveTo(386, 124);
  wmCtx.lineTo(432, 92);
  wmCtx.lineTo(494, 116);
  wmCtx.lineTo(494, 124);
  wmCtx.closePath();
  wmCtx.fill();
  wmCtx.fillStyle = '#faf9f5';
  wmCtx.fillRect(426, 78, 28, 20);
  wmCtx.fillRect(428, 96, 4, 12);
  wmCtx.fillRect(448, 96, 4, 12);
  wmCtx.fillRect(448, 68, 12, 12);
  wmCtx.strokeStyle = '#5a5046';
  wmCtx.lineWidth = 2;
  wmCtx.beginPath();
  wmCtx.arc(452, 68, 10, Math.PI, Math.PI * 1.9);
  wmCtx.stroke();
  // Calendar date grid block
  wmCtx.fillStyle = '#f8f8f6';
  wmCtx.fillRect(386, 124, 108, 102);
  for (let cr = 0; cr < 7; cr++) {
    for (let cc = 0; cc < 7; cc++) {
      wmCtx.fillStyle = cc >= 5 ? '#b93434' : '#33363a';
      wmCtx.fillRect(394 + cc * 13, 134 + cr * 12, 8, 5);
    }
  }
  const worldMapCalendarMap = reg(makeTex(wmC, maxAnisotropy, 1, 1));

  // 27s. Right white fridge side covered in dense colorful travel magnets, dog photos & pinned paper notes (IMG_5577!)
  const [fmC, fmCtx] = makeCanvas(256, 512);
  fmCtx.fillStyle = '#f2f3f4';
  fmCtx.fillRect(0, 0, 256, 512);
  fmCtx.strokeStyle = '#cfd4d8';
  fmCtx.lineWidth = 4;
  fmCtx.strokeRect(2, 2, 252, 508);
  // Top framed dog photo magnet + pinned cream handwritten notes (y = 14..78)
  fmCtx.fillStyle = '#ffffff';
  fmCtx.fillRect(26, 14, 98, 56);
  fmCtx.strokeStyle = '#9aa0a6';
  fmCtx.lineWidth = 2;
  fmCtx.strokeRect(26, 14, 98, 56);
  fmCtx.fillStyle = '#6c4d3b';
  fmCtx.beginPath();
  fmCtx.arc(58, 42, 16, 0, Math.PI * 2);
  fmCtx.fill();
  fmCtx.fillStyle = '#d6b793';
  fmCtx.beginPath();
  fmCtx.arc(92, 46, 14, 0, Math.PI * 2);
  fmCtx.fill();
  fmCtx.fillStyle = '#222222';
  fmCtx.fillRect(52, 38, 4, 4);
  fmCtx.fillRect(62, 38, 4, 4);
  fmCtx.fillRect(87, 43, 4, 4);
  fmCtx.fillRect(96, 43, 4, 4);
  // Upper pinned notes with legible ink lines & round colored magnet pin
  fmCtx.fillStyle = '#fcfaf2';
  fmCtx.fillRect(136, 16, 98, 56);
  fmCtx.strokeStyle = '#c8c3b4';
  fmCtx.strokeRect(136, 16, 98, 56);
  fmCtx.fillStyle = '#68707a';
  for (let ly = 28; ly <= 62; ly += 10) {
    fmCtx.fillRect(146, ly, 74, 3);
  }
  fmCtx.fillStyle = '#d14334';
  fmCtx.beginPath();
  fmCtx.arc(186, 20, 7, 0, Math.PI * 2);
  fmCtx.fill();
  // Dense colorful souvenir magnets across y = 80..312
  const magSpecs: [number, number, number, number, string, string][] = [
    [22, 80, 44, 28, '#2b6cb0', '#90cdf4'],
    [76, 78, 48, 30, '#c05621', '#fbd38d'],
    [134, 82, 42, 26, '#2f855a', '#9ae6b4'],
    [186, 80, 48, 30, '#2c5282', '#bee3f8'],
    [26, 118, 50, 32, '#2b7a52', '#c6f6d5'],
    [84, 120, 42, 28, '#d69e2e', '#fefcbf'],
    [134, 118, 44, 28, '#803468', '#fbb6ce'],
    [186, 120, 48, 30, '#235e78', '#b2f5ea'],
    [24, 160, 48, 32, '#2f6f3e', '#9ae6b4'],
    [82, 158, 46, 30, '#b83232', '#fed7d7'],
    [136, 160, 44, 28, '#3b526b', '#cbd5e0'],
    [188, 158, 44, 30, '#7c4a2d', '#fbd38d'],
    [22, 202, 42, 28, '#1e699b', '#90cdf4'],
    [72, 200, 48, 30, '#5f802e', '#d9f99d'],
    [128, 202, 48, 28, '#c06d22', '#fed7aa'],
    [184, 200, 50, 32, '#2d7294', '#bae6fd'],
    [32, 242, 44, 26, '#8f3a32', '#fecaca'],
    [86, 242, 46, 28, '#4e3423', '#e6ccb2'],
    [140, 240, 42, 26, '#276885', '#a5f3fc'],
    [190, 242, 44, 28, '#9c3e32', '#fed7aa'],
    [34, 278, 42, 24, '#3675a8', '#dbeafe'],
    [148, 278, 40, 24, '#4d8a52', '#dcfce7'],
    [196, 280, 36, 24, '#c77c2e', '#fef08a'],
  ];
  for (const [mx, my, mw, mh, mcol, accent] of magSpecs) {
    fmCtx.fillStyle = 'rgba(0,0,0,0.22)';
    fmCtx.fillRect(mx + 2, my + 2, mw, mh);
    fmCtx.fillStyle = mcol;
    fmCtx.fillRect(mx, my, mw, mh);
    fmCtx.fillStyle = accent;
    fmCtx.fillRect(mx + 4, my + 4, mw - 8, Math.floor(mh * 0.36));
    fmCtx.strokeStyle = 'rgba(255,255,255,0.65)';
    fmCtx.lineWidth = 1.5;
    fmCtx.strokeRect(mx + 1, my + 1, mw - 2, mh - 2);
  }
  // Lower angled white paper shopping/phone list pinned with magnet (IMG_5577!)
  fmCtx.save();
  fmCtx.translate(104, 372);
  fmCtx.rotate(0.22);
  fmCtx.fillStyle = 'rgba(0,0,0,0.2)';
  fmCtx.fillRect(-44, -52, 88, 108);
  fmCtx.fillStyle = '#faf9f5';
  fmCtx.fillRect(-46, -54, 88, 108);
  fmCtx.fillStyle = '#5c6670';
  for (let ly = -36; ly <= 34; ly += 11) {
    fmCtx.fillRect(-34, ly, 62, 3);
  }
  fmCtx.fillStyle = '#254a73';
  fmCtx.beginPath();
  fmCtx.arc(22, -40, 8, 0, Math.PI * 2);
  fmCtx.fill();
  fmCtx.restore();
  // Bottom round souvenir magnets & stickers
  for (const [bx, by, bcol] of [
    [182, 344, '#a6432e'],
    [214, 380, '#2c6e91'],
    [188, 428, '#6e5238'],
    [146, 452, '#b8863c'],
    [62, 438, '#5a7846'],
    [104, 464, '#8c3b54'],
  ] as [number, number, string][]) {
    fmCtx.fillStyle = 'rgba(0,0,0,0.2)';
    fmCtx.beginPath();
    fmCtx.arc(bx + 2, by + 2, 14, 0, Math.PI * 2);
    fmCtx.fill();
    fmCtx.fillStyle = bcol;
    fmCtx.beginPath();
    fmCtx.arc(bx, by, 14, 0, Math.PI * 2);
    fmCtx.fill();
    fmCtx.strokeStyle = '#ffffff';
    fmCtx.lineWidth = 2;
    fmCtx.stroke();
  }
  const fridgeMagnetsMap = reg(makeTex(fmC, maxAnisotropy, 1, 1));

  // 27t. Warm glossy cream-beige floral/wine-glass kitchen tablecloth (клеёнка, IMG_5573, IMG_5577!)
  const [ktC, ktCtx] = makeCanvas(256, 256);
  ktCtx.fillStyle = '#f2ede2';
  ktCtx.fillRect(0, 0, 256, 256);
  ktCtx.strokeStyle = 'rgba(176, 152, 122, 0.25)';
  ktCtx.lineWidth = 2;
  for (let i = 0; i < 256; i += 64) {
    ktCtx.beginPath();
    ktCtx.moveTo(i, 0);
    ktCtx.lineTo(i, 256);
    ktCtx.stroke();
    ktCtx.beginPath();
    ktCtx.moveTo(0, i);
    ktCtx.lineTo(256, i);
    ktCtx.stroke();
  }
  for (const [fx, fy] of [
    [52, 54],
    [186, 62],
    [122, 134],
    [48, 198],
    [194, 196],
  ]) {
    ktCtx.fillStyle = 'rgba(206, 154, 122, 0.45)';
    ktCtx.beginPath();
    ktCtx.arc(fx, fy, 26, 0, Math.PI * 2);
    ktCtx.fill();
    ktCtx.fillStyle = 'rgba(168, 114, 82, 0.35)';
    ktCtx.beginPath();
    ktCtx.arc(fx + 14, fy - 10, 14, 0, Math.PI * 2);
    ktCtx.fill();
    ktCtx.strokeStyle = 'rgba(138, 102, 72, 0.38)';
    ktCtx.lineWidth = 2;
    ktCtx.beginPath();
    ktCtx.arc(fx - 12, fy + 14, 18, 0, Math.PI * 1.4);
    ktCtx.stroke();
  }
  const kitchenTableclothMap = reg(makeTex(ktC, maxAnisotropy, 1.5, 1.2));

  // 27u. Bright live TV broadcast frame for LG TV on top of right fridge (IMG_5572, IMG_5573!)
  const [tvC, tvCtx] = makeCanvas(256, 144);
  const tvGrad = tvCtx.createLinearGradient(0, 0, 256, 144);
  tvGrad.addColorStop(0, '#7eb4e8');
  tvGrad.addColorStop(0.55, '#c4ddf5');
  tvGrad.addColorStop(1, '#9abbe0');
  tvCtx.fillStyle = tvGrad;
  tvCtx.fillRect(0, 0, 256, 144);
  tvCtx.fillStyle = '#e7d8cc';
  tvCtx.fillRect(14, 18, 228, 86);
  tvCtx.fillStyle = '#6c7c92';
  tvCtx.fillRect(72, 84, 112, 34);
  tvCtx.fillStyle = '#e49bb0';
  tvCtx.beginPath();
  tvCtx.arc(128, 66, 18, 0, Math.PI * 2);
  tvCtx.fill();
  tvCtx.fillStyle = '#d48a78';
  tvCtx.beginPath();
  tvCtx.arc(178, 68, 15, 0, Math.PI * 2);
  tvCtx.fill();
  tvCtx.fillStyle = '#5c4b42';
  tvCtx.fillRect(14, 104, 228, 26);
  tvCtx.fillStyle = 'rgba(20, 48, 92, 0.85)';
  tvCtx.fillRect(208, 10, 38, 18);
  tvCtx.fillStyle = '#ffffff';
  tvCtx.font = 'bold 11px sans-serif';
  tvCtx.fillText('ТВЦ', 216, 23);
  const kitchenTvScreenMap = reg(makeTex(tvC, maxAnisotropy, 1, 1));

  // 28. Soft radial contact shadow under character
  // Bedroom 1 (Спальня справа): soft cool-grey patterned wallpaper (IMG_5582, IMG_5584, IMG_5585!)
  const [gbwC, gbwCtx] = makeCanvas(256, 256);
  gbwCtx.fillStyle = '#cfd2d1';
  gbwCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97 + Math.floor(i / 8) * 19) % 256;
    gbwCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.28)' : 'rgba(130,136,134,0.16)';
    gbwCtx.beginPath();
    gbwCtx.ellipse(x, y, 6 + (i % 5), 3 + (i % 4), (i % 6) * 0.5, 0, Math.PI * 2);
    gbwCtx.fill();
  }
  const greenBedWallMap = reg(makeTex(gbwC, maxAnisotropy, 3, 2));

  // Bedroom 2 (Серая спальня): cool silvery-grey subtle plaster wallpaper (IMG_5589, IMG_5590!)
  const [grwC, grwCtx] = makeCanvas(256, 256);
  grwCtx.fillStyle = '#c9cdd0';
  grwCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i++) {
    const x = (i * 71) % 256;
    const y = (i * 43 + Math.floor(i / 9) * 23) % 256;
    grwCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(110,118,128,0.14)';
    grwCtx.beginPath();
    grwCtx.arc(x, y, 4 + (i % 6), 0, Math.PI * 2);
    grwCtx.fill();
  }
  const greyBedWallMap = reg(makeTex(grwC, maxAnisotropy, 3, 2));

  // Bedroom 1 colorful floral patchwork bedspread (blue floral center + pink/yellow/green border, IMG_5582, IMG_5583!)
  const [gbsC, gbsCtx] = makeCanvas(512, 512);
  gbsCtx.fillStyle = '#dfd993';
  gbsCtx.fillRect(0, 0, 512, 512);
  // Pink/yellow border patches
  gbsCtx.fillStyle = '#d9899e';
  gbsCtx.fillRect(0, 0, 512, 72);
  gbsCtx.fillRect(0, 440, 512, 72);
  gbsCtx.fillStyle = '#a3be84';
  gbsCtx.fillRect(0, 72, 68, 368);
  gbsCtx.fillRect(444, 72, 68, 368);
  // Cobalt-blue floral duvet center
  gbsCtx.fillStyle = '#536c9a';
  gbsCtx.fillRect(68, 72, 376, 368);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const fx = 108 + col * 72 + (row % 2) * 16;
      const fy = 112 + row * 70;
      gbsCtx.strokeStyle = 'rgba(235, 240, 250, 0.72)';
      gbsCtx.lineWidth = 3;
      gbsCtx.beginPath();
      gbsCtx.arc(fx, fy, 18, 0, Math.PI * 2);
      gbsCtx.stroke();
      gbsCtx.fillStyle = 'rgba(245, 248, 255, 0.55)';
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        gbsCtx.beginPath();
        gbsCtx.arc(fx + Math.cos(a) * 11, fy + Math.sin(a) * 11, 5, 0, Math.PI * 2);
        gbsCtx.fill();
      }
    }
  }
  const greenBedSpreadMap = reg(makeTex(gbsC, maxAnisotropy, 1, 1));

  // Geometric green/yellow/magenta bedding storage bag on top of walnut wardrobe (IMG_5584, IMG_5585!)
  const [gbgC, gbgCtx] = makeCanvas(512, 160);
  gbgCtx.fillStyle = '#6c8d3b';
  gbgCtx.fillRect(0, 0, 512, 160);
  for (let i = 0; i < 4; i++) {
    const bx = i * 128;
    gbgCtx.fillStyle = i % 2 === 0 ? '#d9c641' : '#854b62';
    gbgCtx.fillRect(bx + 6, 8, 116, 144);
    gbgCtx.strokeStyle = '#efe8cf';
    gbgCtx.lineWidth = 4;
    gbgCtx.beginPath();
    gbgCtx.moveTo(bx + 64, 16);
    gbgCtx.lineTo(bx + 114, 80);
    gbgCtx.lineTo(bx + 64, 144);
    gbgCtx.lineTo(bx + 14, 80);
    gbsCtx.closePath();
    gbgCtx.stroke();
    gbgCtx.fillStyle = i % 2 === 0 ? '#5c7c32' : '#d8c542';
    gbgCtx.beginPath();
    gbgCtx.arc(bx + 64, 80, 18, 0, Math.PI * 2);
    gbgCtx.fill();
  }
  const greenBagGeoMap = reg(makeTex(gbgC, maxAnisotropy, 1, 1));

  // Bedroom 2 dark slate-grey chevron-quilted bedspread (IMG_5589, IMG_5590, IMG_5591!)
  const [gbqC, gbqCtx] = makeCanvas(256, 256);
  gbqCtx.fillStyle = '#485666';
  gbqCtx.fillRect(0, 0, 256, 256);
  gbqCtx.strokeStyle = '#36414f';
  gbqCtx.lineWidth = 3;
  for (let y = -16; y < 272; y += 22) {
    gbqCtx.beginPath();
    for (let x = 0; x <= 256; x += 32) {
      const py = y + ((x / 32) % 2 === 0 ? 0 : 12);
      if (x === 0) gbqCtx.moveTo(x, py);
      else gbqCtx.lineTo(x, py);
    }
    gbqCtx.stroke();
  }
  gbqCtx.strokeStyle = 'rgba(130, 148, 168, 0.25)';
  gbqCtx.lineWidth = 1.5;
  for (let y = -14; y < 272; y += 22) {
    gbqCtx.beginPath();
    for (let x = 0; x <= 256; x += 32) {
      const py = y + ((x / 32) % 2 === 0 ? 0 : 12);
      if (x === 0) gbqCtx.moveTo(x, py);
      else gbqCtx.lineTo(x, py);
    }
    gbqCtx.stroke();
  }
  const greyBedQuiltMap = reg(makeTex(gbqC, maxAnisotropy, 2, 2));

  // Bedroom 2 ornate dark-grey damask patterned curtains (IMG_5587, IMG_5591!)
  const [gdcC, gdcCtx] = makeCanvas(256, 512);
  gdcCtx.fillStyle = '#42464c';
  gdcCtx.fillRect(0, 0, 256, 512);
  gdcCtx.fillStyle = '#8b9097';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 4; c++) {
      const cx = c * 64 + (r % 2) * 32;
      const cy = r * 64 + 32;
      gdcCtx.beginPath();
      gdcCtx.moveTo(cx, cy - 22);
      gdcCtx.quadraticCurveTo(cx + 18, cy, cx, cy + 22);
      gdcCtx.quadraticCurveTo(cx - 18, cy, cx, cy - 22);
      gdcCtx.fill();
      gdcCtx.fillStyle = '#42464c';
      gdcCtx.beginPath();
      gdcCtx.arc(cx, cy, 6, 0, Math.PI * 2);
      gdcCtx.fill();
      gdcCtx.fillStyle = '#8b9097';
    }
  }
  // Subtle vertical pleat shadows
  for (let x = 0; x < 256; x += 32) {
    const pg = gdcCtx.createLinearGradient(x, 0, x + 32, 0);
    pg.addColorStop(0, 'rgba(0,0,0,0.28)');
    pg.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    pg.addColorStop(1, 'rgba(0,0,0,0.28)');
    gdcCtx.fillStyle = pg;
    gdcCtx.fillRect(x, 0, 32, 512);
  }
  const greyDamaskCurtainMap = reg(makeTex(gdcC, maxAnisotropy, 1, 1));

  // Bedroom 2 wide computer monitor screen (warm amber chat/workspace UI per IMG_5589!)
  const [gpcC, gpcCtx] = makeCanvas(512, 288);
  gpcCtx.fillStyle = '#f2cca0';
  gpcCtx.fillRect(0, 0, 512, 288);
  gpcCtx.fillStyle = '#e7b685';
  gpcCtx.fillRect(0, 0, 96, 288);
  gpcCtx.fillStyle = '#f7e0c0';
  for (let i = 0; i < 6; i++) {
    gpcCtx.fillRect(14, 24 + i * 32, 68, 10);
  }
  gpcCtx.fillStyle = '#dfad7a';
  gpcCtx.fillRect(140, 56, 310, 44);
  gpcCtx.fillStyle = '#fae5ca';
  gpcCtx.fillRect(120, 126, 280, 68);
  gpcCtx.fillStyle = '#c8915c';
  gpcCtx.fillRect(110, 224, 340, 32);
  const greyPcScreenMap = reg(makeTex(gpcC, maxAnisotropy, 1, 1));

  // Living room (Зал) warm ivory Venetian plaster wallpaper (IMG_5592..IMG_5598)
  const [lwC, lwCtx] = makeCanvas(256, 256);
  lwCtx.fillStyle = '#dad3c6';
  lwCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = (i * 61) % 256;
    const y = (i * 89 + Math.floor(i / 7) * 29) % 256;
    const r = 10 + (i % 16);
    lwCtx.fillStyle =
      i % 2 === 0 ? 'rgba(255,250,240,0.20)' : 'rgba(164,154,140,0.14)';
    lwCtx.beginPath();
    lwCtx.ellipse(x, y, r, r * 0.58, (i % 5) * 0.6, 0, Math.PI * 2);
    lwCtx.fill();
  }
  const livingWallMap = reg(makeTex(lwC, maxAnisotropy, 3, 2));

  // Living room full-width pleated sheer cream tulle curtain with vertical embroidered floral vines (IMG_5592..IMG_5598)
  const [lcC, lcCtx] = makeCanvas(512, 512);
  lcCtx.clearRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    const pg = lcCtx.createLinearGradient(x, 0, x + 32, 0);
    pg.addColorStop(0, 'rgba(220, 210, 192, 0.90)');
    pg.addColorStop(0.28, 'rgba(248, 243, 232, 0.72)');
    pg.addColorStop(0.55, 'rgba(254, 250, 242, 0.86)');
    pg.addColorStop(0.82, 'rgba(232, 224, 208, 0.74)');
    pg.addColorStop(1, 'rgba(216, 205, 186, 0.90)');
    lcCtx.fillStyle = pg;
    lcCtx.fillRect(x, 0, 32, 512);
  }
  // Delicate vertical embroidered floral stripes
  for (let col = 0; col < 8; col++) {
    const cx = col * 64 + 32;
    lcCtx.strokeStyle = 'rgba(176, 152, 118, 0.34)';
    lcCtx.lineWidth = 1.6;
    lcCtx.beginPath();
    for (let y = 0; y <= 512; y += 16) {
      const ox = Math.sin((y / 512) * Math.PI * 10 + col) * 4;
      if (y === 0) lcCtx.moveTo(cx + ox, y);
      else lcCtx.lineTo(cx + ox, y);
    }
    lcCtx.stroke();
    for (let y = 26; y < 512; y += 54) {
      const ox = Math.sin((y / 512) * Math.PI * 10 + col) * 4;
      lcCtx.fillStyle = 'rgba(202, 174, 134, 0.48)';
      lcCtx.beginPath();
      lcCtx.arc(cx + ox, y, 5.2, 0, Math.PI * 2);
      lcCtx.fill();
      lcCtx.fillStyle = 'rgba(156, 132, 102, 0.40)';
      lcCtx.beginPath();
      lcCtx.arc(cx + ox, y, 2.0, 0, Math.PI * 2);
      lcCtx.fill();
    }
  }
  const livingCurtainMap = reg(makeTex(lcC, maxAnisotropy, 3, 1));

  // Living room long West sofa botanical floral cover (deep forest-olive & cream blooms, IMG_5593, IMG_5595, IMG_5596)
  const [lfsC, lfsCtx] = makeCanvas(512, 512);
  lfsCtx.fillStyle = '#333b2e';
  lfsCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 62; i++) {
    const lx = (i * 83) % 512;
    const ly = (i * 127 + (i % 5) * 23) % 512;
    lfsCtx.fillStyle = i % 2 === 0 ? '#4e5b44' : '#657258';
    lfsCtx.beginPath();
    lfsCtx.ellipse(lx, ly, 24, 10, (i % 7) * 0.45, 0, Math.PI * 2);
    lfsCtx.fill();
  }
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const fx = c * 64 + (r % 2) * 32 + 16;
      const fy = r * 64 + 28;
      lfsCtx.fillStyle = (r + c) % 3 === 0 ? '#d8d2be' : '#ece7d6';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2 + r * 0.4;
        lfsCtx.beginPath();
        lfsCtx.ellipse(
          fx + Math.cos(a) * 11,
          fy + Math.sin(a) * 11,
          9,
          6,
          a,
          0,
          Math.PI * 2,
        );
        lfsCtx.fill();
      }
      lfsCtx.fillStyle = '#535e46';
      lfsCtx.beginPath();
      lfsCtx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      lfsCtx.fill();
    }
  }
  const livingFloralSofaMap = reg(makeTex(lfsC, maxAnisotropy, 3, 2));

  // Living room armchairs ornate dark-brown/olive/cream floral tapestry throw (IMG_5592, IMG_5594, IMG_5597, IMG_5598)
  const [ltC, ltCtx] = makeCanvas(512, 512);
  ltCtx.fillStyle = '#382e24';
  ltCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 72; i++) {
    const lx = (i * 97) % 512;
    const ly = (i * 71 + (i % 4) * 31) % 512;
    ltCtx.fillStyle = i % 3 === 0 ? '#5b5239' : i % 3 === 1 ? '#644439' : '#4a4332';
    ltCtx.beginPath();
    ltCtx.ellipse(lx, ly, 42, 22, (i % 6) * 0.55, 0, Math.PI * 2);
    ltCtx.fill();
  }
  for (let i = 0; i < 24; i++) {
    const fx = ((i * 137) % 460) + 26;
    const fy = ((i * 97) % 460) + 26;
    const rad = 20 + (i % 3) * 8;
    ltCtx.fillStyle = i % 2 === 0 ? 'rgba(196, 178, 146, 0.72)' : 'rgba(164, 140, 108, 0.64)';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + i * 0.4;
      ltCtx.beginPath();
      ltCtx.ellipse(
        fx + Math.cos(a) * rad * 0.65,
        fy + Math.sin(a) * rad * 0.65,
        rad * 0.52,
        rad * 0.34,
        a,
        0,
        Math.PI * 2,
      );
      ltCtx.fill();
    }
    ltCtx.fillStyle = '#4e2f29';
    ltCtx.beginPath();
    ltCtx.arc(fx, fy, 8, 0, Math.PI * 2);
    ltCtx.fill();
  }
  const livingTapestryMap = reg(makeTex(ltC, maxAnisotropy, 1, 1));

  // Living room North daybed ornate brown-gold-cream damask tapestry cover (IMG_5593, IMG_5595, IMG_5597)
  const [ldC, ldCtx] = makeCanvas(512, 256);
  ldCtx.fillStyle = '#6c4d32';
  ldCtx.fillRect(0, 0, 512, 256);
  // Decorative outer border frame
  ldCtx.strokeStyle = '#efe2c3';
  ldCtx.lineWidth = 10;
  ldCtx.strokeRect(18, 18, 476, 220);
  ldCtx.strokeStyle = '#4a311e';
  ldCtx.lineWidth = 5;
  ldCtx.strokeRect(30, 30, 452, 196);
  // Cream interior field
  ldCtx.fillStyle = '#ede0c4';
  ldCtx.fillRect(36, 36, 440, 184);
  // Central ornate brown-gold damask medallion
  ldCtx.fillStyle = '#755031';
  ldCtx.beginPath();
  ldCtx.ellipse(256, 128, 118, 66, 0, 0, Math.PI * 2);
  ldCtx.fill();
  ldCtx.strokeStyle = '#c9a66b';
  ldCtx.lineWidth = 6;
  ldCtx.stroke();
  ldCtx.fillStyle = '#dfd0ac';
  ldCtx.beginPath();
  ldCtx.ellipse(256, 128, 56, 32, 0, 0, Math.PI * 2);
  ldCtx.fill();
  ldCtx.fillStyle = '#5c3c22';
  ldCtx.beginPath();
  ldCtx.arc(256, 128, 14, 0, Math.PI * 2);
  ldCtx.fill();
  // Corner scrollwork medallions
  for (const [cx, cy] of [
    [94, 72],
    [418, 72],
    [94, 184],
    [418, 184],
  ]) {
    ldCtx.fillStyle = '#825c39';
    ldCtx.beginPath();
    ldCtx.arc(cx, cy, 24, 0, Math.PI * 2);
    ldCtx.fill();
    ldCtx.fillStyle = '#efe2c3';
    ldCtx.beginPath();
    ldCtx.arc(cx, cy, 10, 0, Math.PI * 2);
    ldCtx.fill();
  }
  const livingDaybedThrowMap = reg(makeTex(ldC, maxAnisotropy, 1, 1));

  // Living room ornate oval bronze wall clock face (IMG_5595, IMG_5596, IMG_5597)
  const [clkC, clkCtx] = makeCanvas(256, 256);
  clkCtx.clearRect(0, 0, 256, 256);
  clkCtx.fillStyle = '#472f22';
  clkCtx.beginPath();
  clkCtx.arc(128, 128, 122, 0, Math.PI * 2);
  clkCtx.fill();
  clkCtx.strokeStyle = '#9e7552';
  clkCtx.lineWidth = 14;
  clkCtx.stroke();
  clkCtx.fillStyle = '#ebe4d6';
  clkCtx.beginPath();
  clkCtx.arc(128, 128, 86, 0, Math.PI * 2);
  clkCtx.fill();
  clkCtx.fillStyle = '#241b14';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    clkCtx.beginPath();
    clkCtx.arc(128 + Math.cos(a) * 68, 128 + Math.sin(a) * 68, i % 3 === 0 ? 6.5 : 3.5, 0, Math.PI * 2);
    clkCtx.fill();
  }
  clkCtx.strokeStyle = '#18120e';
  clkCtx.lineWidth = 8;
  clkCtx.beginPath();
  clkCtx.moveTo(128, 128);
  clkCtx.lineTo(128, 70);
  clkCtx.stroke();
  clkCtx.lineWidth = 6;
  clkCtx.beginPath();
  clkCtx.moveTo(128, 128);
  clkCtx.lineTo(176, 114);
  clkCtx.stroke();
  const livingClockMap = reg(makeTex(clkC, maxAnisotropy, 1, 1));

  // Living room black folded blanket with white paw prints (IMG_5595, IMG_5596, IMG_5597)
  const [pawC, pawCtx] = makeCanvas(256, 256);
  pawCtx.fillStyle = '#16171a';
  pawCtx.fillRect(0, 0, 256, 256);
  pawCtx.fillStyle = '#f0f1f4';
  for (const [px, py, rot] of [
    [98, 112, -0.35],
    [164, 146, 0.25],
    [122, 186, -0.15],
  ]) {
    pawCtx.save();
    pawCtx.translate(px, py);
    pawCtx.rotate(rot);
    pawCtx.beginPath();
    pawCtx.ellipse(0, 10, 16, 12, 0, 0, Math.PI * 2);
    pawCtx.fill();
    for (const [tx, ty] of [
      [-15, -6],
      [-5, -14],
      [6, -14],
      [16, -5],
    ]) {
      pawCtx.beginPath();
      pawCtx.arc(tx, ty, 6, 0, Math.PI * 2);
      pawCtx.fill();
    }
    pawCtx.restore();
  }
  const livingPawBlanketMap = reg(makeTex(pawC, maxAnisotropy, 1, 1));

  // Polka-dot seat cushion fabric for grey bedroom chair (IMG_5600)
  const [pdC, pdCtx] = makeCanvas(256, 256);
  pdCtx.fillStyle = '#15171b';
  pdCtx.fillRect(0, 0, 256, 256);
  pdCtx.fillStyle = '#ebeef2';
  for (let row = 0; row < 10; row++) {
    const offset = row % 2 === 0 ? 0 : 13;
    for (let col = 0; col < 10; col++) {
      pdCtx.beginPath();
      pdCtx.arc(col * 26 + offset + 6, row * 26 + 8, 3.3, 0, Math.PI * 2);
      pdCtx.fill();
    }
  }
  const polkaDotChairMap = reg(makeTex(pdC, maxAnisotropy, 1.2, 1.2));

  // Coarse high-contrast warm grey-brown speckled granite tabletop for grey bedroom side table (IMG_5600)
  const [sgC, sgCtx] = makeCanvas(512, 512);
  sgCtx.fillStyle = '#aba092';
  sgCtx.fillRect(0, 0, 512, 512);
  const graniteColors = ['#3c352e', '#61564a', '#7c6f60', '#c7bfb2', '#dfd8cb', '#8d7f6d', '#2d2823', '#b3a392'];
  let sgSeed = 1337;
  const sgRand = () => {
    sgSeed = (sgSeed * 16807) % 2147483647;
    return (sgSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 16000; i++) {
    const gx = sgRand() * 512;
    const gy = sgRand() * 512;
    const gw = 1.5 + sgRand() * 4.2;
    const gh = 1.5 + sgRand() * 4.2;
    sgCtx.fillStyle = graniteColors[Math.floor(sgRand() * graniteColors.length)];
    sgCtx.fillRect(gx, gy, gw, gh);
  }
  const sideTableGraniteMap = reg(makeTex(sgC, maxAnisotropy, 2.2, 1.4));

  const [csC, csCtx] = makeCanvas(128, 128);
  const cg = csCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
  cg.addColorStop(0, 'rgba(18, 14, 10, 0.42)');
  cg.addColorStop(0.65, 'rgba(18, 14, 10, 0.16)');
  cg.addColorStop(1, 'rgba(18, 14, 10, 0)');
  csCtx.fillStyle = cg;
  csCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = reg(makeTex(csC, maxAnisotropy, 1, 1));

  return {
    whiteBrickMap,
    redBrickMap,
    tanBrickMap,
    plinthMap,
    amberPlankMap,
    parquetMap,
    laminateMap,
    tileMap,
    carpetMap,
    redCarpetMap,
    brownRugMap,
    kitchenWallMap,
    bathTileMap,
    toiletTileMap,
    plasterBump,
    grassMap,
    snowMap,
    roofMap,
    streetSignMap,
    calligraphyMap,
    paintingRiverMap,
    paintingBridgeMap,
    paintingForestMap,
    greyFenceMap,
    polycarbonateMap,
    porchTileMap,
    tamburPanelMap,
    burgundyMatMap,
    carvedWoodDoorMap,
    archedWoodDoorMap,
    vagonkaMap,
    predbannikTileMap,
    hallOvalRugMap,
    hallSofaMap,
    oakArchedDoorMap,
    hallPinkFloralMap,
    hallCertMap,
    bathFloorDiagMap,
    toiletFloorMap,
    toiletRugMap,
    bathMatMap,
    atlantFrontMap,
    bathDetergentBagMap,
    kitchenBacksplashMap,
    kitchenGraniteMap,
    worldMapCalendarMap,
    fridgeMagnetsMap,
    kitchenTableclothMap,
    kitchenTvScreenMap,
    greenBedWallMap,
    greyBedWallMap,
    greenBedSpreadMap,
    greenBagGeoMap,
    greyBedQuiltMap,
    greyDamaskCurtainMap,
    greyPcScreenMap,
    polkaDotChairMap,
    sideTableGraniteMap,
    livingWallMap,
    livingCurtainMap,
    livingFloralSofaMap,
    livingTapestryMap,
    livingDaybedThrowMap,
    livingClockMap,
    livingPawBlanketMap,
    contactShadowMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
