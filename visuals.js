// Paper-Cut Storybook Vector Visuals (Animated for dynamic concepts, Static for solid/static concepts).
// Draws crisp 60fps vector art inside the central magic medallion of Hanzi Magic Town.
(() => {
  const CHAR_SCENE_MAP = {
    // Wind & breeze (gentle flowing ribbons + drifting leaves — never an ugly puff emoji!)
    wind: '风吹飘荡凉爽扇旗筝微舒畅扬',
    // Sun & sunlight
    sun: '日阳暖晴光亮早晨晓耀灿晒暑昼曦曙明',
    // Moon & night
    moon: '月夜晚夕暮弯梦宁宵晦望',
    // Stars & space
    star: '星闪晶宇宙繁萤辉芒',
    // Rain & droplets
    rain: '雨滴露湿淋伞浇灌涝嘀嗒哗',
    // Snow & ice
    snow: '雪冬冰冷霜寒冻',
    // Clouds & mist
    cloud: '云雾阴轻软空天苍',
    // Water, rivers, sea, swimming
    water: '水河江海湖泉波浪溪流清深浅涌涛瀑潮汐池塘湾泳游洗喝渴',
    // Fire, heat, lanterns, cooking
    fire: '火热烤燃焰炉烛灯煮炒煎熬炖焖烘灶炭',
    // Lightning & thunder
    lightning: '电雷轰快急闪',
    // Rainbow & vivid colors
    rainbow: '虹彩绚缤艳美鲜',
    // Plants, flowers, trees, spring
    plant: '花草树叶林森芽苗春柳莲荷梅兰菊禾稻麦竹松柏杨枫桃杏梨桂槐藤蔓苔',
    // Birds & flying
    bird: '鸟飞燕雀鸽鹰鹅鸭鸡翅膀羽鸣啾鸥鹤鸦鹦鹉孔雀啼',
    // Fish & aquatic life
    fish: '鱼鲸鲨虾蟹螺贝蚌钓',
    // Butterflies & insects
    butterfly: '蝶蜂虫蜻蜓蝉蚕舞翩',
    // Jumping / running / playful animals & movement
    hop: '跳蹦跃跑奔走追赶跨迈步兔蛙猴猫狗马牛羊鹿虎熊象狮豹狐鼠',
    // Vehicles & travel
    vehicle: '车船机汽轮铁轨帆桨箭航渡驶驾乘旅途站',
    // Music, singing, sound
    music: '唱歌听声音琴鼓笛铃响喊叫笑欢呼咏诵叮咚',
    // Heart, love, kindness, celebration
    heart: '心爱喜欢乐幸福善抱暖甜谢礼棒赞夸奖胜庆贺欣慰仁慈',
    // Clock & time
    clock: '时刻秒钟午今昨昔未久暂周岁期',
    // Directions & spatial contrast
    dirUp: '上高升登攀顶巅',
    dirDown: '下落降沉低矮底',
    dirLeft: '左西',
    dirRight: '右东',
    dirBigSmall: '大小胖瘦粗细长短宽窄巨微',
    dirShapes: '圆方直曲斜凸凹正平',
    // Color swatches (vivid storybook paint splash + ribbon)
    colorSwatch: '红黄蓝绿白黑青紫粉灰橙金棕翠碧蔚绯褐漆彤淡浓',

    // ===== STRICTLY STATIC CONCEPTS (稳重静态剪纸插画) =====
    staticStone: '石岩礁矿硬稳固玉砖墙瓷陶珠玛瑙翡琥珀沙泥土尘',
    staticMountain: '山峰岭坡峡崖丘陵谷洞原野漠岗',
    staticHouse: '家房屋门窗校城镇村乡塔楼桥亭宫室厅院店馆场栏柱梁瓦',
    staticBook: '书本纸笔字文词句诗课典册页格横竖撇捺画写读学记墨砚',
  };

  const COLOR_HEX = {
    '红': '#dc2626', '彤': '#ef4444', '绯': '#f43f5e',
    '黄': '#eab308', '金': '#d97706', '橙': '#ea580c',
    '蓝': '#2563eb', '蔚': '#0284c7', '碧': '#0d9488',
    '绿': '#16a34a', '青': '#0f766e', '翠': '#10b981',
    '白': '#f8fafc', '黑': '#1e293b', '漆': '#0f172a',
    '紫': '#7c3aed', '粉': '#ec4899', '灰': '#64748b',
    '棕': '#92400e', '褐': '#78350f', '淡': '#7dd3fc', '浓': '#166534',
  };

  // Build O(1) lookup table from character -> scene key
  const CHAR_TO_SCENE = new Map();
  for (const [scene, chars] of Object.entries(CHAR_SCENE_MAP)) {
    for (const ch of chars) {
      if (!CHAR_TO_SCENE.has(ch)) CHAR_TO_SCENE.set(ch, scene);
    }
  }

  function resolveScene(item) {
    if (!item) return null;
    if (CHAR_TO_SCENE.has(item.ch)) return CHAR_TO_SCENE.get(item.ch);
    // Also check if the word contains a strong dynamic cue (e.g. "微风" -> wind)
    if (item.word) {
      if (item.word.includes('风')) return 'wind';
      if (item.word.includes('雨')) return 'rain';
      if (item.word.includes('雪')) return 'snow';
      if (item.word.includes('石') || item.word.includes('岩')) return 'staticStone';
      if (item.word.includes('山')) return 'staticMountain';
      if (item.word.includes('花') || item.word.includes('树') || item.word.includes('草')) return 'plant';
      if (item.word.includes('水') || item.word.includes('河') || item.word.includes('海')) return 'water';
      if (item.word.includes('火') || item.word.includes('灯')) return 'fire';
    }
    return null;
  }

  // Draw a small paper-cut leaf at (x, y) rotated by angle
  function drawLeaf(g, x, y, scale, angle, color = '#4d9a5b') {
    g.save();
    g.translate(x, y);
    g.rotate(angle);
    g.scale(scale, scale);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-14, 0);
    g.quadraticCurveTo(0, -11, 14, 0);
    g.quadraticCurveTo(0, 11, -14, 0);
    g.fill();
    g.strokeStyle = '#d9f99d';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-10, 0);
    g.lineTo(10, 0);
    g.stroke();
    g.restore();
  }

  // Draw a 5-point star
  function drawStar(g, cx, cy, outerR, innerR, color) {
    g.save();
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawScene(g, item, now, fast = false) {
    const t = fast ? 0 : now / 1000;
    const scene = resolveScene(item);
    const cy = -24; // Center vertically inside the upper area of the medallion

    g.save();
    g.translate(0, cy);

    switch (scene) {
      case 'wind': {
        // Gentle swaying grass on soft hillside
        g.fillStyle = '#c8dfb8';
        g.beginPath(); g.ellipse(0, 46, 74, 14, 0, 0, Math.PI * 2); g.fill();
        for (let i = -3; i <= 3; i++) {
          const gx = i * 18;
          const sway = Math.sin(t * 3.2 + i * 0.6) * 8 + 7;
          g.strokeStyle = '#4f7a52';
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(gx, 44);
          g.quadraticCurveTo(gx + sway * 0.5, 28, gx + sway, 18);
          g.stroke();
        }
        // Flowing sky-blue breeze ribbons with curled tips
        const ribbons = [
          { y: -26, len: 92, amp: 8, phase: 0, color: '#38bdf8', w: 5.5 },
          { y: -4, len: 108, amp: 10, phase: 1.5, color: '#0ea5e9', w: 6 },
          { y: 18, len: 80, amp: 7, phase: 3.1, color: '#7dd3fc', w: 4.5 },
        ];
        for (const r of ribbons) {
          const shift = ((t * 48 + r.phase * 25) % 44) - 22;
          g.strokeStyle = r.color;
          g.lineWidth = r.w;
          g.lineCap = 'round';
          g.beginPath();
          const x0 = -r.len / 2 + shift * 0.35;
          const x1 = r.len / 2 + shift * 0.35;
          g.moveTo(x0, r.y);
          g.bezierCurveTo(
            x0 + r.len * 0.33, r.y - r.amp * Math.sin(t * 2.8 + r.phase),
            x0 + r.len * 0.66, r.y + r.amp * Math.cos(t * 2.8 + r.phase),
            x1, r.y - 4
          );
          // Graceful breeze curl at tip
          g.arc(x1 - 4, r.y - 11, 7, Math.PI * 0.5, -Math.PI * 0.85, true);
          g.stroke();
        }
        // 3 drifting green leaves carried gently by the breeze
        for (let i = 0; i < 3; i++) {
          const prog = (t * 0.42 + i * 0.33) % 1;
          const lx = -62 + prog * 124;
          const ly = -30 + i * 24 + Math.sin(prog * Math.PI * 3 + i) * 10;
          const rot = Math.sin(t * 3 + i * 2) * 0.7 + prog * 2.2;
          drawLeaf(g, lx, ly, 0.85 + (i % 2) * 0.2, rot, i === 1 ? '#65a30d' : '#4d9a5b');
        }
        g.restore();
        return true;
      }

      case 'sun': {
        // Rotating warm sun rays
        g.save();
        g.rotate(t * 0.55);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const len = 54 + Math.sin(t * 4 + i) * 5;
          g.strokeStyle = i % 2 === 0 ? '#f59e0b' : '#fbbf24';
          g.lineWidth = 6;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
          g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
          g.stroke();
        }
        g.restore();
        // Smiling warm sun face
        g.fillStyle = '#fbbf24';
        g.beginPath(); g.arc(0, 0, 34, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fde68a';
        g.beginPath(); g.arc(-6, -6, 22, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#78350f';
        g.beginPath(); g.arc(-11, -3, 3.5, 0, Math.PI * 2); g.arc(11, -3, 3.5, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#78350f';
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath(); g.arc(0, 3, 10, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
        g.restore();
        return true;
      }

      case 'moon': {
        // Soft night circle backdrop
        g.fillStyle = '#2e3553';
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
        // Swaying crescent moon
        g.save();
        g.rotate(Math.sin(t * 1.8) * 0.12);
        g.fillStyle = '#fde047';
        g.beginPath(); g.arc(-4, 0, 32, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#2e3553';
        g.beginPath(); g.arc(12, -8, 26, 0, Math.PI * 2); g.fill();
        g.restore();
        // Twinkling stars
        const s1 = 0.7 + 0.35 * Math.sin(t * 4);
        const s2 = 0.7 + 0.35 * Math.cos(t * 3.4);
        drawStar(g, 28, -22, 9 * s1, 4 * s1, '#fef08a');
        drawStar(g, 24, 18, 7 * s2, 3 * s2, '#fde047');
        drawStar(g, -34, -26, 6 * s2, 2.5 * s2, '#fef9c3');
        g.restore();
        return true;
      }

      case 'star': {
        g.fillStyle = '#2e3553';
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
        const pulse = 1 + Math.sin(t * 3.5) * 0.12;
        g.save();
        g.rotate(Math.sin(t * 1.4) * 0.15);
        drawStar(g, 0, 0, 34 * pulse, 15 * pulse, '#fbbf24');
        drawStar(g, 0, 0, 22 * pulse, 10 * pulse, '#fef08a');
        g.restore();
        drawStar(g, -34, -22, 9, 4, '#fde68a');
        drawStar(g, 34, 20, 8, 3.5, '#fde68a');
        g.restore();
        return true;
      }

      case 'rain': {
        // Fluffy rain cloud
        g.fillStyle = '#94a3b8';
        g.beginPath();
        g.arc(-24, -20, 22, 0, Math.PI * 2);
        g.arc(4, -28, 28, 0, Math.PI * 2);
        g.arc(30, -18, 20, 0, Math.PI * 2);
        g.fill();
        // Animated falling raindrops
        g.strokeStyle = '#0284c7';
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          const prog = (t * 1.4 + i * 0.21) % 1;
          const rx = -34 + i * 17 - prog * 8;
          const ry = -2 + prog * 52;
          g.globalAlpha = 1 - prog * 0.4;
          g.beginPath();
          g.moveTo(rx, ry);
          g.lineTo(rx - 4, ry + 11);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.restore();
        return true;
      }

      case 'snow': {
        g.fillStyle = '#e0f2fe';
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
        // Rotating crystal snowflake
        g.save();
        g.rotate(t * 0.7);
        g.strokeStyle = '#0284c7';
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          g.rotate(Math.PI / 3);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -34); g.stroke();
          g.beginPath(); g.moveTo(0, -20); g.lineTo(-9, -27); g.moveTo(0, -20); g.lineTo(9, -27); g.stroke();
        }
        g.restore();
        // Falling tiny snow dots
        g.fillStyle = '#38bdf8';
        for (let i = 0; i < 4; i++) {
          const prog = (t * 0.6 + i * 0.25) % 1;
          g.beginPath();
          g.arc(-36 + i * 24 + Math.sin(t * 2 + i) * 5, -42 + prog * 84, 3.5, 0, Math.PI * 2);
          g.fill();
        }
        g.restore();
        return true;
      }

      case 'cloud': {
        const dx = Math.sin(t * 1.5) * 10;
        g.fillStyle = '#bae6fd';
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff';
        g.shadowColor = 'rgba(14,116,144,0.16)';
        g.shadowBlur = 8;
        g.shadowOffsetY = 5;
        g.beginPath();
        g.arc(-22 + dx, 6, 22, 0, Math.PI * 2);
        g.arc(4 + dx, -6, 29, 0, Math.PI * 2);
        g.arc(30 + dx, 8, 20, 0, Math.PI * 2);
        g.fill();
        g.restore();
        return true;
      }

      case 'water': {
        // Layered flowing waves + bouncing droplet
        g.save();
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#e0f2fe';
        g.fillRect(-60, -60, 120, 120);
        const drawWave = (y0, amp, speed, color) => {
          g.fillStyle = color;
          g.beginPath();
          g.moveTo(-64, 64);
          for (let x = -64; x <= 64; x += 8) {
            g.lineTo(x, y0 + Math.sin(x * 0.08 + t * speed) * amp);
          }
          g.lineTo(64, 64);
          g.closePath();
          g.fill();
        };
        drawWave(4, 7, 2.8, '#38bdf8');
        drawWave(18, 6, -3.4, '#0284c7');
        // Bouncing water droplet above waves
        const dy = Math.sin(t * 3.5) * 6;
        g.fillStyle = '#0ea5e9';
        g.beginPath();
        g.moveTo(0, -38 + dy);
        g.bezierCurveTo(16, -16 + dy, 16, -2 + dy, 0, -2 + dy);
        g.bezierCurveTo(-16, -2 + dy, -16, -16 + dy, 0, -38 + dy);
        g.fill();
        g.fillStyle = '#e0f2fe';
        g.beginPath(); g.arc(-4, -14 + dy, 3.5, 0, Math.PI * 2); g.fill();
        g.restore();
        g.restore();
        return true;
      }

      case 'fire': {
        const flicker = Math.sin(t * 9) * 4;
        const sway = Math.cos(t * 6) * 4;
        // Outer red-orange flame
        g.fillStyle = '#ea580c';
        g.beginPath();
        g.moveTo(0, -48 + flicker);
        g.bezierCurveTo(38, -10, 34, 38, 0, 42);
        g.bezierCurveTo(-34, 38, -38, -10, 0, -48 + flicker);
        g.fill();
        // Middle golden flame
        g.fillStyle = '#f59e0b';
        g.beginPath();
        g.moveTo(sway * 0.5, -26 - flicker * 0.6);
        g.bezierCurveTo(22, 2, 22, 32, 0, 36);
        g.bezierCurveTo(-22, 32, -22, 2, sway * 0.5, -26 - flicker * 0.6);
        g.fill();
        // Inner bright core
        g.fillStyle = '#fef08a';
        g.beginPath(); g.ellipse(0, 20, 10, 14, 0, 0, Math.PI * 2); g.fill();
        // Rising embers
        for (let i = 0; i < 3; i++) {
          const p = (t * 1.2 + i * 0.33) % 1;
          g.fillStyle = '#fb923c';
          g.globalAlpha = 1 - p;
          g.beginPath();
          g.arc((i - 1) * 18 + Math.sin(t * 5 + i) * 5, -18 - p * 34, 3.5, 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        g.restore();
        return true;
      }

      case 'lightning': {
        const flash = 0.75 + 0.25 * Math.sin(t * 14);
        g.fillStyle = '#334155';
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
        g.globalAlpha = flash;
        g.fillStyle = '#facc15';
        g.beginPath();
        g.moveTo(8, -42); g.lineTo(-20, 4); g.lineTo(0, 4);
        g.lineTo(-10, 42); g.lineTo(22, -6); g.lineTo(2, -6);
        g.closePath();
        g.fill();
        g.globalAlpha = 1;
        g.restore();
        return true;
      }

      case 'rainbow': {
        const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'];
        const sway = Math.sin(t * 2) * 3;
        colors.forEach((c, i) => {
          g.strokeStyle = c;
          g.lineWidth = 6.5;
          g.lineCap = 'round';
          g.beginPath();
          g.arc(0, 22 + sway, 50 - i * 6.5, Math.PI, 0);
          g.stroke();
        });
        g.fillStyle = '#ffffff';
        g.beginPath();
        g.arc(-44, 24, 14, 0, Math.PI * 2);
        g.arc(44, 24, 14, 0, Math.PI * 2);
        g.fill();
        g.restore();
        return true;
      }

      case 'plant': {
        const sway = Math.sin(t * 2.4) * 0.12;
        g.fillStyle = '#d6b98c';
        g.beginPath(); g.ellipse(0, 44, 44, 11, 0, 0, Math.PI * 2); g.fill();
        g.save();
        g.translate(0, 42);
        g.rotate(sway);
        // Stem
        g.strokeStyle = '#3f7d44';
        g.lineWidth = 6;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(6, -30, 0, -56); g.stroke();
        drawLeaf(g, -18, -24, 1.1, -0.5, '#4d9a5b');
        drawLeaf(g, 18, -32, 1.0, 0.5, '#65a30d');
        // Blooming blossom
        const petalR = 12 + Math.sin(t * 3) * 1.2;
        g.fillStyle = '#f43f5e';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + t * 0.3;
          g.beginPath();
          g.arc(Math.cos(a) * 15, -62 + Math.sin(a) * 15, petalR, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = '#fde047';
        g.beginPath(); g.arc(0, -62, 11, 0, Math.PI * 2); g.fill();
        g.restore();
        g.restore();
        return true;
      }

      case 'bird': {
        const bob = Math.sin(t * 5) * 8;
        const wing = Math.sin(t * 10) * 18;
        g.save();
        g.translate(0, bob);
        // Back wing
        g.fillStyle = '#0284c7';
        g.beginPath(); g.moveTo(-4, -4); g.quadraticCurveTo(-22, -32 - wing, -34, -8 - wing * 0.5); g.lineTo(-4, 8); g.fill();
        // Body
        g.fillStyle = '#38bdf8';
        g.beginPath(); g.ellipse(0, 4, 30, 20, -0.1, 0, Math.PI * 2); g.fill();
        // Front wing
        g.fillStyle = '#0369a1';
        g.beginPath(); g.moveTo(-2, 4); g.quadraticCurveTo(-10, -24 + wing, -26, -2 + wing * 0.4); g.lineTo(-2, 14); g.fill();
        // Eye & beak
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(16, -2, 6, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(18, -2, 3, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#f59e0b';
        g.beginPath(); g.moveTo(28, -2); g.lineTo(42, 4); g.lineTo(28, 10); g.closePath(); g.fill();
        g.restore();
        g.restore();
        return true;
      }

      case 'fish': {
        const swimY = Math.sin(t * 3.2) * 7;
        const tailWag = Math.sin(t * 9) * 10;
        g.fillStyle = '#e0f2fe';
        g.beginPath(); g.arc(0, 0, 56, 0, Math.PI * 2); g.fill();
        g.save();
        g.translate(0, swimY);
        // Tail
        g.fillStyle = '#ea580c';
        g.beginPath();
        g.moveTo(-22, 0); g.lineTo(-44, -18 + tailWag); g.lineTo(-44, 18 + tailWag); g.closePath();
        g.fill();
        // Body
        g.fillStyle = '#f97316';
        g.beginPath(); g.ellipse(4, 0, 30, 20, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fed7aa';
        g.beginPath(); g.ellipse(6, 4, 16, 10, 0, 0, Math.PI * 2); g.fill();
        // Eye
        g.fillStyle = '#fff'; g.beginPath(); g.arc(18, -5, 5.5, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(19, -5, 2.8, 0, Math.PI * 2); g.fill();
        g.restore();
        // Rising bubbles
        for (let i = 0; i < 3; i++) {
          const p = (t * 0.9 + i * 0.33) % 1;
          g.strokeStyle = '#0284c7';
          g.lineWidth = 2;
          g.beginPath();
          g.arc(34 + i * 4, 8 - p * 44, 4 + i, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
        return true;
      }

      case 'butterfly': {
        const bx = Math.sin(t * 2.6) * 14;
        const by = Math.sin(t * 5.2) * 8;
        const flap = 0.45 + 0.55 * Math.abs(Math.sin(t * 7));
        g.save();
        g.translate(bx, by);
        g.scale(flap, 1);
        g.fillStyle = '#f43f5e';
        g.beginPath(); g.ellipse(-22, -12, 22, 18, -0.4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(22, -12, 22, 18, 0.4, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fb923c';
        g.beginPath(); g.ellipse(-18, 14, 16, 14, 0.4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(18, 14, 16, 14, -0.4, 0, Math.PI * 2); g.fill();
        g.restore();
        g.save();
        g.translate(bx, by);
        g.fillStyle = '#382d31';
        g.beginPath(); g.ellipse(0, 2, 5, 22, 0, 0, Math.PI * 2); g.fill();
        g.restore();
        g.restore();
        return true;
      }

      case 'dirUp':
      case 'dirDown':
      case 'dirLeft':
      case 'dirRight': {
        const offset = Math.sin(t * 4) * 10;
        const angle = scene === 'dirUp' ? -Math.PI / 2 : scene === 'dirDown' ? Math.PI / 2 : scene === 'dirLeft' ? Math.PI : 0;
        const dx = Math.cos(angle) * offset;
        const dy = Math.sin(angle) * offset;
        g.fillStyle = '#fef3c7';
        g.beginPath(); g.arc(0, 0, 52, 0, Math.PI * 2); g.fill();
        g.save();
        g.translate(dx, dy);
        g.rotate(angle);
        g.fillStyle = '#a1432f';
        g.beginPath();
        g.moveTo(34, 0); g.lineTo(4, -26); g.lineTo(4, -11);
        g.lineTo(-32, -11); g.lineTo(-32, 11); g.lineTo(4, 11); g.lineTo(4, 26);
        g.closePath();
        g.fill();
        g.restore();
        g.restore();
        return true;
      }

      case 'colorSwatch': {
        const hex = COLOR_HEX[item.ch] || '#a1432f';
        const pulse = 1 + Math.sin(t * 3) * 0.06;
        g.save();
        g.scale(pulse, pulse);
        g.fillStyle = hex;
        g.strokeStyle = '#382d31';
        g.lineWidth = 4;
        g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.stroke();
        // Gloss highlight
        g.fillStyle = 'rgba(255,255,255,0.4)';
        g.beginPath(); g.ellipse(-14, -14, 14, 8, -0.6, 0, Math.PI * 2); g.fill();
        g.restore();
        g.restore();
        return true;
      }

      case 'music': {
        // Pulsing sound rings + bouncing music note
        for (let i = 0; i < 2; i++) {
          const p = (t * 0.9 + i * 0.5) % 1;
          g.strokeStyle = '#d97706';
          g.globalAlpha = (1 - p) * 0.65;
          g.lineWidth = 4;
          g.beginPath(); g.arc(0, 0, 20 + p * 38, 0, Math.PI * 2); g.stroke();
        }
        g.globalAlpha = 1;
        const bounce = Math.sin(t * 5) * 6;
        g.fillStyle = '#a1432f';
        g.strokeStyle = '#a1432f';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(-12, 18 + bounce); g.lineTo(-12, -24 + bounce);
        g.lineTo(20, -30 + bounce); g.lineTo(20, 10 + bounce);
        g.stroke();
        g.beginPath(); g.ellipse(-19, 20 + bounce, 11, 8, -0.3, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(13, 12 + bounce, 11, 8, -0.3, 0, Math.PI * 2); g.fill();
        g.restore();
        return true;
      }

      case 'heart': {
        const beat = 1 + Math.abs(Math.sin(t * 3.5)) * 0.12;
        g.save();
        g.scale(beat, beat);
        g.fillStyle = '#e11d48';
        g.beginPath();
        g.moveTo(0, 34);
        g.bezierCurveTo(-50, 2, -46, -38, -20, -38);
        g.bezierCurveTo(-6, -38, 0, -24, 0, -20);
        g.bezierCurveTo(0, -24, 6, -38, 20, -38);
        g.bezierCurveTo(46, -38, 50, 2, 0, 34);
        g.fill();
        g.restore();
        drawStar(g, -38, -26, 8, 3.5, '#fbbf24');
        drawStar(g, 38, -20, 7, 3, '#fbbf24');
        g.restore();
        return true;
      }

      case 'clock': {
        g.fillStyle = '#fffbeb';
        g.strokeStyle = '#8c5a3c';
        g.lineWidth = 6;
        g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.stroke();
        // Hour & minute hands smoothly turning
        g.strokeStyle = '#382d31';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t * 0.5) * 20, Math.sin(t * 0.5) * 20); g.stroke();
        g.strokeStyle = '#a1432f';
        g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(t * 3) * 30, Math.sin(t * 3) * 30); g.stroke();
        g.fillStyle = '#a1432f';
        g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill();
        g.restore();
        return true;
      }

      // ===== STATIC PAPER-CUT ILLUSTRATIONS (石头/山峰/小屋/绘本 — 沉稳静态展示) =====
      case 'staticStone': {
        // Ground shadow (static)
        g.fillStyle = 'rgba(56, 45, 49, 0.16)';
        g.beginPath(); g.ellipse(0, 38, 54, 12, 0, 0, Math.PI * 2); g.fill();
        // Main layered paper-cut boulder
        g.fillStyle = '#78716c';
        g.beginPath();
        g.moveTo(-46, 34); g.lineTo(-36, -14); g.lineTo(-6, -36);
        g.lineTo(30, -22); g.lineTo(48, 12); g.lineTo(42, 34);
        g.closePath();
        g.fill();
        // Facet highlight
        g.fillStyle = '#a8a29e';
        g.beginPath();
        g.moveTo(-36, -14); g.lineTo(-6, -36); g.lineTo(14, -10); g.lineTo(-10, 14);
        g.closePath();
        g.fill();
        // Small companion pebble
        g.fillStyle = '#57534e';
        g.beginPath(); g.ellipse(34, 30, 16, 10, 0, 0, Math.PI * 2); g.fill();
        g.restore();
        return true;
      }

      case 'staticMountain': {
        // Back peak
        g.fillStyle = '#64748b';
        g.beginPath(); g.moveTo(-54, 38); g.lineTo(-14, -34); g.lineTo(28, 38); g.closePath(); g.fill();
        // Front peak
        g.fillStyle = '#4f6555';
        g.beginPath(); g.moveTo(-26, 38); g.lineTo(18, -44); g.lineTo(56, 38); g.closePath(); g.fill();
        // Snow cap
        g.fillStyle = '#fffdf6';
        g.beginPath(); g.moveTo(18, -44); g.lineTo(4, -18); g.lineTo(14, -22); g.lineTo(22, -15); g.lineTo(32, -18); g.closePath(); g.fill();
        g.restore();
        return true;
      }

      case 'staticHouse': {
        // Static cozy paper-cut house
        g.fillStyle = '#f7e6c3';
        g.strokeStyle = '#8c5a3c';
        g.lineWidth = 4;
        g.fillRect(-34, -4, 68, 44);
        g.strokeRect(-34, -4, 68, 44);
        // Roof
        g.fillStyle = '#a1432f';
        g.beginPath(); g.moveTo(-46, -2); g.lineTo(0, -42); g.lineTo(46, -2); g.closePath(); g.fill();
        // Door & window
        g.fillStyle = '#8c5a3c';
        g.fillRect(-10, 14, 20, 26);
        g.fillStyle = '#fde68a';
        g.fillRect(14, 6, 12, 12);
        g.restore();
        return true;
      }

      case 'staticBook': {
        // Static open storybook
        g.fillStyle = '#8c5a3c';
        g.beginPath(); g.roundRect(-48, -24, 96, 60, 8); g.fill();
        g.fillStyle = '#fffdf6';
        g.fillRect(-42, -20, 40, 50);
        g.fillRect(2, -20, 40, 50);
        g.strokeStyle = '#cbd5e1';
        g.lineWidth = 3;
        for (let y = -8; y <= 18; y += 11) {
          g.beginPath(); g.moveTo(-34, y); g.lineTo(-10, y); g.moveTo(10, y); g.lineTo(34, y); g.stroke();
        }
        g.restore();
        return true;
      }

      case 'hop':
      case 'vehicle': {
        // Dynamic gentle motion for playful animals / vehicles using crisp emoji
        const dy = scene === 'hop' ? -Math.abs(Math.sin(t * 4.5)) * 14 : Math.sin(t * 5) * 3;
        const dx = scene === 'vehicle' ? Math.sin(t * 2.5) * 14 : 0;
        g.font = '88px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(item.emoji || '✨', dx, dy);
        g.restore();
        return true;
      }

      default: {
        // Static clean presentation for static nouns (food, numbers, body, items)
        g.font = '88px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(item.emoji || '✨', 0, 0);
        g.restore();
        return false;
      }
    }
  }

  window.HanziVisuals = { drawScene, resolveScene };
})();
