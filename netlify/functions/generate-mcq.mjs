import { GoogleGenAI } from "@google/genai";

const ALLOWED_GRADES = ["Class 8", "Class 9", "Class 10"];
const ALLOWED_SUBJECTS = ["Science", "Mathematics", "Social Science", "Hindi", "English"];
const ALLOWED_TYPES = ["mixed", "normal", "assertion", "case", "pyq"];
const ALLOWED_DIFFICULTIES = ["Easy", "Board Standard", "Hard"];

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeText(val, maxLen) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

const jsonHeaders = {
  "Content-Type": "application/json",
};

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: jsonHeaders,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return {
        statusCode: 503,
        headers: jsonHeaders,
        body: JSON.stringify({
          error: "GEMINI_API_KEY is not set in Netlify Environment Variables.",
        }),
      };
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    const body = event.body ? JSON.parse(event.body) : {};
    const grade = ALLOWED_GRADES.includes(body.grade) ? body.grade : "Class 10";
    const subject = ALLOWED_SUBJECTS.includes(body.subject) ? body.subject : "Science";
    const chapter = sanitizeText(body.chapter, 160) || "Full Syllabus";
    const questionType = ALLOWED_TYPES.includes(body.questionType) ? body.questionType : "mixed";
    const difficulty = ALLOWED_DIFFICULTIES.includes(body.difficulty)
      ? body.difficulty
      : "Board Standard";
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
              type: { type: "string", enum: ["normal", "assertion", "case"] },
              yearTag: { type: "string" },
              q: { type: "string" },
              options: { type: "array", items: { type: "string" } },
              ans: { type: "integer" },
              sol: { type: "string" },
            },
            required: ["type", "yearTag", "q", "options", "ans", "sol"],
          },
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return {
        statusCode: 502,
        headers: jsonHeaders,
        body: JSON.stringify({ error: "No questions returned. Please try again." }),
      };
    }

    const parsed = JSON.parse(rawText);
    const questions = (Array.isArray(parsed) ? parsed : [])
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
          options: item.options.slice(0, 4).map((o) => sanitizeText(String(o), 300)),
          ans: safeAns,
          sol: sanitizeText(item.sol, 700),
        };
      });

    return {
      statusCode: 200,
      headers: jsonHeaders,
      body: JSON.stringify({ questions }),
    };
  } catch (err) {
    console.error("[netlify/generate-mcq]", err);
    return {
      statusCode: 500,
      headers: jsonHeaders,
      body: JSON.stringify({ error: "Could not generate questions right now. Please try again." }),
    };
  }
}
