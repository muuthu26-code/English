import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini safely
let ai: GoogleGenAI | null = null;
const apiKey = process.env.GEMINI_API_KEY;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("⚠️ GEMINI_API_KEY is not set. The app will notify users to set it in Settings > Secrets.");
}

// REST API endpoint for grammar and sentence checking
app.post("/api/check", async (req, res) => {
  const { text, targetTone, highThinking } = req.body;

  if (!text || typeof text !== "string" || text.trim() === "") {
    return res.status(400).json({ error: "Please provide a valid text input to check." });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Missing API configuration.",
      setupInstruction: "Please set your `GEMINI_API_KEY` in the Settings > Secrets panel of your AI Studio environment to enable real-time grammar checks."
    });
  }

  try {
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const charCount = text.length;
    const chosenTone = targetTone || "Standard";
    const isHighThinkingActive = !!highThinking;

    let contentsPrompt = `Perform a detailed grammar, spelling, punctuation, style, and tone check on the following text:
"${text}"

Your primary objective is to review this text and refine/rewrite it specifically matching the target tone: "${chosenTone}".
- Academic: Ensure elevated vocabulary, objective third-person perspectives, formal structures, and logical cohesion. Eliminate contractions where appropriate.
- Casual: Lighthearted, conversational, friendly, and highly approachable while remaining grammatically sound.
- Executive: Decisive, direct, clear, highly concise, and optimized for professional business contexts.
- Hospitality: Warm, welcoming, extremely polite, attentive, service-focused, and highly helpful, perfect for guest relations, travel, or client communication.
- Standard / General: Balanced clarity, correct mechanics, and natural syntax.`;

    if (isHighThinkingActive) {
      contentsPrompt += `\n\nCRITICAL - HIGH THINKING MODE IS ENABLED:
Provide a profound, step-by-step structural, semantic, and pedagogical critique in the 'detailedThinking' property. 
Deconstruct the syntax, analyze specific cognitive biases, explain stylistic pitfalls (such as redundant modifiers or weak passive structures), and lay down a step-by-step improvement logic. Use elegant, professional professional language.`;
    } else {
      contentsPrompt += `\n\nHigh thinking mode is disabled. Provide a brief, helpful summary comment under 'detailedThinking'.`;
    }

    contentsPrompt += `\n\nProvide the response in the specified JSON schema format. Identify all distinct errors and suggest direct replacements that can be performed relative to the original text to align it with standard grammar rules AND your target tone: "${chosenTone}". Also provide a summary, metrics, and alternative rewritten suggestions in different tones.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: "You are an elite proofreader, style guide editor, and linguistics professor. You analyze texts flawlessly, find all syntax errors, bad word choices, mechanical slipups, or wrong prepositions, and design clean, helpful corrections. If the input text is perfectly pristine and already fully correct, set isClean to true, leaves corrections array empty, but still supply alternative tone suggestions.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isClean: {
              type: Type.BOOLEAN,
              description: "True if the text has zero corrections to make; false if spelling, grammar, punctuation, or style can be improved."
            },
            correctedText: {
              type: Type.STRING,
              description: "The complete revised text matching all applied corrections."
            },
            generalSummary: {
              type: Type.STRING,
              description: "A concise 1-2 sentence overview of the grammar quality and potential polish."
            },
            detailedThinking: {
              type: Type.STRING,
              description: "When highThinking is true, this contains a full detailed step-by-step linguistic critique and pedagogical rationale. If highThinking is false, keep it extremely brief."
            },
            metrics: {
              type: Type.OBJECT,
              properties: {
                readabilityScore: {
                  type: Type.STRING,
                  description: "A readability evaluation like 'Very Easy (6th Grade)', 'Fairly Difficult (College)', etc."
                },
                tone: {
                  type: Type.STRING,
                  description: "The dominant tone detected: professional, urgent, conversational, friendly."
                }
              },
              required: ["readabilityScore", "tone"]
            },
            corrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: {
                    type: Type.STRING,
                    description: "A unique id: e.g. corr_1, corr_2."
                   },
                  original: {
                    type: Type.STRING,
                    description: "The exact fragment from the original input text to replace."
                  },
                  replacement: {
                    type: Type.STRING,
                    description: "The recommended corrected replacement word or phrase."
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "A simple educational description explaining the grammatical mistake or style reason."
                  },
                  category: {
                    type: Type.STRING,
                    description: "Must be one of: 'grammar', 'spelling', 'punctuation', 'style', 'word-choice'."
                  }
                },
                required: ["id", "original", "replacement", "explanation", "category"]
              },
              description: "The array of specific grammatical, spelling, or syntactic corrections."
            },
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tone: {
                    type: Type.STRING,
                    description: "Form name: e.g. 'Formal & Professional', 'Creative & Narrative', 'Casual & Friendly', 'Concise & Punchy'."
                  },
                  text: {
                    type: Type.STRING,
                    description: "Alternative styled version of the text matching this form."
                  }
                },
                required: ["tone", "text"]
              },
              description: "Clean rewritten variations optimized for styling tones."
            }
          },
          required: ["isClean", "correctedText", "generalSummary", "detailedThinking", "metrics", "corrections", "suggestions"]
        }
      }
    });

    const resultText = response.text?.trim() || "{}";
    const resultObj = JSON.parse(resultText);

    // Overwrite backend metrics just for correctness
    resultObj.metrics = {
      ...resultObj.metrics,
      wordCount,
      characterCount: charCount
    };

    return res.json(resultObj);
  } catch (error: any) {
    console.error("Gemini Grammar Check Error:", error);
    return res.status(500).json({
      error: "An error occurred during grammar analysis.",
      details: error.message || String(error)
    });
  }
});

// REST API endpoint for sentence-level rewrites in multiple tones
app.post("/api/rewrite", async (req, res) => {
  const { sentence, highThinking } = req.body;

  if (!sentence || typeof sentence !== "string" || sentence.trim() === "") {
    return res.status(400).json({ error: "Please provide a valid sentence input to rewrite." });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Missing API configuration.",
      setupInstruction: "Please set your `GEMINI_API_KEY` in the Settings > Secrets panel of your AI Studio environment to enable sentence rewrites."
    });
  }

  try {
    const isHighThinkingActive = !!highThinking;
    let contentsPrompt = `Perform high-quality sentence rewrites for the following text:
"${sentence}"

Generate 5 distinct rewritten variations corresponding to each of these tones:
- Standard: Balanced clarity, natural flow, and standard grammar.
- Academic: Scholarly vocabulary, third-person perspective, intellectual phrasing, and elimination of contractions.
- Casual: Approachable, conversational, lighthearted, and highly personal.
- Executive: Decisive, concise, high impact, direct, and optimized for key performance and business contexts.
- Hospitality: Exceptionally warm, welcoming, polite, conversational, service-oriented, customer-friendly, and polite (e.g., 'we would be absolutely delighted to assist you').`;

    if (isHighThinkingActive) {
       contentsPrompt += `\n\nCRITICAL - HIGH THINKING MODE IS ENABLED:
Provide a step-by-step copywriting rationale and semantic analysis detailing why and how these tones were designed in the 'detailedThinking' property.`;
    } else {
       contentsPrompt += `\n\nHigh thinking mode is disabled. Provide a brief comment under 'detailedThinking'.`;
    }

    contentsPrompt += `\n\nProvide the response in the specified JSON schema format.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: "You are an expert copywriter, conversational strategist, and creative brand editor. You write gorgeous rewritten sentences tailored exquisitely to different tones. Keep each rewrite extremely relevant, distinctive, and clean without extra fluff.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalSentence: {
              type: Type.STRING,
              description: "The original sentence provided."
            },
            detailedThinking: {
              type: Type.STRING,
              description: "A detailed copywriting critique of the sentence and layout strategy if highThinking is enabled, else minimal."
            },
            rewrites: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tone: {
                    type: Type.STRING,
                    description: "The targeted style, must be one of: 'Standard', 'Academic', 'Casual', 'Executive', 'Hospitality'."
                  },
                  text: {
                    type: Type.STRING,
                    description: "The fully rewritten text matching this style."
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "A 4-8 word description highlighting the stylistic modification."
                  }
                },
                required: ["tone", "text", "explanation"]
              }
            }
          },
          required: ["originalSentence", "detailedThinking", "rewrites"]
        }
      }
    });

    const resultText = response.text?.trim() || "{}";
    const resultObj = JSON.parse(resultText);
    return res.json(resultObj);
  } catch (error: any) {
    console.error("Gemini Sentence Rewrite Error:", error);
    return res.status(500).json({
      error: "An error occurred during sentence rewrite generation.",
      details: error.message || String(error)
    });
  }
});

// REST API endpoint for synonyms and contextual word suggestions
app.post("/api/synonyms", async (req, res) => {
  const { word, targetTone, context, highThinking } = req.body;

  if (!word || typeof word !== "string" || word.trim() === "") {
    return res.status(400).json({ error: "Please provide a valid word to search synonyms for." });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Missing API configuration.",
      setupInstruction: "Please set your `GEMINI_API_KEY` in the Settings > Secrets panel of your AI Studio environment to enable synonym queries."
    });
  }

  try {
    const chosenTone = targetTone || "Standard";
    const isHighThinkingActive = !!highThinking;

    let contentsPrompt = `Provide a list of highly accurate, contextually elegant synonyms for the word: "${word}".
Target draft tone style is countenanced as: "${chosenTone}".
Contextual passage or sentence where the word is located: "${context || "No context given"}"`;

    if (isHighThinkingActive) {
      contentsPrompt += `\n\nCRITICAL - HIGH THINKING MODE IS ENABLED:
Provide a profound semantic, etymological, and register-level copywriting breakdown for the synonyms in the 'detailedThinking' property. Analyze why certain words fit better relative to the context piece.`;
    } else {
      contentsPrompt += `\n\nHigh thinking mode is disabled. Provide a brief contextual nuance note under 'detailedThinking'.`;
    }

    contentsPrompt += `\n\nReturn the response in the specified JSON schema format. Please generate 5 to 7 high-quality synonyms spanning different possible literary tones ('Standard', 'Academic', 'Casual', 'Executive', 'Hospitality') to maximize appropriate selection.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: "You are an elite lexicographer and creative editor. You suggest beautiful, contextually appropriate synonym alternatives that fit perfectly into prose, along with explanations of their tone, shade of meaning, and suitability.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            word: {
              type: Type.STRING,
              description: "The original queried word"
            },
            detailedThinking: {
              type: Type.STRING,
              description: "Step-by-step semantic analysis or brief note regarding word selection and context fitting."
            },
            synonyms: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: {
                    type: Type.STRING,
                    description: "The alternative synonym term."
                  },
                  category: {
                    type: Type.STRING,
                    description: "The register or tone: Standard, Academic, Casual, Executive, or Hospitality."
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "How this synonym alters or enhances the feeling of the text."
                  },
                  suitability: {
                    type: Type.STRING,
                    description: "Evaluation: High, Medium, or Low based on the surrounding context sentence."
                  }
                },
                required: ["word", "category", "explanation", "suitability"]
              },
              description: "Array of elegant synonym recommendations."
            }
          },
          required: ["word", "detailedThinking", "synonyms"]
        }
      }
    });

    const resultText = response.text?.trim() || "{}";
    const resultObj = JSON.parse(resultText);
    return res.json(resultObj);
  } catch (error: any) {
    console.error("Gemini Synonyms Error:", error);
    return res.status(500).json({
      error: "An error occurred during synonym query generation.",
      details: error.message || String(error)
    });
  }
});

// REST API endpoint for structured multi-tone check as requested
app.post("/api/tone-proof", async (req, res) => {
  const { sentence } = req.body;

  if (!sentence || typeof sentence !== "string" || sentence.trim() === "") {
    // Graceful structured response for empty or nonsensical input
    return res.json({
      is_correct: false,
      identified_issues: "The submitted input string was empty or contained no readable word tokens.",
      corrections: {
        professional: "Please supply a valid, coherent sentence for validation.",
        casual: "Hey! Drop a real sentence in the input box so we can polish it up for you.",
        concise: "Input sentence is required.",
        persuasive: "Begin drafting today! Simply enter your text to unleash powerful, tone-optimized variations instantly."
      }
    });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Missing API configuration.",
      setupInstruction: "Please set your `GEMINI_API_KEY` in the Settings > Secrets panel of your AI Studio environment to enable tone-proof queries."
    });
  }

  try {
    const contentsPrompt = `You are an expert linguist and professional copy editor. Your goal is to analyze user-provided text for grammatical, punctuation, and syntactical errors.

When the user provides a sentence:

Identify Errors: If the sentence is correct, state that it is grammatically sound. If there are errors, briefly identify them.

Provide Variations: Always offer 3-4 corrected versions of the sentence, categorized by the following tones:

Professional: Polished, formal, and suitable for business or academic settings.

Casual: Relatable, conversational, and friendly.

Concise: Short, direct, and free of filler words.

Persuasive: Energetic, engaging, and action-oriented.

Input Sentence:
"${sentence}"

Output Format:
Please return the response strictly in JSON format to ensure programmatic integration:
{
"is_correct": boolean,
"identified_issues": "Description of errors found or null if none",
"corrections": {
"professional": "...",
"casual": "...",
"concise": "...",
"persuasive": "..."
}
}

If the input is empty or nonsensical, return an error message within the JSON structure.

Do not provide any introductory or concluding text. Only output the raw JSON object.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: "You are an expert linguist and professional copy editor. Your goal is to analyze user-provided text for grammatical, punctuation, and syntactical errors. You return JSON strictly matching the schema parameters, ensuring is_correct is a boolean flag, identified_issues lists any syntactic/grammatical/punctuation issues (or states that it is grammatically sound if correct), and corrections maps professional, casual, concise, and persuasive versions appropriately.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            is_correct: {
              type: Type.BOOLEAN,
              description: "Whether the input sentence has no grammatical or mechanical errors."
            },
            identified_issues: {
              type: Type.STRING,
              description: "Brief sentence identifying errors, or null if grammatically sound."
            },
            corrections: {
              type: Type.OBJECT,
              properties: {
                professional: {
                  type: Type.STRING,
                  description: "Corrected and polished variation in a professional/business tone."
                },
                casual: {
                  type: Type.STRING,
                  description: "Corrected and polished variation in an approachable, warm style."
                },
                concise: {
                  type: Type.STRING,
                  description: "Corrected and polished variation optimized for extreme brevity."
                },
                persuasive: {
                  type: Type.STRING,
                  description: "Corrected and polished variation crafted with energetic, engaging style."
                }
              },
              required: ["professional", "casual", "concise", "persuasive"]
            }
          },
          required: ["is_correct", "identified_issues", "corrections"]
        }
      }
    });

    const resultText = response.text?.trim() || "{}";
    const resultObj = JSON.parse(resultText);
    return res.json(resultObj);
  } catch (error: any) {
    console.error("Gemini Tone-Proof Error:", error);
    return res.status(500).json({
      error: "An error occurred during tone-based proofreading analysis.",
      details: error.message || String(error)
    });
  }
});

// REST API endpoint for drafting grammatically flawless sentences based on key points or rough ideas
app.post("/api/write-sentence", async (req, res) => {
  const { thought, tone, lengthBudget } = req.body;

  if (!thought || typeof thought !== "string" || thought.trim() === "") {
    return res.json({
      writtenSentence: "Please supply a rough thought, keywords, or raw ideas.",
      grammarNotes: "An input theme or prompt is required for the engine to construct correct syntax.",
      toneApplied: tone || "Standard"
    });
  }

  if (!ai) {
    return res.status(503).json({
      error: "Missing API configuration.",
      setupInstruction: "Please set your `GEMINI_API_KEY` in the Settings > Secrets panel of your AI Studio environment to enable the sentence writer."
    });
  }

  try {
    const chosenTone = tone || "Standard";
    const budget = lengthBudget || "Standard";

    const contentsPrompt = `You are an expert copywriter, professional linguist, and creative brand editor.
The user wants to write a grammatically correct, impeccably polished sentence based on this rough thought, notes, or raw draft:
"${thought}"

Target Tone Focus: "${chosenTone}"
Target Length Standard: "${budget}"

Your task is to write exactly ONE comprehensive, grammatically sound sentence that fits this description, and provide a polite, quick educational tip/note explaining the grammatical structure, punctuation, or word choice used to make it pristine.

Return the response strictly in JSON format matching this schema:
{
  "writtenSentence": "The single finished grammatically perfect sentence",
  "grammarNotes": "A brief 1-2 sentence description of the grammatical principles applied",
  "toneApplied": "${chosenTone}"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contentsPrompt,
      config: {
        systemInstruction: "You are an elite linguistic composer. You take messy, rough thoughts or keywords and turn them into a single grammatically impeccable sentence. You respond ONLY in valid JSON matching the exact schema requested.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            writtenSentence: {
              type: Type.STRING,
              description: "The complete grammatically perfect sentence created from the input focus."
            },
            grammarNotes: {
              type: Type.STRING,
              description: "Short comment outlining why this specific syntax layout is correct."
            },
            toneApplied: {
              type: Type.STRING,
              description: "The targeted style used: Standard, Academic, Casual, Executive, or Hospitality."
            }
          },
          required: ["writtenSentence", "grammarNotes", "toneApplied"]
        }
      }
    });

    const resultText = response.text?.trim() || "{}";
    const resultObj = JSON.parse(resultText);
    return res.json(resultObj);
  } catch (error: any) {
    console.error("Gemini Write-Sentence Error:", error);
    return res.status(500).json({
      error: "An error occurred while generating your grammatically correct sentence.",
      details: error.message || String(error)
    });
  }
});

// Configure Vite or Serve static site
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupServer();
