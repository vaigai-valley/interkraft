import dotenv from "dotenv";
dotenv.config();

import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const MODEL_NAME = "gemini-helium";

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function parseDataUrl(input: string, fallbackMime = "image/jpeg"): { mimeType: string; data: string } {
  const trimmed = input.trim();
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(trimmed);
  if (match) {
    return { mimeType: match[1], data: match[2] };
  }
  return { mimeType: fallbackMime, data: trimmed };
}

function extractSafeHttpUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const ROOM_ANALYSIS_SCHEMA = {
  type: "object",
  properties: {
    roomTitle: { type: "string", description: "Short architectural title for the space." },
    roomType: {
      type: "string",
      description: "Detected room type such as Living Room, Bedroom, Studio Loft, Dining Room, or Home Office.",
    },
    architectureSummary: {
      type: "string",
      description: "Two concise sentences describing light direction, flooring, wall finish, and spatial proportions.",
    },
    detectedColors: {
      type: "object",
      properties: {
        wallHex: { type: "string", description: "Dominant wall hex color." },
        floorHex: { type: "string", description: "Dominant floor hex color." },
        trimHex: { type: "string", description: "Trim or ceiling hex color." },
        windowSide: {
          type: "string",
          enum: ["left", "right", "back", "none"],
          description: "Where primary natural light enters.",
        },
      },
      required: ["wallHex", "floorHex", "trimHex", "windowSide"],
    },
    designConcepts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          subtitle: { type: "string" },
          description: { type: "string" },
          palette: {
            type: "array",
            items: { type: "string" },
            description: "Four coordinated hex colors.",
          },
          materials: {
            type: "array",
            items: { type: "string" },
            description: "Three key interior finishes.",
          },
        },
        required: ["id", "name", "subtitle", "description", "palette", "materials"],
      },
    },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          brandHint: { type: "string", description: "Design style or realistic brand tier label." },
          category: {
            type: "string",
            enum: ["Seating", "Tables", "Lighting", "Textiles", "Storage", "Decor"],
          },
          modelType: {
            type: "string",
            enum: [
              "sofa",
              "armchair",
              "coffee_table",
              "side_table",
              "floor_lamp",
              "rug",
              "sideboard",
              "dining_table",
              "plant",
              "wall_art",
              "bed",
              "bookshelf",
            ],
          },
          priceUsd: { type: "number" },
          material: { type: "string" },
          colorHex: { type: "string", description: "Primary finish hex color." },
          accentHex: { type: "string", description: "Secondary frame/leg/cushion hex color." },
          widthCm: { type: "number" },
          depthCm: { type: "number" },
          heightCm: { type: "number" },
          rationale: { type: "string", description: "Short reason this piece fits the room photo." },
          searchQuery: { type: "string", description: "Concise search query for buying a similar item online." },
          suggested2D: {
            type: "object",
            properties: {
              xPct: { type: "number", description: "Horizontal center percentage 18 to 82." },
              yPct: { type: "number", description: "Vertical anchor percentage 42 to 86." },
              scale: { type: "number", description: "Relative scale between 0.65 and 1.35." },
              zIndex: { type: "number" },
            },
            required: ["xPct", "yPct", "scale", "zIndex"],
          },
          suggested3D: {
            type: "object",
            properties: {
              x: { type: "number", description: "Room X coordinate in meters between -2.8 and 2.8." },
              z: { type: "number", description: "Room Z coordinate in meters between -2.2 and 2.0." },
              rotationDeg: { type: "number", description: "Yaw rotation in degrees." },
            },
            required: ["x", "z", "rotationDeg"],
          },
        },
        required: [
          "id",
          "name",
          "brandHint",
          "category",
          "modelType",
          "priceUsd",
          "material",
          "colorHex",
          "accentHex",
          "widthCm",
          "depthCm",
          "heightCm",
          "rationale",
          "searchQuery",
          "suggested2D",
          "suggested3D",
        ],
      },
    },
  },
  required: [
    "roomTitle",
    "roomType",
    "architectureSummary",
    "detectedColors",
    "designConcepts",
    "recommendations",
  ],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Analyze uploaded or captured room photo and return design concepts + 2D/3D furniture recommendations
  app.post("/api/analyze-room", async (req, res) => {
    try {
      const { imageBase64, mimeType, stylePreference, budgetTier, roomTypeHint } = req.body ?? {};
      if (typeof imageBase64 !== "string" || imageBase64.length < 32) {
        res.status(400).json({ error: "Please provide a valid room image." });
        return;
      }

      const parsed = parseDataUrl(imageBase64, typeof mimeType === "string" ? mimeType : "image/jpeg");
      const safeStyle = typeof stylePreference === "string" ? stylePreference.slice(0, 80) : "Warm Minimalist";
      const safeBudget = typeof budgetTier === "string" ? budgetTier.slice(0, 40) : "Mid-range";
      const safeRoomHint = typeof roomTypeHint === "string" ? roomTypeHint.slice(0, 60) : "Auto-detect";

      const ai = getAiClient();
      const prompt = [
        "Inspect this room photo carefully as a senior residential interior architect.",
        `Preferred aesthetic direction: ${safeStyle}.`,
        `Target budget tier: ${safeBudget}.`,
        `Room type hint: ${safeRoomHint}.`,
        "Return exactly 3 cohesive design concepts tailored to this room's light and finishes.",
        "Return exactly 8 well-proportioned furniture and decor recommendations that work together as one complete room layout without overlapping awkwardly.",
        "Use grounded, realistic dimensions in centimeters and realistic USD prices matching the requested budget tier.",
        "For suggested2D: position items naturally on the room floor/wall (rug near bottom center ~yPct 74, sofa ~yPct 68, coffee_table ~yPct 77, wall_art on back wall ~yPct 34, sideboard ~yPct 63, lamp/plant near sides).",
        "For suggested3D: room spans roughly X: [-3.2, 3.2] meters and Z: [-2.6, 2.4] meters (back wall at Z = -2.6). Keep furniture inside the room with clear walking clearance.",
        "Set realistic hex colors matching the material finishes and detected wall/floor tones.",
      ].join("\n");

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          "You are interkraft, a precise architectural interior designer. Always respond strictly with valid JSON matching the provided schema.",
        input: [
          {
            type: "image",
            mime_type: parsed.mimeType,
            data: parsed.data,
          },
          {
            type: "text",
            text: prompt,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: ROOM_ANALYSIS_SCHEMA,
        },
        generation_config: {
          thinking_level: "low",
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: "The design engine returned an empty response. Please try again." });
        return;
      }

      const cleanedText = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
      const analysis = JSON.parse(cleanedText);
      res.json({ analysis });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to analyze room photo.";
      console.error("analyze-room error:", error);
      const status = message.includes("GEMINI_API_KEY") ? 500 : 502;
      res.status(status).json({ error: message });
    }
  });

  // Search grounding endpoint to fetch live retail shopping links for any furniture item
  app.post("/api/shop-item", async (req, res) => {
    try {
      const { itemName, material, category, maxPrice, style } = req.body ?? {};
      if (typeof itemName !== "string" || itemName.trim().length === 0) {
        res.status(400).json({ error: "Item name is required." });
        return;
      }

      const ai = getAiClient();
      const queryParts = [
        itemName.trim().slice(0, 100),
        typeof material === "string" ? material.slice(0, 60) : "",
        typeof category === "string" ? category.slice(0, 40) : "",
        typeof style === "string" ? style.slice(0, 40) : "",
      ]
        .filter(Boolean)
        .join(" ");

      const priceNote =
        typeof maxPrice === "number" && Number.isFinite(maxPrice) && maxPrice > 0
          ? `Target budget around $${Math.round(maxPrice)} USD.`
          : "";

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          "You are a furniture sourcing specialist. Recommend 3 to 5 real, currently purchasable furniture options from reputable retailers (such as West Elm, CB2, Article, Design Within Reach, IKEA, Crate & Barrel, Wayfair, Lulu and Georgia, Castlery, or Herman Miller). Keep your summary concise and mention approximate prices when visible.",
        input: `Find real online shopping pages to buy furniture closely matching: "${queryParts}". ${priceNote} Summarize 3 to 4 strong matches with store names, key material notes, and typical price.`,
        tools: [{ type: "google_search" }],
        generation_config: {
          thinking_level: "low",
        },
        store: false,
      });

      const sourcesByUrl = new Map<string, { url: string; title: string; domain: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === "model_output") {
          for (const block of step.content ?? []) {
            if (block.type === "text") {
              for (const ann of block.annotations ?? []) {
                if (ann.type === "url_citation" && ann.url) {
                  const safeUrl = extractSafeHttpUrl(ann.url);
                  if (safeUrl && !sourcesByUrl.has(safeUrl)) {
                    let domain = "";
                    try {
                      domain = new URL(safeUrl).hostname.replace(/^www\./, "");
                    } catch {
                      domain = "retailer";
                    }
                    sourcesByUrl.set(safeUrl, {
                      url: safeUrl,
                      title: ann.title?.trim() || domain,
                      domain,
                    });
                  }
                }
              }
            }
          }
        }
      }

      res.json({
        summary: interaction.output_text?.trim() || "Retail options found below.",
        sources: Array.from(sourcesByUrl.values()).slice(0, 8),
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unable to fetch shopping links.";
      console.error("shop-item error:", error);
      res.status(502).json({ error: message });
    }
  });

  // Concise styling critique for the user's current drag-and-drop room layout
  app.post("/api/design-advice", async (req, res) => {
    try {
      const { roomTitle, roomType, placedItems, prompt } = req.body ?? {};
      const ai = getAiClient();
      const summary = Array.isArray(placedItems)
        ? placedItems
            .slice(0, 20)
            .map(
              (item: { name?: string; category?: string; priceUsd?: number }) =>
                `${item.name ?? "Item"} (${item.category ?? "Decor"}, $${item.priceUsd ?? 0})`
            )
            .join(", ")
        : "No items placed yet";

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction:
          "You are a concise architectural interior stylist. Reply in 3 short plain-text bullet points with practical spacing, proportion, lighting, or balance advice.",
        input: `Room: ${String(roomTitle ?? "Custom Room")} (${String(roomType ?? "Interior")}). Placed furniture: ${summary}. User note: ${String(prompt ?? "Critique this layout and suggest one high-impact improvement.")}`,
        generation_config: {
          thinking_level: "minimal",
        },
        store: false,
      });

      res.json({ advice: interaction.output_text?.trim() || "" });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unable to generate styling advice.";
      console.error("design-advice error:", error);
      res.status(502).json({ error: message });
    }
  });

  // Dev Vite middleware or production static serving
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".webmanifest")) {
            res.setHeader("Content-Type", "application/manifest+json");
          }
        },
      })
    );
    app.get("*", (req, res) => {
      if (req.path.startsWith("/api/")) {
        res.status(404).json({ error: "API route not found." });
        return;
      }
      const indexHtml = path.join(distPath, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Application build not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`interkraft server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
