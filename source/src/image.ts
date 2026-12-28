export function readImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const done = () => {
      clearTimeout(timer);
      image.onload = image.onerror = null;
    };
    const fail = () => {
      done();
      image.removeAttribute("src");
      reject(new Error("图片加载失败"));
    };
    const timer = window.setTimeout(fail, 8000);
    image.onerror = fail;
    image.onload = () => {
      done();
      resolve(image);
    };
    image.src = src;
  });
}

export async function readColorAtlas(src: string) {
  const image = await readImage(src);
  const width = image.naturalWidth;
  const height = image.naturalHeight / 2;
  if (!width || !Number.isInteger(height) || !height)
    throw new Error("无效的角色图集");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height * 2;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  const color = context.getImageData(0, 0, width, height);
  const opacity = context.getImageData(0, height, width, height).data;
  for (let i = 0; i < opacity.length; i += 4) {
    const alpha = opacity[i];
    color.data[i + 3] = alpha < 7 ? 0 : alpha > 248 ? 255 : alpha;
  }
  canvas.height = height;
  context.putImageData(color, 0, 0);
  return canvas;
}

export function readSprite(webp: string, color: string) {
  const mobile = matchMedia("(max-width:760px),(pointer:coarse)").matches;
  return mobile
    ? readColorAtlas(color).catch(() => readImage(webp))
    : readImage(webp).catch(() => readColorAtlas(color));
}
