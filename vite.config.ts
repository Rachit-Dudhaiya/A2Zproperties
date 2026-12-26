import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import net from "net";
import fs from "fs";

function isLocalPortOpen(port: number, host = "127.0.0.1", timeoutMs = 150): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (ok: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

function readJsonBody(req: any): Promise<any> {
  return new Promise((resolve) => {
    if (req.method === "GET" || req.method === "OPTIONS") return resolve({});
    let raw = "";
    req.on("data", (chunk: Buffer) => {
      raw += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

function localFunctionsFallbackPlugin(): Plugin {
  return {
    name: "local-functions-fallback",
    configureServer(server) {
      server.middlewares.use("/api", async (req, res, next) => {
        if (!req.url?.includes("/sendNotification")) return next();
        const isUp = await isLocalPortOpen(3000);
        if (isUp) return next();

        // Execute Vercel api/sendNotification.ts directly in Node dev server
        // so background FCM push notifications also work in local dev without port 3000 running.
        try {
          if (!process.env.FIREBASE_SERVICE_ACCOUNT) {
            const saPath = path.resolve(__dirname, "serviceAccountKey.json");
            if (fs.existsSync(saPath)) {
              process.env.FIREBASE_SERVICE_ACCOUNT = fs.readFileSync(saPath, "utf8");
            }
          }
          const body = await readJsonBody(req);
          const apiReq = Object.assign(req, { body });
          const apiRes: any = {
            setHeader: (k: string, v: string) => res.setHeader(k, v),
            status: (code: number) => {
              res.statusCode = code;
              return apiRes;
            },
            json: (data: any) => {
              if (!res.headersSent) res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(data));
            },
            end: (chunk?: any) => res.end(chunk),
          };
          const mod = await server.ssrLoadModule("/api/sendNotification.ts");
          await mod.default(apiReq, apiRes);
        } catch (err: any) {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: false, skipped: true, note: String(err?.message || err) }));
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/__/auth": {
        target: "https://atozproperties-5ab23.firebaseapp.com",
        changeOrigin: true,
      },
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        rewrite: (reqPath) => reqPath.replace(/^\/api/, ""),
      },
    },
  },
  plugins: [react(), localFunctionsFallbackPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("firebase")) return "vendor-firebase";
            if (id.includes("framer-motion")) return "vendor-motion";
            if (id.includes("lucide-react")) return "vendor-icons";
          }
        },
      },
    },
  },
}));
