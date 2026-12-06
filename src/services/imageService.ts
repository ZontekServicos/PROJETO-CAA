/**
 * Prepares a picture chosen by the caregiver for a custom card.
 *
 * Photos from a phone are several MB; localStorage holds ~5 MB in total. The
 * image is center-cropped to a square and re-encoded as a small JPEG data URL
 * (~15–40 KB) so dozens of custom cards fit.
 */
const MAX_INPUT_BYTES = 15 * 1024 * 1024

export async function prepareCardImage(file: File, size = 256, quality = 0.82): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Escolha um arquivo de imagem.")
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("Imagem muito grande (máximo 15 MB).")
  }

  const source = await loadImage(file)
  const side = Math.min(source.naturalWidth, source.naturalHeight)
  const sx = (source.naturalWidth - side) / 2
  const sy = (source.naturalHeight - side) / 2

  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Não foi possível processar a imagem.")

  // White background so transparent PNGs don't turn black in JPEG.
  context.fillStyle = "#FFFFFF"
  context.fillRect(0, 0, size, size)
  context.drawImage(source, sx, sy, side, side, 0, 0, size, size)
  return canvas.toDataURL("image/jpeg", quality)
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("Não foi possível abrir esta imagem."))
    }
    image.src = url
  })
}
