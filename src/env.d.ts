declare const __BUILD__: number;
declare const __VERSION__: string;
declare module '*.webp' { const src: string; export default src; }
interface ImportMeta { readonly env: { VITE_FB_EMU?: string } } // tylko testy ligi na emulatorze Firebase
