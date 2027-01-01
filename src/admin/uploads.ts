import { FILE_LIMIT } from "./limits";

const WIDEST = 1600;

const inForm = (file: Blob) => {
  const form = new FormData();
  form.set("file", file);
  return form;
};

/** Makes a picture small enough for the site, whatever its size was. */
export async function preparePicture(file: File) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, WIDEST / picture.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  for (const quality of [0.86, 0.7, 0.5]) {
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", quality));
    if (small && small.size <= FILE_LIMIT) return inForm(small);
  }
  throw new Error("too large");
}

export function preparePdf(file: File) {
  if (file.size > FILE_LIMIT) throw new Error("too large");
  return inForm(file);
}
