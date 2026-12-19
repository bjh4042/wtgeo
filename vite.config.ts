import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { buildCsp } from "./csp";

// 개발 서버는 인라인 스크립트를 쓰므로 빌드 결과에만 넣는다.
let backendUrl: string | undefined;
const cspMeta: Plugin = {
  name: "csp-meta",
  apply: "build",
  // 앱 코드에 들어가는 것과 똑같은 값을 쓴다.
  configResolved: (config) => {
    backendUrl = config.env.VITE_SUPABASE_URL;
  },
  transformIndexHtml: () => [
    { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: buildCsp(backendUrl) }, injectTo: "head-prepend" },
  ],
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), cspMeta, mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
