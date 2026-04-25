/**
 * Convertit des octets PDF (Uint8Array) en ArrayBuffer pour new Response()
 * (évite l'erreur TS : Uint8Array<ArrayBufferLike> n'est pas assignable à BlobPart)
 */
export function pdfUint8ToBody(pdfBytes: Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(pdfBytes.byteLength)
  new Uint8Array(ab).set(pdfBytes)
  return ab
}
