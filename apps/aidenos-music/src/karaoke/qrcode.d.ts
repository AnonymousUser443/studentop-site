declare module "qrcode/lib/core/qrcode.js" {
  export function create(text: string): { modules: { size: number; data: Uint8Array } };
}
