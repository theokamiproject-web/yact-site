// SVGの下絵を高解像度PNG→2値化→potraceで輪郭化（手描きスキャンと同じ経路）
const { chromium } = require('playwright'); const fs = require('fs'); const { execSync } = require('child_process');
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1400 } });
  let s = fs.readFileSync('sketch.svg', 'utf8'); s = s.replace('<svg ', '<svg width="1200" height="1200" preserveAspectRatio="xMidYMid meet" ');
  await p.setContent(`<body style="margin:0;background:#fff">${s}</body>`); await (await p.$('svg')).screenshot({ path: 'sketch.png' }); await b.close();
  execSync(`python3 -c "from PIL import Image,ImageFilter; i=Image.open('sketch.png').convert('L').filter(ImageFilter.GaussianBlur(2)); i.point(lambda v:0 if v<128 else 255).convert('1').save('sketch.bmp')"`);
  execSync('potrace sketch.bmp -s -t 20 -a 1.0 -O 0.4 -o traced.svg'); console.log('traced', fs.statSync('traced.svg').size, 'bytes');
})();
