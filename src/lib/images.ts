/**
 * Prepares a photo for upload in the browser: scales it down and re-encodes it.
 * Re-encoding also strips metadata such as the camera's GPS location.
 */
export async function prepareImage(
	file: File,
	{ maxSize, square }: { maxSize: number; square?: boolean },
): Promise<Blob> {
	if (!file.type.startsWith('image/')) throw new Error('not-an-image');
	const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });

	const sourceSize = square ? Math.min(bitmap.width, bitmap.height) : null;
	const sx = sourceSize ? (bitmap.width - sourceSize) / 2 : 0;
	const sy = sourceSize ? (bitmap.height - sourceSize) / 2 : 0;
	const sw = sourceSize ?? bitmap.width;
	const sh = sourceSize ?? bitmap.height;
	const scale = Math.min(1, maxSize / Math.max(sw, sh));
	const width = Math.round(sw * scale);
	const height = Math.round(sh * scale);

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext('2d');
	if (!context) throw new Error('no-canvas');
	context.imageSmoothingQuality = 'high';
	context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, width, height);
	bitmap.close();

	const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.84));
	// WebP is smaller; browsers that cannot encode it return PNG, so fall back to JPEG.
	const webp = await encode('image/webp');
	if (webp && webp.type === 'image/webp') return webp;
	const jpeg = await encode('image/jpeg');
	if (!jpeg) throw new Error('encode-failed');
	return jpeg;
}

export const IMAGE_SIZES = {
	avatar: { maxSize: 640, square: true },
	product: { maxSize: 1200 },
} as const;
