const smooth = (value: number) => value * value * (3 - 2 * value);
const hash = (x: number, y: number) => {
  let value = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
};
function noise(x: number, y: number) {
  const left = Math.floor(x), top = Math.floor(y), dx = smooth(x - left), dy = smooth(y - top);
  const a = hash(left, top), b = hash(left + 1, top), c = hash(left, top + 1), d = hash(left + 1, top + 1);
  return (a + (b - a) * dx) * (1 - dy) + (c + (d - c) * dx) * dy;
}
function fractal(x: number, y: number) {
  return noise(x, y) * .55 + noise(x * 2.1 + 41, y * 2.1 + 17) * .27 + noise(x * 4.3 + 9, y * 4.3 + 51) * .13 + noise(x * 8.7 + 73, y * 8.7 + 11) * .05;
}

/** Bake two different depths once; the frame loop only composites these canvases. */
export function createNebulaTexture(mobile: boolean) {
  const clouds = document.createElement('canvas'), veil = document.createElement('canvas');
  // Soft clouds, drawn ~1.2x larger than the screen: baking them at this size looks the same as 960 x 600
  // and takes under half the main-thread time on first load.
  clouds.width = veil.width = mobile ? 300 : 640;
  clouds.height = veil.height = mobile ? 500 : 400;
  const context = clouds.getContext('2d'), veilContext = veil.getContext('2d');
  if (!context || !veilContext) return { clouds, veil };
  const pixels = context.createImageData(clouds.width, clouds.height);
  const filaments = veilContext.createImageData(clouds.width, clouds.height);
  const aspect = clouds.width / clouds.height;
  for (let y = 0; y < clouds.height; y++) {
    for (let x = 0; x < clouds.width; x++) {
      const u = x / clouds.width, v = y / clouds.height;
      const nx = u * 5 * aspect, ny = v * 5;
      const warp = fractal(nx + 4, ny + 27) - .5;
      const curve = (mobile ? .97 - u * .63 : 1.08 - u * 1.04) + Math.sin(u * 7.2) * .065;
      const distance = v - curve + warp * .23;
      const grain = fractal(nx * 3.4 + warp * 3, ny * 3.4 + 32);
      const folds = fractal(nx * 7.1 - 17, ny * 7.1 + warp * 5);
      const broad = Math.exp(-Math.pow(distance / .19, 2));
      const ribbon = Math.exp(-Math.pow((distance + .028 * Math.sin(u * 16)) / .065, 2));
      const lane = Math.exp(-Math.pow((distance + .035 + (grain - .5) * .11) / .025, 2));
      const breaks = .36 + Math.max(0, noise(nx * 3.2 + 14, ny * 3.2 + 8) - .3);
      const knots = Math.max(.08, grain * 1.75 - .35);
      // An irregular dust lane and uneven luminous edges keep this from reading as a gradient stripe.
      const density = (broad * .24 + ribbon * .74 * knots) * (.53 + folds * .77) * (1 - lane * breaks);
      const cool = smooth(Math.min(1, Math.max(0, (u - .38) * 1.6)));
      const warm = Math.exp(-Math.pow((u - .40) / .14, 2)) * ribbon;
      const rose = Math.max(0, fractal(nx + 37, ny + 9) - .39) * 2;
      const edge = Math.min(1, u * 14, (1 - u) * 14, v * 14, (1 - v) * 14);
      const offset = (y * clouds.width + x) * 4;
      pixels.data[offset] = 114 - cool * 37 + warm * 57 + rose * 45;
      pixels.data[offset + 1] = 104 + cool * 48 + warm * 38;
      pixels.data[offset + 2] = 172 + cool * 28 + warm * 4;
      pixels.data[offset + 3] = Math.min(195, density * 290) * edge;
      // A broader, independently moving veil adds depth without duplicating the galaxy ridge.
      const cloud = Math.exp(-Math.pow((distance - .14 - warp * .12) / .18, 2));
      const wisps = Math.max(0, grain - .36) * cloud * (.5 + folds);
      filaments.data[offset] = 122 + rose * 30;
      filaments.data[offset + 1] = 138 + cool * 24;
      filaments.data[offset + 2] = 202;
      filaments.data[offset + 3] = Math.min(100, wisps * 205) * edge;
    }
  }
  context.putImageData(pixels, 0, 0);
  veilContext.putImageData(filaments, 0, 0);
  // Fine distant starlight belongs to the galaxy, separate from the warm clickable wishes.
  for (let index = 0; index < (mobile ? 1500 : 5000); index++) {
    const u = hash(index, 761), v = hash(index, 271);
    const distance = v - ((mobile ? .97 - u * .63 : 1.08 - u * 1.04) + Math.sin(u * 7.2) * .065);
    const strength = Math.exp(-Math.pow(distance / .105, 2));
    if (strength < .15) continue;
    context.fillStyle = `rgba(198,210,242,${strength * (.12 + hash(index, 19) * .35)})`;
    const size = .4 + hash(index, 31) * .5;
    context.fillRect(u * clouds.width, v * clouds.height, size, size);
  }
  return { clouds, veil };
}
