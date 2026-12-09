import * as THREE from 'three';

export interface JungleTextureSet {
  junglePath: THREE.CanvasTexture;
  waterfallStone: THREE.CanvasTexture;
  woodPlank: THREE.CanvasTexture;
  caveRock: THREE.CanvasTexture;
  templeStone: THREE.CanvasTexture;
  goldenPath: THREE.CanvasTexture;
  treeBark: THREE.CanvasTexture;
  waterfallFlow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createJungleTextures(renderer: THREE.WebGLRenderer): JungleTextureSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Deep Green Jungle path (rich earth center + lush grass curbs + subtle lane grooves)
  const junglePath = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#7c4c27';
    ctx.fillRect(0, 0, w, h);

    // Uneven grassy verge rather than perfectly straight painted lane stripes
    for (let i = 0; i < 150; i++) {
      const y = (i * 47) % h;
      const edgeW = 9 + (i % 7) * 3;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(45,112,48,0.62)' : 'rgba(34,88,39,0.55)';
      ctx.beginPath();
      ctx.ellipse(10 + (i % 5) * 2, y, edgeW, 4 + (i % 4), 0, 0, Math.PI * 2);
      ctx.ellipse(w - 10 - (i % 5) * 2, y + 9, edgeW, 5 + (i % 3), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Irregular worn-earth patches, tiny stones and scattered leaf litter
    for (let i = 0; i < 190; i++) {
      const px = (i * 53) % w;
      const py = (i * 89) % h;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(176,126,72,0.22)' : 'rgba(48,28,15,0.14)';
      ctx.beginPath();
      ctx.ellipse(px, py, 5 + (i % 7), 2 + (i % 4), (i % 9) * 0.17, 0, Math.PI * 2);
      ctx.fill();
      if (i % 5 === 0) {
        ctx.fillStyle = 'rgba(180,170,130,0.32)';
        ctx.beginPath();
        ctx.arc((px + 17) % w, (py + 11) % h, 1.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (let i = 0; i < 65; i++) {
      const px = (i * 71 + 19) % w;
      const py = (i * 43 + 7) % h;
      ctx.strokeStyle = 'rgba(62,92,35,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (i % 2 ? 4 : -3), py - 3 - (i % 4));
      ctx.stroke();
    }
  }, maxAniso, 1, 2);

  // 2. Waterfall Valley wet cobblestone path
  const waterfallStone = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#3c6e71';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f7a6c';
    ctx.fillRect(0, 0, 24, h);
    ctx.fillRect(w - 24, 0, 24, h);

    // Wet stepping stone tiles
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 6; col++) {
        const x = 28 + col * 34 + (row % 2) * 8;
        const y = row * 32 + 3;
        ctx.fillStyle = (row + col) % 2 === 0 ? '#5c8c8f' : '#4a7a7e';
        ctx.beginPath();
        ctx.roundRect(x, y, 28, 26, 6);
        ctx.fill();
        ctx.fillStyle = 'rgba(210,250,255,0.14)';
        ctx.fillRect(x + 4, y + 3, 18, 4);
      }
    }
  }, maxAniso, 1, 2);

  // 3. Ancient Wooden Bridge planks
  const woodPlank = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#5a3316';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#9c622e' : '#854f22';
      ctx.fillRect(6, y + 2, w - 12, 27);
      ctx.fillStyle = 'rgba(255,220,160,0.16)';
      ctx.fillRect(8, y + 4, w - 16, 5);
      // Nail heads
      ctx.fillStyle = '#3b200d';
      ctx.beginPath();
      ctx.arc(20, y + 15, 3, 0, Math.PI * 2);
      ctx.arc(w - 20, y + 15, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Side rope beams
    ctx.fillStyle = '#6b3e19';
    ctx.fillRect(0, 0, 12, h);
    ctx.fillRect(w - 12, 0, 12, h);
  }, maxAniso, 1, 2);

  // 4. Mystery Cave glowing stone path
  const caveRock = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#1e2645';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#2d3763';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 5; col++) {
        ctx.beginPath();
        ctx.roundRect(14 + col * 46, row * 32 + 2, 40, 28, 5);
        ctx.fill();
      }
    }
    // Glowing cyan/indigo crystal seams
    ctx.strokeStyle = 'rgba(99, 210, 255, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(48, 0);
    ctx.lineTo(48, h);
    ctx.moveTo(w - 48, 0);
    ctx.lineTo(w - 48, h);
    ctx.stroke();
  }, maxAniso, 1, 2);

  // 5. Ancient Temple carved sandstone slabs
  const templeStone = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#9c7d4d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b8965d';
    for (let y = 0; y < h; y += 42) {
      for (let x = 16; x < w - 20; x += 56) {
        ctx.fillRect(x, y + 2, 52, 36);
        ctx.strokeStyle = '#735730';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 4, y + 6, 44, 28);
      }
    }
    // Mossy stone curbs
    ctx.fillStyle = '#4e7535';
    ctx.fillRect(0, 0, 16, h);
    ctx.fillRect(w - 16, 0, 16, h);
  }, maxAniso, 1, 2);

  // 6. Golden Jungle Valley radiant path
  const goldenPath = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#b47818';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 18, h);
    ctx.fillRect(w - 18, 0, 18, h);

    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#d99b26' : '#c98a1c';
      ctx.fillRect(22, y + 2, w - 44, 28);
      ctx.fillStyle = 'rgba(255, 248, 180, 0.25)';
      ctx.fillRect(26, y + 5, w - 52, 4);
    }
  }, maxAniso, 1, 2);

  // 7. Tree bark texture
  const treeBark = makeCanvasTexture((ctx, w, h) => {
    ctx.fillStyle = '#5c381c';
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#472a13' : '#734826';
      ctx.fillRect(x, 0, 6, h);
    }
  }, maxAniso, 2, 2);

  // 8. Animated waterfall flow texture
  const waterfallFlow = makeCanvasTexture((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#0ea5e9');
    g.addColorStop(0.5, '#bae6fd');
    g.addColorStop(1, '#0ea5e9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 37) % w;
      const sy = (i * 61) % h;
      ctx.fillRect(sx, sy, 5, 36);
    }
  }, maxAniso, 1, 2);

  return {
    junglePath,
    waterfallStone,
    woodPlank,
    caveRock,
    templeStone,
    goldenPath,
    treeBark,
    waterfallFlow,
    dispose: () => {
      junglePath.dispose();
      waterfallStone.dispose();
      woodPlank.dispose();
      caveRock.dispose();
      templeStone.dispose();
      goldenPath.dispose();
      treeBark.dispose();
      waterfallFlow.dispose();
    },
  };
}
