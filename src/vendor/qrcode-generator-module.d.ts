declare module '@/vendor/qrcode-generator.mjs' {
  export interface QRCode {
    addData(data: string): void;
    make(): void;
    createSvgTag(cellSize?: number, margin?: number): string;
  }
  export function qrcode(typeNumber: number, errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H'): QRCode;
  export default qrcode;
}
