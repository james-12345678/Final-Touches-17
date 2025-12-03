import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import crypto from "crypto";

// In-memory store for share tokens (dev only)
const shareTokenStore = new Map<string, { userId: string; createdAt: number; expiresAt: number }>();
const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function generateShareToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

// Vite plugin for share-twin API endpoints
const shareReflectionPlugin = (): Plugin => ({
  name: 'share-reflection-api',
  configureServer(server) {
    return () => {
      server.middlewares.use('/api/user-reflection/share-twin', (req: any, res: any, next: any) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        try {
          const authHeader = req.headers.authorization || '';
          const token = authHeader.replace('Bearer ', '');

          if (!token) {
            res.statusCode = 401;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Unauthorized - missing token' }));
            return;
          }

          const shareToken = generateShareToken();
          const now = Date.now();

          shareTokenStore.set(shareToken, {
            userId: token,
            createdAt: now,
            expiresAt: now + TOKEN_EXPIRY_MS,
          });

          const host = req.headers.host || 'localhost:8089';
          const protocol = 'http';
          const shareLink = `${protocol}://${host}/share/${shareToken}`;

          console.log(`✓ Generated share link: /share/${shareToken}`);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ shareLink }));
        } catch (error) {
          console.error('Error generating share link:', error);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      });

      server.middlewares.use('/api/user-reflection/share', (req: any, res: any, next: any) => {
        if (req.method !== 'GET') {
          next();
          return;
        }

        try {
          const token = req.url.replace('/api/user-reflection/share/', '');

          if (!token) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Invalid token' }));
            return;
          }

          const tokenData = shareTokenStore.get(token);

          if (!tokenData) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Share link not found' }));
            return;
          }

          if (Date.now() > tokenData.expiresAt) {
            shareTokenStore.delete(token);
            res.statusCode = 410;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Share link has expired' }));
            return;
          }

          const sharedData = {
            name: 'My AI Twin',
            personality:
              'An innovative and thoughtful professional who enjoys solving complex problems and collaborating with others.',
            skills: ['Problem Solving', 'Leadership', 'Communication', 'Strategy'],
            mood: 'Inspired',
            description: 'This is my AI Twin - a digital representation of my personality and values.',
            avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop',
          };

          console.log(`✓ Retrieved shared data for token: ${token}`);

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(sharedData));
        } catch (error) {
          console.error('Error retrieving shared data:', error);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      });
    };
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), shareReflectionPlugin()],
  server: {
    host: "::",
    port: 8089,
    proxy: {
      "/api": {
        target: "https://anansiai.com/dotnet-api",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path,
      },
      "/anansiai": {
        target: "https://anansiai.com/dotnet-api",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    include: ["react", "react-dom", "canvg", "rgbcolor", "raf", "scheduler"], // <-- add canvg and rgbcolor
    force: true,
  },
  define: {
    "process.env": {},
  },
  build: {
    commonjsOptions: {
      include: [/react/, /react-dom/, /canvg/, /rgbcolor/, /raf/, /scheduler/], // <-- include canvg and rgbcolor
    },
  },
}));
