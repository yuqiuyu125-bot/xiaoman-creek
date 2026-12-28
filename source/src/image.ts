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

export function readSprite(webp: string, png: string) {
  return readImage(webp).catch(() => readImage(png));
}
