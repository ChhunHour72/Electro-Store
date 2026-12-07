import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `npm run dev` proxies /api to services started with docker compose (ports 8001-8003),
// mirroring the nginx gateway in nginx.conf.
const service = (port: number) => ({
  target: `http://localhost:${port}`,
  rewrite: (path: string) => path.replace(/^\/api/, ""),
});

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api/auth": service(8001),
      "/api/users": service(8001),
      "/api/products": service(8002),
      "/api/orders": service(8003),
    },
  },
});
