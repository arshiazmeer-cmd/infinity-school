import express, { type Express, type Request, type Response } from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "node:url";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import fs from "fs";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/api/uploads", express.static(path.resolve("uploads")));

app.use("/api", router);

// In production, serve the built frontend and handle SPA routing.
if (process.env.NODE_ENV === "production") {
  // Resolve the path from this module's file URL so spaces and URL-escaped
  // characters in the deployment path are handled correctly.
  const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "public");

  if (fs.existsSync(publicDir)) {
    app.use(express.static(publicDir));

    // Express 5 requires named wildcards. The previous "*" pattern throws
    // during route registration and can prevent the production server starting.
    app.get("/{*splat}", (_req: Request, res: Response) => {
      res.sendFile(path.join(publicDir, "index.html"));
    });
  }
}

export default app;
