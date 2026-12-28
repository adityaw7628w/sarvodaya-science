import { GoogleGenAI } from "@google/genai";

const ALLOWED_GRADES = ["Class 8", "Class 9", "Class 10"];
const ALLOWED_SUBJECTS = ["Science", "Mathematics", "Social Science", "Hindi", "English"];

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
    const chapter = sanitizeText(body.chapter, 160);
    if (!chapter) {
      return {
        statusCode: 400,
        headers: jsonHeaders,
        body: JSON.stringify({ error: "Chapter name is required." }),
      };
    }

    const langNote =
      subject === "Hindi"
        ? "Write in clear Hindi (Devanagari script)."
        : "Write in crisp, student-friendly English.";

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
      return {
        statusCode: 502,
        headers: jsonHeaders,
        body: JSON.stringify({ error: "No notes generated. Please retry." }),
      };
    }

    return {
      statusCode: 200,
      headers: jsonHeaders,
      body: JSON.stringify({ sections: JSON.parse(rawText) }),
    };
  } catch (err) {
    console.error("[netlify/generate-notes]", err);
    return {
      statusCode: 500,
      headers: jsonHeaders,
      body: JSON.stringify({ error: "Could not generate notes right now. Please try again." }),
    };
  }
}
