/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** CV contact email — set locally (.env.local) only. If set at build time it is inlined into the site's JS: public. */
  readonly VITE_CV_EMAIL?: string;
  /** CV contact phone — set locally (.env.local) only. If set at build time it is inlined into the site's JS: public. */
  readonly VITE_CV_PHONE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
