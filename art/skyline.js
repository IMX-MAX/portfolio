// Takes the skyline pictures from the last frame of the opening flight, so the two always match.
// Needs Playwright. From the top folder: python3 -m http.server 8123 & node art/skyline.js
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [w, h, tag] of [[1024, 640, ""], [360, 640, "-tall"]]) for (const night of [false, true]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    page.on("pageerror", (e) => console.log(e.message));
    await page.goto("http://localhost:8123/robots.txt").catch(() => {});
    await page.addScriptTag({ path: path.join(__dirname, "../flight.js") });
    const data = await page.evaluate(async ([w, h, night]) => {
      const gl = document.createElement("canvas").getContext("webgl2"), trip = await flight(gl, night), { texture } = trip.frame(trip.length, w, h, [0, 0]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const out = document.createElement("canvas"); out.width = w; out.height = h;
      const c = out.getContext("2d"), img = c.createImageData(w, h);
      for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      c.putImageData(img, 0, 0); return out.toDataURL("image/webp", 0.86).split(",")[1];
    }, [w, h, night]);
    const file = `skyline${night ? "-night" : ""}${tag}.webp`;
    fs.writeFileSync(path.join(__dirname, "../assets/places", file), Buffer.from(data, "base64")); console.log(file, Math.round(data.length * 0.75 / 1024), "KB");
    await page.close();
  }
  await browser.close();
})();
