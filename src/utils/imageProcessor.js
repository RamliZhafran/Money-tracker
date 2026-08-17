/**
 * Client-Side Image Pre-processing for Optical Character Recognition (OCR)
 * Mengoptimalkan kontras, luma grayscale, dan resolusi canvas sebelum masuk ke Tesseract.js.
 */
export const preprocessImage = (imageFile) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Batasi resolusi maksimal untuk menjaga kecepatan pemrosesan Tesseract
        const MAX_DIMENSION = 1600;
        let width = img.width;
        let height = img.height;

        if (width > height && width > MAX_DIMENSION) {
          height = Math.round((height * MAX_DIMENSION) / width);
          width = MAX_DIMENSION;
        } else if (height > MAX_DIMENSION) {
          width = Math.round((width * MAX_DIMENSION) / height);
          height = MAX_DIMENSION;
        }

        canvas.width = width;
        canvas.height = height;

        // Render ke canvas
        ctx.drawImage(img, 0, 0, width, height);

        // Akses data piksel untuk grayscale & adaptive contrast enhancement
        const imgData = ctx.getImageData(0, 0, width, height);
        const data = imgData.data;

        // Faktor peningkatan kontras (+35%)
        const contrast = 35;
        const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));

        for (let i = 0; i < data.length; i += 4) {
          // Luma Grayscale ITU-R BT.601 standard
          const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          const adjusted = factor * (gray - 128) + 128;
          const finalColor = Math.min(255, Math.max(0, adjusted));

          data[i] = finalColor;     // Red
          data[i + 1] = finalColor; // Green
          data[i + 2] = finalColor; // Blue
          // Alpha tetap data[i + 3]
        }

        ctx.putImageData(imgData, 0, 0);

        resolve({
          processedDataUrl: canvas.toDataURL('image/jpeg', 0.88),
          originalDataUrl: e.target.result,
          width,
          height
        });
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(imageFile);
  });
};
