/**
 * Downscales a data URL image to the target dimensions using a canvas for high quality.
 */
export const downscaleTo1080x1350 = (dataUrl: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // For data URLs crossOrigin is usually not needed, but for safety in capture scenarios:
    img.crossOrigin = "anonymous";
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error("Canvas context failed"));
        return;
      }
      
      // Use high quality interpolation
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      ctx.drawImage(img, 0, 0, 1080, 1350);
      try {
        const result = canvas.toDataURL('image/png', 1.0);
        resolve(result);
      } catch (e) {
        reject(new Error("Canvas toDataURL failed - likely tainted canvas"));
      }
    };
    
    img.onerror = (err) => {
      console.error("Downscale image load error:", err);
      reject(new Error("Image load failed for downscaling"));
    };
    
    img.src = dataUrl;
  });
};