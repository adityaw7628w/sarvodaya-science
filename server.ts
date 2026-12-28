import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const ALLOWED_GRADES = ["Class 8", "Class 9", "Class 10"] as const;
const ALLOWED_SUBJECTS = ["Science", "Mathematics", "Social Science", "Hindi", "English"] as const;
const ALLOWED_TYPES = ["mixed", "normal", "assertion", "case", "pyq"] as const;
const ALLOWED_DIFFICULTIES = ["Easy", "Board Standard", "Hard"] as const;

interface GeneratedMCQ {
  type: "normal" | "assertion" | "case";
  yearTag: string;
  q: string;
  options: string[];
  ans: number;
  sol: string;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Generate CBSE MCQs & PYQs via Gemini Interactions API
  app.post("/api/generate-mcq", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: "AI service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.",
        });
      }

      const body = req.body ?? {};
      const grade = ALLOWED_GRADES.includes(body.grade) ? body.grade : "Class 10";
      const subject = ALLOWED_SUBJECTS.includes(body.subject) ? body.subject : "Science";
      const chapter = sanitizeText(body.chapter, 160) || "Full Syllabus";
      const questionType = ALLOWED_TYPES.includes(body.questionType) ? body.questionType : "mixed";
      const difficulty = ALLOWED_DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "Board Standard";
      const count = clampInt(body.count, 3, 15, 5);
      const language =
        body.language === "Hindi" || subject === "Hindi"
          ? "Hindi (Devanagari script)"
          : body.language === "Hinglish"
            ? "Simple English questions with friendly Hinglish solution explanations"
            : "Clear CBSE Board English";

      const typeGuidance =
        questionType === "pyq"
          ? "Focus strictly on authentic CBSE Previous Year Question (PYQ) style questions from 2018-2025 board/sample papers, and include the exact year/tag like 'CBSE 2024', 'CBSE 2023', 'CBSE Sample Paper', or 'NCERT Exemplar' in yearTag."
          : questionType === "assertion"
            ? "Generate ONLY Assertion (A) and Reason (R) questions with the 4 standard CBSE options."
            : questionType === "case"
              ? "Generate ONLY Case-Based / Competency scenario questions with a concise 2-3 line passage followed by 'Question: ...'."
              : questionType === "normal"
                ? "Generate ONLY direct & analytical NCERT concept 1-mark MCQs."
                : "Include a balanced CBSE mix: ~60% concept/PYQ MCQs, ~20% Assertion-Reason, and ~20% Case-Based/Competency questions.";

      const systemInstruction = [
        "You are Rahul Bhaiya, senior CBSE educator at Sarvodya Science Academy.",
        "Create accurate, strictly NCERT-aligned multiple choice questions for Indian CBSE students.",
        "Every question MUST have exactly 4 distinct options, a valid 0-based ans index (0, 1, 2, or 3), and a crisp, exam-ready explanation in sol.",
        "Use plain Unicode characters for math/chemistry (e.g. CO₂, H₂SO₄, →, ², ×, √, °, Ω) instead of raw LaTeX backslashes.",
        `Write output in: ${language}.`,
      ].join(" ");

      const prompt = [
        `Generate exactly ${count} CBSE MCQs.`,
        `Class: ${grade}`,
        `Subject: ${subject}`,
        `Chapter/Topic: ${chapter}`,
        `Difficulty: ${difficulty}`,
        `Style: ${typeGuidance}`,
        `For Assertion-Reason questions, set type to "assertion" and put "Assertion (A): ...\\nReason (R): ..." inside q.`,
        `For Case-Based questions, set type to "case" and put the short scenario followed by "\\nQuestion: ..." inside q.`,
        `For standard concept or PYQ MCQs, set type to "normal".`,
      ].join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: prompt,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                type: {
                  type: "string",
                  enum: ["normal", "assertion", "case"],
                },
                yearTag: {
                  type: "string",
                  description: "Short CBSE label such as 'CBSE 2024 PYQ', 'CBSE 2023', 'NCERT Exemplar', or 'Competency'.",
                },
                q: { type: "string", description: "The question text." },
                options: {
                  type: "array",
                  items: { type: "string" },
                  description: "Exactly 4 answer options without leading A/B/C/D letters.",
                },
                ans: {
                  type: "integer",
                  description: "0-based index of the correct option (0, 1, 2, or 3).",
                },
                sol: {
                  type: "string",
                  description: "Concise, accurate NCERT explanation for the correct answer.",
                },
              },
              required: ["type", "yearTag", "q", "options", "ans", "sol"],
            },
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: "No questions were returned. Please try again." });
      }

      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return res.status(502).json({ error: "Unexpected response format. Please retry." });
      }

      const questions: GeneratedMCQ[] = parsed
        .slice(0, 15)
        .filter((item) => item && typeof item.q === "string" && Array.isArray(item.options) && item.options.length >= 4)
        .map((item) => {
          const typeVal = item.type === "assertion" || item.type === "case" ? item.type : "normal";
          const ansNum = Number(item.ans);
          const safeAns = Number.isInteger(ansNum) && ansNum >= 0 && ansNum <= 3 ? ansNum : 0;
          return {
            type: typeVal,
            yearTag: sanitizeText(item.yearTag, 32) || "CBSE Practice",
            q: sanitizeText(item.q, 1200),
            options: item.options.slice(0, 4).map((o: unknown) => sanitizeText(String(o), 300)),
            ans: safeAns,
            sol: sanitizeText(item.sol, 700),
          };
        });

      return res.json({ questions });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate MCQs.";
      console.error("[/api/generate-mcq]", msg);
      if (msg.includes("API_KEY_INVALID") || msg.includes("PERMISSION_DENIED")) {
        return res.status(401).json({
          error: "Please verify your API key in Settings > Secrets and try again.",
        });
      }
      if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
        return res.status(429).json({
          error: "Rate limit reached. Please wait a few seconds and try again.",
        });
      }
      return res.status(500).json({ error: "Could not generate questions right now. Please try again." });
    }
  });

  // Generate structured quick revision notes for any Class 8-10 chapter
  app.post("/api/generate-notes", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: "AI service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.",
        });
      }

      const body = req.body ?? {};
      const grade = ALLOWED_GRADES.includes(body.grade) ? body.grade : "Class 10";
      const subject = ALLOWED_SUBJECTS.includes(body.subject) ? body.subject : "Science";
      const chapter = sanitizeText(body.chapter, 160);
      if (!chapter) {
        return res.status(400).json({ error: "Chapter name is required." });
      }

      const langNote = subject === "Hindi" ? "Write in clear Hindi (Devanagari script)." : "Write in crisp, student-friendly English.";

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        input: `Create exam-ready quick revision notes for ${grade} ${subject} — Chapter: "${chapter}" (CBSE NCERT syllabus). Include 4 to 5 concise sections covering key definitions, important dates/formulas/themes/grammar rules, and expected board exam points.`,
        system_instruction: `You are Rahul Bhaiya at Sarvodya Science Academy. ${langNote} Use clean Unicode symbols instead of raw LaTeX. Keep each bullet crisp and high-yield for CBSE exams.`,
        generation_config: { thinking_level: "low" },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                items: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      label: { type: "string" },
                      text: { type: "string" },
                    },
                    required: ["label", "text"],
                  },
                },
              },
              required: ["title", "items"],
            },
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        return res.status(502).json({ error: "No notes generated. Please retry." });
      }
      const sections = JSON.parse(rawText);
      return res.json({ sections });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate notes.";
      console.error("[/api/generate-notes]", msg);
      return res.status(500).json({ error: "Could not generate notes right now. Please try again." });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sarvodya Science Academy running on http://localhost:${PORT}`);
  });
}

startServer();
