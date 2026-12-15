import { PNG } from "pngjs";
import pngToIco from "png-to-ico";
import fs from "node:fs";
const img = new PNG({ width: 256, height: 256 });
for (let j = 0; j < 256; j++)
  for (let i = 0; i < 256; i++) {
    const x = i - 127.5,
      y = j - 127.5,
      r = Math.hypot(x, y),
      a = Math.atan2(y, x);
    let col = [
      17 + Math.round(j / 10),
      32 + Math.round(j / 9),
      71 + Math.round(j / 5),
      255,
    ];
    const gold = [251, 213, 145, 255],
      ice = [126, 230, 254, 255];
    if (r > 126) col = [0, 0, 0, 0];
    else if (Math.abs(r - 116) < 3 || Math.abs(r - 71) < 2) col = gold;
    else if (
      (Math.abs(x * y) < 99 && r < 106) ||
      Math.abs(x) + Math.abs(y) - 0.43 * Math.abs(Math.abs(x) - Math.abs(y)) <
        52
    )
      col = Math.sin(a * 4) > 0 ? gold : [255, 248, 221, 255];
    else if (Math.abs(Math.abs(x) - Math.abs(y)) < 6 && r < 77) col = ice;
    if (Math.abs(x) + Math.abs(y) < 27) col = [25, 48, 85, 255];
    if (Math.abs(x) + Math.abs(y) < 16) col = ice;
    img.data.set(col, (j * 256 + i) * 4);
  }
fs.writeFileSync("public/crest.png", PNG.sync.write(img));
fs.writeFileSync("icon.ico", await pngToIco("public/crest.png"));
