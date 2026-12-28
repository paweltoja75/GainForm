declare const __BUILD__: number;
declare const __VERSION__: string;
declare module '*.webp' { const src: string; export default src; }
interface ImportMeta { readonly env: { VITE_FB_EMU?: string }; glob<T>(p: string, o: { eager: true; query?: string; import?: string }): Record<string, T> } // tylko testy ligi na emulatorze Firebase
