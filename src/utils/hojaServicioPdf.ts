import { domToCanvas } from 'modern-screenshot';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

/**
 * Detecta si el dispositivo actual es iOS (iPhone, iPad, iPod, incluyendo iPadOS con UA de Mac).
 * En iOS (especialmente en PWA standalone o WebViews), `window.print()` es ignorado por WebKit.
 */
export const esDispositivoIOS = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
};

/**
 * Genera el archivo PDF oficial A4 de la Hoja de Servicio clonando `#hoja-servicio-print`
 * a un ancho fijo de 794px para garantizar consistencia visual entre móvil y escritorio.
 */
export const generarPdfHojaServicio = async (
  codigoSinHash: string,
  elementId = 'hoja-servicio-print'
): Promise<File | null> => {
  const elemento = document.getElementById(elementId);
  if (!elemento) return null;

  const codigoSanitizado = codigoSinHash.replace(/[^a-zA-Z0-9_-]/g, '_');

  const clon = elemento.cloneNode(true) as HTMLElement;
  clon.removeAttribute('id');

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = '794px';
  wrapper.style.backgroundColor = '#ffffff';
  wrapper.style.zIndex = '-1';
  wrapper.style.pointerEvents = 'none';

  clon.style.width = '794px';
  clon.style.maxWidth = '794px';
  clon.style.minWidth = '794px';
  clon.style.boxSizing = 'border-box';
  clon.style.backgroundColor = '#ffffff';
  clon.style.padding = '20px 28px';
  clon.style.fontSize = '10px';
  clon.style.lineHeight = '1.45';
  clon.style.overflow = 'visible';

  clon.querySelectorAll<HTMLElement>('[data-pdf-header="desktop"]').forEach((el) => {
    el.style.setProperty('display', 'flex', 'important');
  });
  clon.querySelectorAll<HTMLElement>('[data-pdf-header="mobile"]').forEach((el) => {
    el.style.setProperty('display', 'none', 'important');
  });
  clon.querySelectorAll<HTMLElement>('[data-pdf-row="nowrap"]').forEach((el) => {
    el.style.setProperty('flex-wrap', 'nowrap', 'important');
  });

  wrapper.appendChild(clon);
  document.body.appendChild(wrapper);

  try {
    const imagenes = Array.from(clon.querySelectorAll('img'));
    if (imagenes.length > 0) {
      const esperarImagen = (img: HTMLImageElement) =>
        new Promise<void>((resolve) => {
          if (!img.getAttribute('src')) {
            resolve();
            return;
          }

          const finalizar = () => {
            if (typeof img.decode === 'function') {
              img.decode().catch(() => undefined).finally(resolve);
            } else {
              resolve();
            }
          };

          if (img.complete) {
            if (img.naturalWidth > 0) {
              finalizar();
            } else {
              resolve();
            }
            return;
          }

          const onLoad = () => {
            img.removeEventListener('error', onError);
            finalizar();
          };
          const onError = () => {
            img.removeEventListener('load', onLoad);
            resolve();
          };

          img.addEventListener('load', onLoad, { once: true });
          img.addEventListener('error', onError, { once: true });
        });

      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        Promise.all(imagenes.map(esperarImagen)),
        new Promise<void>((resolve) => {
          timeoutId = setTimeout(resolve, 2000);
        }),
      ]);
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    }

    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    });

    let canvas: HTMLCanvasElement;
    try {
      canvas = await domToCanvas(clon, {
        scale: 2.5,
        width: 794,
        backgroundColor: '#ffffff',
      });
    } catch {
      canvas = await html2canvas(clon, {
        scale: 2,
        width: 794,
        windowWidth: 794,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
    }

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 8;
    const maxWidth = pageWidth - margin * 2;
    const maxHeight = pageHeight - margin * 2;

    const ratio = Math.min(maxWidth / canvas.width, maxHeight / canvas.height);
    const imgWidth = canvas.width * ratio;
    const imgHeight = canvas.height * ratio;

    const xOffset = (pageWidth - imgWidth) / 2;
    const yOffset = margin;

    pdf.addImage(imgData, 'PNG', xOffset, yOffset, imgWidth, imgHeight, undefined, 'FAST');

    const pdfBlob = pdf.output('blob');
    const nombrePdf = `Hoja_Servicio_${codigoSanitizado}.pdf`;
    return new File([pdfBlob], nombrePdf, { type: 'application/pdf' });
  } catch {
    return null;
  } finally {
    wrapper.remove();
  }
};

/**
 * Descarga un archivo localmente mediante enlace temporal `blob:`.
 */
export const descargarArchivoLocal = (archivo: File): void => {
  const blobUrl = URL.createObjectURL(archivo);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = archivo.name;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
};

/**
 * En iOS abre la hoja nativa de compartir (permite "Guardar en Archivos" o "Imprimir")
 * con fallback a descarga/apertura directa del PDF si Web Share no está disponible.
 */
export const exportarPdfEnIOS = async (
  archivo: File,
  titulo: string
): Promise<'shared' | 'opened' | 'aborted'> => {
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [archivo] })
  ) {
    try {
      await navigator.share({
        files: [archivo],
        title: titulo,
      });
      return 'shared';
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'aborted';
      }
    }
  }

  descargarArchivoLocal(archivo);
  return 'opened';
};
