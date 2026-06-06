/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  Check, 
  Trash2, 
  ArrowRight, 
  Clipboard, 
  Loader2, 
  RefreshCw, 
  AlertCircle, 
  Sparkles, 
  BookOpen, 
  ThumbsUp, 
  HelpCircle,
  Clock,
  SpellCheck,
  ChevronRight,
  Info,
  Layers,
  Heart,
  Search
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { AnalysisResponse, Correction, StyleSuggestion, SynonymsResponse, ToneProofResponse, SentenceWriterResponse } from "./types";

const SAMPLE_TEXTS = [
  {
    label: "Multiple Grammar & SV Errors",
    text: "They're is no way me and him is going to finish that report in time without no help at all.",
    description: "Spelling confusion, subject-verb agreement, and double negatives."
  },
  {
    label: "Wordy & Cliché Style",
    text: "At the end of the day, it is totally critical that we basically touch base to brainstorm and think outside the box.",
    description: "Jargon, empty fillers, clichés, and low impact writing."
  },
  {
    label: "Agreement & Prep",
    text: "The keys to the drawer has been lost under the table since three days.",
    description: "Subject-verb disagreement and time preposition confusion."
  },
  {
    label: "Business Email Polish",
    text: "i am writing to say that i am sorry for the delay and i hope we can talk next week so we can fix things.",
    description: "Informal casing, simple phrasing, and opportunities for executive polish."
  }
];

const GRAMMAR_TIPS = [
  { title: "Subject-Verb Agreement", desc: "Ensure verbs match their singular or plural subjects (e.g. 'She writes', not 'She write')." },
  { title: "Avoid Filler Words", desc: "Words like 'basically', 'actually', and 'totally' dilute impact. Let your active verbs do the work." },
  { title: "Sensible Prepositions", desc: "Time durations usually take 'for' instead of 'since' (e.g. 'for three days')." },
  { title: "Correct Homophones", desc: "Watch out for word pairs like 'They're / Their / There' or 'Its / It's'." }
];

export default function App() {
  const [text, setText] = useState("");
  const [targetTone, setTargetTone] = useState("Standard");
  const [analysing, setAnalysing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiInstruction, setApiInstruction] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  // Focus and sentence level rewriter controls
  const [canvasMode, setCanvasMode] = useState<"editor" | "rewriter" | "synonyms" | "toneProof" | "sentenceWriter">("editor");
  const [rewriteInput, setRewriteInput] = useState("");
  const [rewriting, setRewriting] = useState(false);
  const [rewriteData, setRewriteData] = useState<{
    originalSentence: string;
    detailedThinking?: string;
    rewrites: Array<{ tone: string; text: string; explanation: string }>;
  } | null>(null);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const [copiedRewriteIndex, setCopiedRewriteIndex] = useState<any>(null);
  const [highThinking, setHighThinking] = useState(false);

  // Auto-correction selection option
  const [autoCorrect, setAutoCorrect] = useState(false);
  const [autoCorrectAppliedCount, setAutoCorrectAppliedCount] = useState<number | null>(null);

  // AI Sentence Writer & Crafter states
  const [thoughtInput, setThoughtInput] = useState("");
  const [writeTone, setWriteTone] = useState("Standard");
  const [writeLength, setWriteLength] = useState("Standard");
  const [writingSentence, setWritingSentence] = useState(false);
  const [writtenSentenceData, setWrittenSentenceData] = useState<SentenceWriterResponse | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);

  // Synonym search and replace controls
  const [searchTerm, setSearchTerm] = useState("");
  const [replaceTerm, setReplaceTerm] = useState("");
  const [fetchingSynonyms, setFetchingSynonyms] = useState(false);
  const [synonymData, setSynonymData] = useState<SynonymsResponse | null>(null);
  const [synonymError, setSynonymError] = useState<string | null>(null);

  // Tone proofing structured JSON controller states
  const [toneProofInput, setToneProofInput] = useState("");
  const [toneProofing, setToneProofing] = useState(false);
  const [toneProofData, setToneProofData] = useState<ToneProofResponse | null>(null);
  const [toneProofError, setToneProofError] = useState<string | null>(null);

  // Loading animations loop text changes for charming UX
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (analysing) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % 4);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [analysing]);

  const loadingMessages = [
    "Consulting dictionary database...",
    "Analyzing syntax trees & dependencies...",
    "Scanning readability index scores...",
    "Drafting elegant stylistic alternatives..."
  ];

  const handleClear = () => {
    setText("");
    setAnalysis(null);
    setApiError(null);
    setApiInstruction(null);
  };

  const loadSample = (sample: string) => {
    setText(sample);
    setAnalysis(null);
    setApiError(null);
    setApiInstruction(null);
  };

  const handleAnalyze = async () => {
    if (!text.trim()) return;

    setAnalysing(true);
    setApiError(null);
    setApiInstruction(null);

    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text, targetTone, highThinking }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || "Failed to analyze grammar");
      }

      const data: AnalysisResponse = await response.json();
      if (autoCorrect && !data.isClean && data.correctedText) {
        setText(data.correctedText);
        setAutoCorrectAppliedCount(data.corrections.length || 1);
        setTimeout(() => setAutoCorrectAppliedCount(null), 5000);
        setAnalysis({
          ...data,
          isClean: true,
          corrections: []
        });
      } else {
        setAnalysis(data);
      }
    } catch (error: any) {
      console.error(error);
      setApiError(error.message || "Something went wrong during the analysis check.");
      if (error.message && error.message.includes("API configuration")) {
        setApiInstruction("Configure a Gemini API secret key in Secrets panel.");
      }
    } finally {
      setAnalysing(false);
    }
  };

  const applyCorrection = (correction: Correction) => {
    // Replace the specific original occurrence in the text input
    const index = text.indexOf(correction.original);
    if (index !== -1) {
      const updatedText = text.slice(0, index) + correction.replacement + text.slice(index + correction.original.length);
      setText(updatedText);

      // Remove correction from current state report synchronously
      if (analysis) {
        const updatedCorrections = analysis.corrections.filter((c) => c.id !== correction.id);
        setAnalysis({
          ...analysis,
          isClean: updatedCorrections.length === 0,
          corrections: updatedCorrections
        });
      }
    }
  };

  const applyAllCorrections = () => {
    if (!analysis) return;
    setText(analysis.correctedText);
    setAnalysis({
      ...analysis,
      isClean: true,
      corrections: []
    });
  };

  const copyToClipboard = (content: string, index: number | "original") => {
    navigator.clipboard.writeText(content).then(
      () => {
        if (index === "original") {
          setCopiedOriginal(true);
          setTimeout(() => setCopiedOriginal(false), 2000);
        } else {
          setCopiedIndex(index);
          setTimeout(() => setCopiedIndex(null), 2000);
        }
      },
      (err) => console.error("Clipboard copy failed: ", err)
    );
  };

  const useRewrite = (rewrittenText: string) => {
    setText(rewrittenText);
    // Mark corrections as cleared since they applied a whole styled sentence
    if (analysis) {
      setAnalysis({
        ...analysis,
        isClean: true,
        corrections: []
      });
    }
  };

  // Helper to split paragraph text into individual sentences for interactive selection
  const getSentencesFromText = (paragraph: string) => {
    if (!paragraph.trim()) return [];
    // Split sentences by punctuation followed by whitespace or string end
    const sentences = paragraph.match(/[^.!?\n]+[.!?\n]+(\s|$)/g) || [paragraph];
    return sentences.map(s => s.trim()).filter(s => s.length > 2);
  };

  // Trigger sentence-level tone variation checks via the backend /api/rewrite route
  const handleSentenceRewrite = async (sentenceText?: string) => {
    const textToQuery = sentenceText || rewriteInput;
    if (!textToQuery.trim()) return;

    setRewriting(true);
    setRewriteError(null);
    setRewriteData(null);

    // Keep the inputs in synchronized representation
    setRewriteInput(textToQuery);

    try {
      const response = await fetch("/api/rewrite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sentence: textToQuery, highThinking }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || "Failed to generate sentence variations");
      }

      const data = await response.json();
      setRewriteData(data);
    } catch (error: any) {
      console.error(error);
      setRewriteError(error.message || "Something went wrong during fine sentence rewriting.");
    } finally {
      setRewriting(false);
    }
  };

  // Adopt a single sentence revision inside the parent canvas text
  const adoptSentenceRewrite = (rewrittenText: string) => {
    if (!rewriteData) return;
    const original = rewriteData.originalSentence;
    const index = text.indexOf(original);

    if (index !== -1) {
      // Replace the precise original sentence segment cleanly
      const updatedText = text.slice(0, index) + rewrittenText + text.slice(index + original.length);
      setText(updatedText);
    } else {
      // Fallback fallback puts rewrite directly in editor
      setText(rewrittenText);
    }

    // Return view to standard writer
    setCanvasMode("editor");
    
    // Clear out stale manuscript analysis checks
    setAnalysis(null);
  };

  const copyRewriteToClipboard = (content: string, index: number) => {
    navigator.clipboard.writeText(content).then(
      () => {
        setCopiedRewriteIndex(index);
        setTimeout(() => setCopiedRewriteIndex(null), 2000);
      },
      (err) => console.error("Clipboard copy failed: ", err)
    );
  };

  const getOccurrencesCount = (term: string, source: string) => {
    if (!term.trim()) return 0;
    try {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      const matches = source.match(regex);
      return matches ? matches.length : 0;
    } catch (e) {
      return 0;
    }
  };

  const handleReplaceAll = () => {
    if (!searchTerm.trim()) return;
    try {
      const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      const newText = text.replace(regex, replaceTerm);
      setText(newText);
      setAnalysis(null);
    } catch (e) {
      console.error("Replacement error:", e);
    }
  };

  const handleFetchSynonyms = async (wordToQuery?: string) => {
    const targetWord = wordToQuery || searchTerm;
    if (!targetWord.trim()) return;

    setFetchingSynonyms(true);
    setSynonymError(null);
    setSynonymData(null);
    setSearchTerm(targetWord);

    try {
      const response = await fetch("/api/synonyms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ word: targetWord, targetTone, context: text, highThinking }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || "Failed to search synonyms");
      }

      const data: SynonymsResponse = await response.json();
      setSynonymData(data);
    } catch (error: any) {
      console.error(error);
      setSynonymError(error.message || "Something went wrong during synonym generation.");
    } finally {
      setFetchingSynonyms(false);
    }
  };

  const handleToneProof = async (sentenceText?: string) => {
    const textToQuery = sentenceText || toneProofInput || text;
    if (!textToQuery.trim()) return;

    setToneProofing(true);
    setToneProofError(null);
    setToneProofData(null);
    // Keep toneProofInput field synchronized
    setToneProofInput(textToQuery);

    try {
      const response = await fetch("/api/tone-proof", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sentence: textToQuery }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || "Failed to analyze with tone matrix proofing");
      }

      const data: ToneProofResponse = await response.json();
      setToneProofData(data);
    } catch (error: any) {
      console.error(error);
      setToneProofError(error.message || "Something went wrong during tone-based grammar checks.");
    } finally {
      setToneProofing(false);
    }
  };

  const handleWriteSentence = async () => {
    if (!thoughtInput.trim()) return;

    setWritingSentence(true);
    setWriteError(null);
    setWrittenSentenceData(null);

    try {
      const response = await fetch("/api/write-sentence", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          thought: thoughtInput,
          tone: writeTone,
          lengthBudget: writeLength
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || "Failed to generate grammatically sound sentences");
      }

      const data: SentenceWriterResponse = await response.json();
      setWrittenSentenceData(data);
    } catch (error: any) {
      console.error(error);
      setWriteError(error.message || "Something went wrong during grammatical sentence creation.");
    } finally {
      setWritingSentence(false);
    }
  };

  const handleRunMockAnalysis = () => {
    const testSentence = "We was planning to write a excellent draft but their is to many grammar slips in this text.";
    setText(testSentence);
    setCanvasMode("editor");
    setAnalysing(true);
    setApiError(null);
    setApiInstruction(null);
    setAnalysis(null);

    // Synchronize tone proof inputs
    setToneProofInput(testSentence);
    setToneProofData(null);
    setToneProofError(null);

    // Populate sentence writer with mock template
    setThoughtInput("sorry for late delivery because of traffic storm");
    setWrittenSentenceData({
      writtenSentence: "Please accept our sincere apologies for the delayed delivery, which was due to severe storm conditions disrupting standard transit routes.",
      grammarNotes: "Adopts a polite formal relative clause with correct passive voice agreement and appropriate prepositional phrasing.",
      toneApplied: "Executive"
    });

    setTimeout(() => {
      const mockResult: AnalysisResponse = {
        isClean: false,
        correctedText: "We were planning to write an excellent draft, but there are too many grammar slips in this text.",
        generalSummary: "The draft exhibits standard syntactic friction such as subject-verb agreement failures, misaligned indefinite articles, and homophone confusion.",
        detailedThinking: "CRITICAL ANALYSIS:\n- Adjusted 'We was' to plural agreement 'We were'.\n- Resolved indefinite article phonetics: 'a excellent' -> 'an excellent'.\n- Repaired possessive pronoun 'their' to contextual locative existentials 'there are'.\n- Replaced prefixing homophone 'to many' with intensive excess modifier 'too many'.",
        metrics: {
          readabilityScore: "52/100 (Unpolished)",
          tone: "Casual",
          wordCount: 16,
          characterCount: 82
        },
        corrections: [
          {
            id: "mock-1",
            original: "We was",
            replacement: "We were",
            explanation: "Plural subject 'We' requires the plural form 'were' to preserve standard subject-verb alignment.",
            category: "grammar"
          },
          {
            id: "mock-2",
            original: "a excellent",
            replacement: "an excellent",
            explanation: "The subsequent word begins with a vowel sound, requiring 'an' to promote phonetic flow.",
            category: "grammar"
          },
          {
            id: "mock-3",
            original: "their is",
            replacement: "there are",
            explanation: "Replaced possessive pronoun 'their' with locative existential 'there', matching plural 'slips' with 'are'.",
            category: "grammar"
          },
          {
            id: "mock-4",
            original: "to many",
            replacement: "too many",
            explanation: "The intensifier for count nouns or excess is spelled 'too', rather than the preposition 'to'.",
            category: "spelling"
          }
        ],
        suggestions: [
          {
            tone: "Executive",
            text: "We intended to generate an exceptional brief, but our current draft contains several grammatical errors."
          },
          {
            tone: "Academic",
            text: "Although our objective was to produce a superior manuscript, the existing treatise contains numerous syntactic discrepancies."
          },
          {
            tone: "Casual",
            text: "We wanted to write an awesome post, but this text is packed with style and grammar slip-ups."
          }
        ]
      };
      setAnalysis(mockResult);
      setAnalysing(false);

      // Instantly populate corresponding Mock Tone Proof response
      const mockToneProof: ToneProofResponse = {
        is_correct: false,
        identified_issues: "Friction points located: subject-verb agreement failure ('We was'), incorrect phonetic article ('a excellent'), possessive pronoun instead of existential ('their is'), and preposition/intensifier confusion ('to many').",
        corrections: {
          professional: "We were planning to write an excellent draft, but there are too many grammar slips in this text.",
          casual: "We were planning to write an awesome draft, but this text is packed with style and grammar slip-ups.",
          concise: "We planned to write an excellent draft, but too many errors remain.",
          persuasive: "While we aimed to craft an exceptional draft, this content requires comprehensive stylistic refinement!"
        }
      };
      setToneProofData(mockToneProof);
    }, 1500);
  };

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const charCount = text.length;

  return (
    <div className="min-h-screen bg-[#F9F7F2] text-[#1A1A1A] flex flex-col antialiased border-4 sm:border-8 border-[#1A1A1A]">
      {/* Dynamic Editorial Header */}
      <header className="border-b border-[#1A1A1A] bg-[#F9F7F2] py-5 px-6 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-baseline space-x-3 text-center sm:text-left select-none">
          <div className="bg-[#1A1A1A] text-[#F9F7F2] px-2 py-1 flex items-center justify-center font-serif text-lg font-black tracking-tight shrink-0 select-none border border-[#1A1A1A]">
            Sc.
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:space-x-4">
            <h1 className="text-3xl font-display italic font-bold tracking-tight text-[#1A1A1A]" id="main_app_title">
              Scribe.
            </h1>
            <span className="text-[10px] uppercase tracking-widest opacity-70 font-semibold font-mono">
              The Editorial Grammar Engine
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <span className="border border-[#1A1A1A] px-2.5 py-1 text-[9px] uppercase tracking-widest font-mono font-bold bg-[#1A1A1A] text-[#F9F7F2]">
            Draft Mode Active
          </span>
        </div>
      </header>

      {/* Main split work dashboard workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-5 gap-8">
        
        {/* LEFT COMPONENT: Input Editor Workspace */}
        <section className="lg:col-span-3 flex flex-col space-y-6">
          <div className="bg-white rounded-none border-2 border-[#1A1A1A] p-5 sm:p-8 shadow-[4px_4px_0px_0px_#1A1A1A] flex flex-col h-full min-h-[460px]" id="editor_card">
            <div className="flex items-center justify-between mb-6 border-b border-[#1A1A1A]/35 pb-4 flex-wrap gap-3">
              <div className="flex items-center space-x-2 text-[#1A1A1A]">
                <BookOpen className="h-4 w-4 stroke-[2.5]" />
                <h2 className="text-xs uppercase tracking-widest font-black font-sans">Your Draft Writing Canvas</h2>
              </div>
              <div className="flex items-center gap-3">
                {/* High Thinking Mode Toggle */}
                <button
                  onClick={() => setHighThinking(!highThinking)}
                  className={`px-3 py-1.5 text-[10px] uppercase font-mono tracking-widest font-black border transition-all cursor-pointer flex items-center gap-1.5 ${
                    highThinking
                      ? "bg-[#1B3024] text-[#F9F7F2] border-[#1B3024] shadow-[2px_2px_0px_0px_rgba(27,48,36,0.15)]"
                      : "bg-[#F9F7F2] text-[#1A1A1A]/70 border-[#1A1A1A]/30 hover:border-[#1A1A1A] hover:text-[#1A1A1A]"
                  }`}
                  id="high_thinking_toggle_btn"
                  title="Enable High Thinking Mode for profound linguistic critique & reasoning"
                >
                  <Sparkles className={`h-3.5 w-3.5 ${highThinking ? "text-amber-300 fill-amber-300 animate-pulse" : "text-[#1A1A1A]/50"}`} />
                  High Thinking: {highThinking ? "ON" : "OFF"}
                </button>

                <button
                  onClick={handleClear}
                  disabled={text.length === 0}
                  className="text-slate-400 hover:text-slate-900 disabled:opacity-40 transition-colors flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider cursor-pointer"
                  id="clear_canvas_btn"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Draft</span>
                </button>
              </div>
            </div>

            {/* Tab Navigation header */}
            <div className="flex border-b border-[#1A1A1A]/30 mb-5 pb-0 flex-wrap gap-1">
              <button
                onClick={() => setCanvasMode("editor")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  canvasMode === "editor"
                    ? "border-[#1A1A1A] text-[#1A1A1A] opacity-100 font-black"
                    : "border-transparent text-[#1A1A1A]/50 hover:text-[#1A1A1A]"
                }`}
                id="tab_mode_editor"
              >
                Manuscript Sandbox
              </button>
              <button
                onClick={() => setCanvasMode("rewriter")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  canvasMode === "rewriter"
                    ? "border-[#1A1A1A] text-[#1A1A1A] opacity-100 font-black"
                    : "border-transparent text-[#1A1A1A]/50 hover:text-[#1A1A1A]"
                }`}
                id="tab_mode_rewriter"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-600 fill-amber-500 animate-pulse" />
                Sentence Polisher
              </button>
              <button
                onClick={() => setCanvasMode("synonyms")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  canvasMode === "synonyms"
                    ? "border-[#1A1A1A] text-[#1A1A1A] opacity-100 font-black"
                    : "border-transparent text-[#1A1A1A]/50 hover:text-[#1A1A1A]"
                }`}
                id="tab_mode_synonyms"
              >
                <Search className="h-3.5 w-3.5 text-indigo-600 font-bold" />
                Synonyms & Update
              </button>
              <button
                onClick={() => setCanvasMode("toneProof")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  canvasMode === "toneProof"
                    ? "border-[#1A1A1A] text-[#1A1A1A] opacity-100 font-black"
                    : "border-transparent text-[#1A1A1A]/50 hover:text-[#1A1A1A]"
                }`}
                id="tab_mode_toneproof"
                title="Strict JSON Tone Matrix audit"
              >
                <Layers className="h-3.5 w-3.5 text-emerald-600 font-bold" />
                Tone Matrix
              </button>
              <button
                onClick={() => setCanvasMode("sentenceWriter")}
                className={`pb-3 px-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                  canvasMode === "sentenceWriter"
                    ? "border-[#1A1A1A] text-[#1A1A1A] opacity-100 font-black"
                    : "border-transparent text-[#1A1A1A]/50 hover:text-[#1A1A1A]"
                }`}
                id="tab_mode_sentence_writer"
                title="Grammatically Flawless AI Sentence Writer"
              >
                <Sparkles className="h-3.5 w-3.5 text-rose-600 font-bold" />
                Sentence Crafter
              </button>
            </div>

            {canvasMode === "editor" ? (
              <>
                {/* Tone Selector Segmented Toggle */}
                <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 bg-[#F9F7F2] p-3 border border-[#1A1A1A] rounded-none">
                  <span className="text-[10px] uppercase font-mono tracking-widest font-black text-[#1A1A1A] shrink-0 flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-amber-600 fill-amber-500" />
                    Manuscript Focus:
                  </span>
                  <div className="flex flex-wrap gap-1.5 flex-1" id="tone_selector_container">
                    {["Standard", "Academic", "Casual", "Executive", "Hospitality"].map((tone) => (
                      <button
                        key={tone}
                        onClick={() => setTargetTone(tone)}
                        className={`px-3 py-1 text-[10px] uppercase font-mono tracking-widest font-bold border transition-all cursor-pointer ${
                          targetTone === tone
                            ? "bg-[#1A1A1A] text-white border-[#1A1A1A] shadow-[2px_2px_0px_0px_rgba(0,0,0,0.15)]"
                            : "bg-white text-[#1A1A1A] border-[#1A1A1A]/35 hover:bg-[#F9F7F2] hover:border-[#1A1A1A]"
                        }`}
                        id={`tone_btn_${tone.toLowerCase()}`}
                        title={`Correct and proofread using an ${tone} styling focus`}
                      >
                        {tone}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Auto-Correction Option Toolbar & instant response status */}
                <div className="mb-4 flex flex-wrap gap-4 items-center justify-between border-b border-[#1A1A1A]/10 pb-3" id="autocorrect_toolbar">
                  <div className="flex items-center gap-2">
                    <label className="relative flex items-center gap-2 cursor-pointer group select-none">
                      <input
                        type="checkbox"
                        checked={autoCorrect}
                        onChange={(e) => setAutoCorrect(e.target.checked)}
                        className="sr-only peer"
                        id="auto_correct_toggle_checkbox"
                      />
                      <div className="w-8 h-4 bg-[#F9F7F2] rounded-none border border-[#1A1A1A] peer-focus:outline-none after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-[#1A1A1A] after:h-2 after:w-2 after:transition-all peer-checked:bg-emerald-600 peer-checked:after:translate-x-4"></div>
                      <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-[#1A1A1A] flex items-center gap-1 hover:underline">
                        <SpellCheck className="h-3.5 w-3.5 text-emerald-600 stroke-[2.5]" />
                        Auto-Correction Option: {autoCorrect ? "ON" : "OFF"}
                      </span>
                    </label>
                  </div>

                  {autoCorrectAppliedCount !== null && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="px-2.5 py-0.5 bg-emerald-50 text-emerald-800 border-2 border-emerald-600 text-[10px] font-mono uppercase font-black tracking-tight"
                    >
                      ✓ Auto-corrected {autoCorrectAppliedCount} friction point{autoCorrectAppliedCount > 1 ? "s" : ""} instantly!
                    </motion.div>
                  )}
                </div>

                {/* Input Form Text Area with Serif typewriter styling */}
                <div className="relative flex-1 flex flex-col">
                  <textarea
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      if (apiError) setApiError(null);
                    }}
                    placeholder="Begin typing or paste your literary drafts here. Scribe checks grammar flow, punctuation, redundancy, and tone varieties..."
                    className="w-full flex-1 min-h-[220px] resize-none border-0 p-1 text-[#2D2D2D] placeholder-slate-400 text-lg sm:text-xl font-serif leading-relaxed focus:ring-0 focus:outline-none bg-transparent"
                    id="sentence_textarea"
                  />

                  {/* Status Indicator inside textarea corner */}
                  {text.trim() && (
                    <div className="absolute top-2 right-2 hidden sm:block">
                      <div className="px-2 py-0.5 bg-[#1A1A1A] text-white text-[9px] uppercase tracking-widest font-mono font-bold">
                        Editing Live
                      </div>
                    </div>
                  )}
                </div>

                {/* Sub Info Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 border-t border-[#1A1A1A] mt-6 text-xs uppercase tracking-wider font-semibold text-slate-500">
                  <div className="flex items-center space-x-4 font-mono text-[11px] text-slate-600">
                    <span>Words: <strong className="text-[#1A1A1A] font-bold">{wordCount}</strong></span>
                    <span className="opacity-40">|</span>
                    <span>Characters: <strong className="text-[#1A1A1A] font-bold">{charCount}</strong></span>
                  </div>
                  
                  <button
                    onClick={handleAnalyze}
                    disabled={analysing || !text.trim()}
                    className="w-full sm:w-auto px-6 py-3 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white font-bold text-xs uppercase tracking-widest rounded-none border border-[#1A1A1A] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[2px_2px_0px_0px_#1A1A1A] active:translate-x-0 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center space-x-2 cursor-pointer"
                    id="analyze_submit_btn"
                  >
                    {analysing ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin p-0" />
                        <span>Evaluating Draft...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5 text-amber-200 fill-amber-200" />
                        <span>Check Manuscript</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : canvasMode === "rewriter" ? (
              // REWRITER TAB VIEW
              <div className="flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#1A1A1A] font-serif italic mb-1">
                      Linguistic Sentence-by-Sentence Refiner
                    </h3>
                    <p className="text-xs text-slate-600 font-serif leading-relaxed">
                      Select an individual sentence from your draft below, or type custom lines. Scribe will query Gemini to craft five tailored styles instantly.
                    </p>
                  </div>

                  {/* Active split sentences in manuscript */}
                  {getSentencesFromText(text).length > 0 ? (
                    <div>
                      <span className="text-[10px] uppercase font-mono tracking-widest font-black text-slate-500 block mb-2">
                        Draft Sentences (Click one to load and refine):
                      </span>
                      <div className="flex flex-col gap-1.5 max-h-[140px] overflow-y-auto border border-[#1A1A1A] p-2 bg-[#F9F7F2]">
                        {getSentencesFromText(text).map((sentence, sIdx) => {
                          const isLoaded = rewriteInput === sentence;
                          return (
                            <button
                              key={sIdx}
                              onClick={() => {
                                handleSentenceRewrite(sentence);
                              }}
                              className={`text-left text-xs p-2.5 transition-all text-[#1A1A1A] font-serif border cursor-pointer ${
                                isLoaded
                                  ? "bg-[#1A1A1A] text-white border-[#1A1A1A] italic"
                                  : "bg-white border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F9F7F2]"
                              }`}
                              title="Refine this sentence"
                            >
                              "{sentence}"
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* Textarea entry */}
                  <div className="relative flex flex-col border border-[#1A1A1A] bg-[#F9F7F2]/30 p-2.5">
                    <span className="text-[9px] uppercase font-mono tracking-wider text-slate-400 absolute top-2 right-3 font-semibold">
                      Individual Sentence Focus
                    </span>
                    <textarea
                      value={rewriteInput}
                      onChange={(e) => setRewriteInput(e.target.value)}
                      placeholder="Type or paste any target sentence you'd like to polish across all literary tones..."
                      className="w-full h-16 resize-none border-0 p-1 text-[#2D2D2D] placeholder-slate-400 text-sm font-serif leading-relaxed focus:ring-0 focus:outline-none bg-transparent"
                    />
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => handleSentenceRewrite()}
                    disabled={rewriting || !rewriteInput.trim()}
                    className="w-full px-5 py-3 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white font-bold text-xs uppercase tracking-widest rounded-none border border-[#1A1A1A] transition-all hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[3px_3px_0px_0px_#1A1A1A] disabled:opacity-40 flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    {rewriting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1 p-0" />
                        <span>Crafting Tone Profiles...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Generate Multi-Tone Alternatives</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Displaying rewrite errors */}
                {rewriteError && (
                  <div className="p-3 bg-red-50 border border-red-500 rounded-none text-xs text-red-900 font-mono">
                    {rewriteError}
                  </div>
                )}

                {/* Displaying the customized options for selecting */}
                {rewriteData && (
                  <div className="pt-4 border-t border-dashed border-[#1A1A1A]/30 space-y-4">
                    {rewriteData.detailedThinking && (
                      <div className="bg-[#F2FAF4] border border-[#1B3024]/25 p-3.5 rounded-none text-xs text-[#1B3024] font-serif italic relative">
                        <div className="text-[8px] uppercase tracking-widest font-sans font-black text-[#1B3024]/70 mb-1">
                          Linguistic Rationale & Copywriting Strategy:
                        </div>
                        <p className="whitespace-pre-line leading-relaxed">
                          {rewriteData.detailedThinking}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-mono tracking-widest font-black text-[#1A1A1A]">
                        Generated Polished Variations:
                      </span>
                      <span className="text-[9px] font-bold text-slate-500">
                        Select an option to replace in draft
                      </span>
                    </div>

                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      {rewriteData.rewrites.map((option, oIdx) => {
                        const isCopied = copiedRewriteIndex === oIdx;
                        const badgeColors: Record<string, string> = {
                          Standard: "bg-slate-100 text-slate-800 border-slate-350",
                          Academic: "bg-indigo-50 text-indigo-900 border-indigo-250",
                          Casual: "bg-sky-50 text-sky-950 border-sky-250",
                          Executive: "bg-emerald-50 text-emerald-950 border-emerald-250",
                          Hospitality: "bg-amber-50 text-amber-950 border-amber-300",
                        };

                        return (
                          <div
                            key={oIdx}
                            className="p-3.5 bg-white border border-[#1A1A1A] rounded-none hover:bg-[#F9F7F2]/40 transition-all flex flex-col justify-between space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className={`px-2 py-0.5 text-[8px] font-mono font-bold uppercase border ${badgeColors[option.tone] || "bg-slate-50 text-slate-600"}`}>
                                {option.tone}
                              </span>

                              <div className="flex items-center space-x-1.5">
                                <button
                                  onClick={() => copyRewriteToClipboard(option.text, oIdx)}
                                  className="p-1 px-1.5 border border-[#1A1A1A] bg-white text-[#1A1A1A] hover:bg-slate-50 transition-all flex items-center cursor-pointer text-[10px]"
                                  title="Copy text snippet"
                                >
                                  {isCopied ? (
                                    <Check className="h-3 w-3 text-emerald-600 p-0" />
                                  ) : (
                                    <Clipboard className="h-3 w-3" />
                                  )}
                                </button>
                                <button
                                  onClick={() => adoptSentenceRewrite(option.text)}
                                  className="text-[9px] font-black uppercase tracking-widest text-[#F9F7F2] bg-[#1A1A1A] hover:bg-[#333333] border border-[#1A1A1A] px-2.5 py-1 rounded-none transition-all cursor-pointer"
                                >
                                  Replace in Manuscript
                                </button>
                              </div>
                            </div>

                            <p className="text-xs italic font-serif leading-relaxed text-[#1A1A1A]">
                              "{option.text}"
                            </p>

                            <p className="text-[10px] text-slate-500 font-serif italic border-l border-slate-300 pl-2">
                              {option.explanation}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : canvasMode === "synonyms" ? (
              // SYNONYMS & REPLACE TAB VIEW
              <div className="flex-1 flex flex-col justify-between space-y-5" id="synonyms_view_container">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#1A1A1A] font-serif italic mb-1">
                      Contextual Synonym Finder & Replacement Desk
                    </h3>
                    <p className="text-xs text-slate-600 font-serif leading-relaxed">
                      Search for specific terms in your active canvas to replace them globally, or ask Gemini to provide beautiful synonym alternatives suited to your target tone & draft context.
                    </p>
                  </div>

                  {/* Find & Replace Controls */}
                  <div className="bg-[#F9F7F2] border border-[#1A1A1A] p-4 space-y-3 rounded-none">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-600 block">Search Term</label>
                        <div className="relative flex items-center">
                          <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Word to replace..."
                            className="bg-white border-2 border-[#1A1A1A] px-3 py-2 text-xs font-serif w-full focus:outline-none focus:ring-0"
                            id="search_term_input"
                          />
                          {searchTerm && (
                            <span className="absolute right-2 px-1.5 py-0.5 bg-[#1A1A1A] text-white text-[8px] font-mono rounded-none">
                              {getOccurrencesCount(searchTerm, text)} found
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-600 block">Replace With</label>
                        <input
                          type="text"
                          value={replaceTerm}
                          onChange={(e) => setReplaceTerm(e.target.value)}
                          placeholder="Replacement word..."
                          className="bg-white border-2 border-[#1A1A1A] px-3 py-2 text-xs font-serif w-full focus:outline-none focus:ring-0"
                          id="replace_term_input"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <button
                        onClick={() => handleFetchSynonyms()}
                        disabled={fetchingSynonyms || !searchTerm.trim()}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-mono text-[10px] font-bold uppercase tracking-wider rounded-none border border-indigo-700 hover:shadow-[2px_2px_0px_0px_rgba(79,70,229,0.15)] disabled:opacity-40 flex items-center space-x-1.5 cursor-pointer text-center"
                        id="find_synonyms_btn"
                      >
                        {fetchingSynonyms ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Consulting Thesaurus...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3 text-amber-200 fill-amber-200" />
                            <span>Generate AI Synonyms</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={handleReplaceAll}
                        disabled={!searchTerm.trim() || getOccurrencesCount(searchTerm, text) === 0}
                        className="px-3.5 py-2 bg-[#1A1A1A] hover:bg-slate-800 text-white font-mono text-[10px] font-bold uppercase tracking-wider rounded-none border border-[#1A1A1A] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.15)] disabled:opacity-40 cursor-pointer"
                        id="replace_all_btn"
                      >
                        Replace All {searchTerm && `(${getOccurrencesCount(searchTerm, text)})`}
                      </button>
                    </div>
                  </div>

                  {/* Synonym query errors */}
                  {synonymError && (
                    <div className="p-3 bg-red-50 border border-red-500 rounded-none text-xs text-red-900 font-mono">
                      {synonymError}
                    </div>
                  )}

                  {/* Displaying synonym data */}
                  {synonymData && (
                    <div className="pt-2 border-t border-dashed border-[#1A1A1A]/30 space-y-4">
                      {synonymData.detailedThinking && (
                        <div className="bg-[#F2FAF4] border border-[#1B3024]/25 p-3.5 rounded-none text-xs text-[#1B3024] font-serif italic relative">
                          <div className="text-[8px] uppercase tracking-widest font-sans font-black text-[#1B3024]/70 mb-1">
                            Lexical Analysis & Suitability:
                          </div>
                          <p className="whitespace-pre-line leading-relaxed">
                            {synonymData.detailedThinking}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-mono tracking-widest font-black text-[#1A1A1A]">
                          Recommended Synonym Replacements:
                        </span>
                        <span className="text-[9px] font-bold text-slate-500">
                          Click to enter as direct replacement
                        </span>
                      </div>

                      <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
                        {synonymData.synonyms.map((syn, idx) => {
                          const badgeColors: Record<string, string> = {
                            Standard: "bg-slate-100 text-slate-800 border-slate-350",
                            Academic: "bg-indigo-50 text-indigo-900 border-indigo-250",
                            Casual: "bg-sky-50 text-sky-950 border-sky-250",
                            Executive: "bg-emerald-50 text-emerald-950 border-emerald-250",
                            Hospitality: "bg-amber-50 text-amber-950 border-amber-300",
                          };

                          const suitColors: Record<string, string> = {
                            High: "text-emerald-700 bg-emerald-55/10 border-emerald-305",
                            Medium: "text-amber-700 bg-amber-55/10 border-amber-305",
                            Low: "text-red-700 bg-red-55/10 border-red-305",
                          };

                          return (
                            <div
                              key={idx}
                              className="p-3 bg-white border border-[#1A1A1A] rounded-none hover:bg-slate-50 transition-all flex flex-col justify-between space-y-2.5"
                            >
                              <div className="flex items-center justify-between flex-wrap gap-1.5">
                                <span className="font-serif italic font-bold text-sm text-[#1A1A1A]">
                                  "{syn.word}"
                                </span>

                                <div className="flex items-center gap-1.5 font-mono text-[9px]">
                                  <span className={`px-1.5 py-0.5 border uppercase font-bold ${badgeColors[syn.category] || "bg-slate-50 text-slate-600"}`}>
                                    {syn.category}
                                  </span>
                                  <span className={`px-1.5 py-0.5 border uppercase font-bold ${suitColors[syn.suitability] || "bg-slate-50 text-slate-600"}`}>
                                    Fit: {syn.suitability}
                                  </span>
                                  <button
                                    onClick={() => setReplaceTerm(syn.word)}
                                    className="px-2 py-0.5 border border-[#1A1A1A] hover:bg-[#1A1A1A] hover:text-white transition-all rounded-none cursor-pointer uppercase font-black"
                                    title="Set as replacement term"
                                  >
                                    Select
                                  </button>
                                  <button
                                    onClick={() => {
                                      try {
                                        const escaped = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                                        const regex = new RegExp(escaped, 'gi');
                                        const newText = text.replace(regex, syn.word);
                                        setText(newText);
                                        setReplaceTerm(syn.word);
                                        setAnalysis(null);
                                      } catch (e) {
                                        console.error(e);
                                      }
                                    }}
                                    className="px-2 py-0.5 bg-[#1A1A1A] text-white hover:bg-indigo-600 border border-[#1A1A1A] hover:border-indigo-600 transition-all rounded-none cursor-pointer uppercase font-black"
                                    title="Replace right away in draft"
                                  >
                                    Insert
                                  </button>
                                </div>
                              </div>

                              <p className="text-[11px] leading-relaxed text-slate-600 font-serif italic pl-2 border-l border-[#1A1A1A]/20">
                                {syn.explanation}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : canvasMode === "toneProof" ? (
              // TONE PROOF TAB VIEW (Multi-Tone Structured Proofreader)
              <div className="flex-1 flex flex-col justify-between space-y-5" id="toneproof_view_container">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-[#1A1A1A] font-serif italic mb-1">
                      Structured Tone Matrix & Multi-Flavor Polisher
                    </h3>
                    <p className="text-xs text-slate-600 font-serif leading-relaxed">
                      Linguistically audit any sentence below. Evaluates grammatical accuracy at the structural level, detects precise friction points, and simultaneously generates four context-appropriate variations that you can adopt directly.
                    </p>
                  </div>

                  {/* Sentences index from draft to load */}
                  {getSentencesFromText(text).length > 0 && (
                    <div>
                      <span className="text-[10px] uppercase font-mono tracking-widest font-black text-slate-500 block mb-2">
                        Load sentence from active manuscript:
                      </span>
                      <div className="flex flex-col gap-1.5 max-h-[110px] overflow-y-auto border border-[#1A1A1A] p-2 bg-[#F9F7F2]">
                        {getSentencesFromText(text).map((sentence, sIdx) => {
                          const isLoaded = toneProofInput === sentence;
                          return (
                            <button
                              key={sIdx}
                              onClick={() => {
                                handleToneProof(sentence);
                              }}
                              className={`text-left text-xs p-2.5 transition-all text-[#1A1A1A] font-serif border cursor-pointer ${
                                isLoaded
                                  ? "bg-[#1A1A1A] text-white border-[#1A1A1A] italic"
                                  : "bg-white border-[#1A1A1A]/10 hover:border-[#1A1A1A] hover:bg-[#F9F7F2]"
                              }`}
                              title="Audit this sentence"
                            >
                              "{sentence}"
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Sentence Area input */}
                  <div className="bg-[#F9F7F2] border border-[#1A1A1A] p-4 space-y-3 rounded-none">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-600 block flex items-center justify-between">
                        <span>Sentence under Review</span>
                        {toneProofInput.trim() && (
                          <span className="text-[9px] lowercase font-mono font-normal text-slate-400">
                            {toneProofInput.length} chars
                          </span>
                        )}
                      </label>
                      <textarea
                        value={toneProofInput}
                        onChange={(e) => setToneProofInput(e.target.value)}
                        placeholder="Type or select a sentence to execute multi-tone audit..."
                        className="bg-white border-2 border-[#1A1A1A] px-3 py-2 text-xs font-serif w-full h-16 resize-none focus:outline-none focus:ring-0"
                        id="toneproof_input"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <button
                        onClick={() => handleToneProof()}
                        disabled={toneProofing || !toneProofInput.trim()}
                        className="flex-grow px-3.5 py-2.5 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-white font-mono text-[10px] font-bold uppercase tracking-widest rounded-none border border-[#1A1A1A] disabled:opacity-40 flex items-center justify-center space-x-1.5 cursor-pointer text-center hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.15)] transition-all"
                        id="run_tone_proof_btn"
                      >
                        {toneProofing ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin" />
                            <span>Interrogating Grammar Matrix...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3 text-amber-200 fill-amber-200 animate-pulse" />
                            <span>Audit & Generate Tone Matrix</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Errors display */}
                  {toneProofError && (
                    <div className="p-3 bg-red-50 border border-red-500 rounded-none text-xs text-red-900 font-mono">
                      {toneProofError}
                    </div>
                  )}

                  {/* Tone Proof Matrix results rendering */}
                  {toneProofData && (
                    <div className="pt-2 border-t border-dashed border-[#1A1A1A]/30 space-y-4">
                      
                      {/* Success / Warning State Indicator Cards */}
                      {toneProofData.is_correct ? (
                        <div className="bg-[#EDF7ED] border-2 border-emerald-600 p-4 rounded-none text-[#1E4620] flex items-start space-x-3">
                          <div className="bg-emerald-600 text-white p-1 rounded-none font-bold text-[10px] shrink-0">✓</div>
                          <div>
                            <span className="text-[10px] uppercase font-mono tracking-widest font-black text-emerald-800 block mb-0.5">
                              Syntactically Sound
                            </span>
                            <p className="text-xs font-serif leading-relaxed italic">
                              {toneProofData.identified_issues || "Scribe evaluated the input sentence and detected zero mechanical, stylistic, or lexical errors."}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-[#FFF5F5] border-2 border-rose-500 p-4 rounded-none text-[#5C1D1D] flex items-start space-x-3">
                          <span className="bg-rose-500 text-white px-2 py-0.5 font-mono text-[9px] font-bold shrink-0">WARNING</span>
                          <div>
                            <span className="text-[10px] uppercase font-mono tracking-widest font-black text-rose-800 block mb-0.5 animate-pulse">
                              Linguistic Friction Points Detected
                            </span>
                            <p className="text-xs font-serif leading-relaxed">
                              {toneProofData.identified_issues}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Tones Matrix Cards */}
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-mono tracking-widest font-black text-[#1A1A1A]">
                          Tone-Categorized Variations:
                        </span>
                        <span className="text-[9px] font-mono font-bold text-slate-500">
                          JSON OUTPUT Programmatic Bindings
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3.5 max-h-[380px] overflow-y-auto pr-1">
                        {[
                          { key: "professional", title: "Professional Tone", desc: "Polished, formal, and suitable for business/academia", style: "bg-indigo-50/40 border-indigo-200" },
                          { key: "casual", title: "Casual Tone", desc: "Relatable, conversational, tone-friendly, and lightweight", style: "bg-amber-50/40 border-amber-200" },
                          { key: "concise", title: "Concise Tone", desc: "Short, ultra-direct, optimized for brevity and reading speed", style: "bg-emerald-50/40 border-emerald-200" },
                          { key: "persuasive", title: "Persuasive Tone", desc: "Energetic, highly engaging, compelling, and action-oriented", style: "bg-purple-50/40 border-purple-200" }
                        ].map((toneConfig) => {
                          const correctionText = toneProofData.corrections[toneConfig.key as keyof typeof toneProofData.corrections];
                          if (!correctionText) return null;
                          const isCopied = copiedRewriteIndex === (toneConfig.key as any);

                          return (
                            <div
                              key={toneConfig.key}
                              className={`p-3.5 border border-[#1A1A1A]/70 rounded-none bg-white hover:bg-slate-50/50 transition-all flex flex-col justify-between space-y-2.5`}
                            >
                              <div className="flex items-center justify-between flex-wrap gap-2">
                                <div>
                                  <span className="font-mono font-black text-[10px] uppercase tracking-wider text-[#1A1A1A] block">
                                    {toneConfig.title}
                                  </span>
                                  <span className="text-[9px] text-slate-500 block font-serif">
                                    {toneConfig.desc}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 font-mono text-[9px]">
                                  <button
                                    onClick={() => copyRewriteToClipboard(correctionText, toneConfig.key as any)}
                                    className="px-2 py-1 border border-[#1A1A1A] hover:bg-slate-100 transition-all rounded-none cursor-pointer uppercase font-black bg-white flex items-center gap-1"
                                    title="Copy variation to copyholder"
                                  >
                                    {isCopied ? (
                                      <>
                                        <Check className="h-2.5 w-2.5 text-emerald-600" />
                                        <span>Copied!</span>
                                      </>
                                    ) : (
                                      <span>Copy</span>
                                    )}
                                  </button>
                                  <button
                                    onClick={() => {
                                      // Adopt segment rewrite
                                      const original = toneProofInput;
                                      const index = text.indexOf(original);
                                      if (index !== -1 && original.trim() !== "") {
                                        const updatedText = text.slice(0, index) + correctionText + text.slice(index + original.length);
                                        setText(updatedText);
                                      } else {
                                        setText(correctionText);
                                      }
                                      setCanvasMode("editor");
                                      setAnalysis(null);
                                    }}
                                    className="px-2 py-1 bg-[#1A1A1A] text-white hover:bg-[#333333] border border-[#1A1A1A] transition-all rounded-none cursor-pointer uppercase font-black"
                                    title="Adopt as primary text alignment"
                                  >
                                    Adopt
                                  </button>
                                </div>
                              </div>

                              <p className="text-xs leading-relaxed text-[#1A1A1A] font-serif font-semibold bg-[#F9F7F2] p-2.5 border border-[#1A1A1A]/20 italic">
                                "{correctionText}"
                              </p>
                            </div>
                          );
                        })}
                      </div>

                    </div>
                  )}
                </div>
              </div>
            ) : (
              // AI SENTENCE WRITER & CRAFTER TAB VIEW 
              <div className="flex-1 flex flex-col justify-between space-y-5" id="sentencewriter_view_container">
                <div className="space-y-4">
                  <div>
                    <h2 className="text-sm font-bold text-[#1A1A1A] font-serif italic mb-1 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="h-4 w-4 text-rose-600 animate-pulse" />
                      AI Sentence Crafter & Writer
                    </h2>
                    <p className="text-xs text-slate-600 font-serif leading-relaxed font-serif">
                      Transform rough ideas, raw keywords, or quick bullet points into grammatically immaculate, beautifully styled sentences instantly.
                    </p>
                  </div>

                  <div className="bg-[#F9F7F2] border border-[#1A1A1A] p-4 space-y-3 rounded-none">
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-600 block">
                        Raw thoughts or Key words (e.g., "apologize for client delay weather storm")
                      </label>
                      <textarea
                        value={thoughtInput}
                        onChange={(e) => setThoughtInput(e.target.value)}
                        placeholder="Type raw ideas, keywords, or basic fragments here..."
                        className="bg-white border-2 border-[#1A1A1A] px-3 py-2 text-xs font-serif w-full h-16 resize-none focus:outline-none focus:ring-0"
                        id="sentence_writer_thought_input"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-600 block">
                          Stylistic Tone focus
                        </label>
                        <select
                          value={writeTone}
                          onChange={(e) => setWriteTone(e.target.value)}
                          className="bg-white border-2 border-[#1A1A1A] px-2 py-1.5 text-xs font-serif w-full focus:outline-none"
                          id="sentence_writer_tone_select"
                        >
                          {["Standard", "Academic", "Casual", "Executive", "Hospitality"].map((tone) => (
                            <option key={tone} value={tone}>{tone}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-slate-600 block">
                          Length constraints
                        </label>
                        <select
                          value={writeLength}
                          onChange={(e) => setWriteLength(e.target.value)}
                          className="bg-white border-2 border-[#1A1A1A] px-2 py-1.5 text-xs font-serif w-full focus:outline-none"
                          id="sentence_writer_length_select"
                        >
                          {["Short / Concise", "Standard Length", "Detailed / Elaborate"].map((len) => (
                            <option key={len} value={len}>{len}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={handleWriteSentence}
                        disabled={writingSentence || !thoughtInput.trim()}
                        className="w-full px-3.5 py-2.5 bg-[#1A1A1A] hover:bg-rose-700 hover:border-rose-700 text-white font-mono text-[10px] font-bold uppercase tracking-widest rounded-none border border-[#1A1A1A] disabled:opacity-40 flex items-center justify-center space-x-1.5 cursor-pointer text-center hover:translate-x-[-1px] hover:translate-y-[-1px] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.15)] transition-all animate-none"
                        id="run_sentence_writer_btn"
                      >
                        {writingSentence ? (
                          <>
                            <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                            <span>Synthesizing Flawless Prosody...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3 w-3 text-amber-250 fill-amber-250 animate-pulse mr-1.5" />
                            <span>Draft Grammatically Flawless Sentence</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {writeError && (
                    <div className="p-3 bg-red-100 border border-red-500 rounded-none text-xs text-red-900 font-mono">
                      {writeError}
                    </div>
                  )}

                  {writtenSentenceData && (
                    <div className="pt-2 border-t border-dashed border-[#1A1A1A]/30 space-y-4" id="sentence_writer_output_box">
                      
                      <div className="bg-slate-50 border border-[#1A1A1A]/40 p-4 rounded-none space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="font-mono font-black text-[10px] uppercase tracking-wider text-[#1A1A1A]">
                            Engine Output:
                          </span>
                          <span className="px-1.5 py-0.5 bg-rose-50 text-rose-800 border-rose-300 border font-mono text-[8px] font-bold uppercase">
                            {writtenSentenceData.toneApplied} Tone
                          </span>
                        </div>

                        <p className="text-xs leading-relaxed text-[#1A1A1A] font-serif font-semibold bg-white p-3 border border-[#1A1A1A]/20 italic select-all">
                          "{writtenSentenceData.writtenSentence}"
                        </p>

                        {writtenSentenceData.grammarNotes && (
                          <div className="pt-2 border-t border-[#1A1A1A]/10 text-[10px] leading-relaxed text-slate-600 font-serif italic">
                            <strong className="text-[#1A1A1A] font-bold block uppercase tracking-wider text-[8px] mb-0.5">Grammar Notes & Layout strategies:</strong>
                            {writtenSentenceData.grammarNotes}
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-1 font-mono text-[9px]">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(writtenSentenceData.writtenSentence);
                            }}
                            className="px-2.5 py-1 border border-[#1A1A1A] hover:bg-slate-100 transition-all rounded-none cursor-pointer uppercase font-black bg-white"
                          >
                            Copy Snippet
                          </button>
                          <button
                            onClick={() => {
                              if (text.trim() === "") {
                                setText(writtenSentenceData.writtenSentence);
                              } else {
                                setText(text.trim() + " " + writtenSentenceData.writtenSentence);
                              }
                              setCanvasMode("editor");
                            }}
                            className="px-2.5 py-1 bg-[#1A1A1A] text-white hover:bg-slate-900 border border-[#1A1A1A] transition-all rounded-none cursor-pointer uppercase font-black"
                          >
                            Adopt into Sandbox Draft
                          </button>
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick-select Test Samples template rail - Editorial index style */}
          <div className="bg-white rounded-none border-2 border-[#1A1A1A] p-6 shadow-[4px_4px_0px_0px_#1A1A1A]" id="samples_card">
            <div className="flex items-center space-x-2 mb-4 border-b border-[#1A1A1A] pb-2">
              <HelpCircle className="h-4 w-4 text-[#1A1A1A]" />
              <h3 className="text-xs font-black uppercase text-[#1A1A1A] tracking-widest font-sans">
                Select Model Paragraph Templates
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {SAMPLE_TEXTS.map((sample, i) => (
                <button
                  key={i}
                  onClick={() => loadSample(sample.text)}
                  className="p-4 text-left bg-[#F9F7F2] border border-[#1A1A1A] hover:bg-white transition-all rounded-none flex flex-col justify-between cursor-pointer group"
                  id={`sample_btn_${i}`}
                >
                  <p className="font-serif italic text-xs font-bold text-[#1A1A1A] mb-1 group-hover:underline">
                    {sample.label}
                  </p>
                  <p className="text-[#2D2D2D] text-xs line-clamp-1 italic text-[11px] mb-2 font-serif opacity-75">
                    "{sample.text}"
                  </p>
                  <span className="text-[9px] uppercase font-mono tracking-wider font-semibold text-slate-500">
                    {sample.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* App Verification Panel */}
          <div className="bg-white rounded-none border-2 border-[#1A1A1A] p-6 shadow-[4px_4px_0px_0px_#1A1A1A]" id="verification_panel">
            <div className="flex items-center space-x-2 mb-4 border-b border-[#1A1A1A] pb-2">
              <Check className="h-4 w-4 text-emerald-600 font-bold" />
              <h3 className="text-xs font-black uppercase text-[#1A1A1A] tracking-widest font-sans">
                App Verification Desk
              </h3>
            </div>
            <div className="space-y-4">
              <p className="text-[11px] text-slate-600 font-serif leading-relaxed">
                Test and verify Scribe's complete linguistic parsing flow end-to-end without requiring an active Gemini API connection. Loads an unpolished draft, spins up the analyzer transition sequence, and populates the editor scorecard, interactive inline corrections, and tone suggestions automatically.
              </p>
              
              <div className="bg-[#F9F7F2] p-3 border border-[#1A1A1A] rounded-none">
                <span className="text-[9px] uppercase font-mono tracking-widest font-bold text-slate-500 block mb-1">Hardcoded Test Sentence:</span>
                <p className="font-serif italic text-xs text-[#1A1A1A] mt-0.5 leading-relaxed">
                  "We was planning to write a excellent draft but their is to many grammar slips in this text."
                </p>
              </div>

              <button
                onClick={handleRunMockAnalysis}
                className="w-full px-4 py-2.5 bg-[#1A1A1A] hover:bg-emerald-700 hover:border-emerald-700 text-white font-mono text-[10px] font-bold uppercase tracking-widest rounded-none border border-[#1A1A1A] hover:shadow-[3px_3px_0px_0px_rgba(16,185,129,0.15)] flex items-center justify-center space-x-2 cursor-pointer transition-all"
                id="run_mock_analysis_btn"
              >
                <Sparkles className="h-3 w-3 text-amber-200 fill-amber-200" />
                <span>Run Mock Analysis Flow</span>
              </button>
            </div>
          </div>
        </section>

        {/* RIGHT COMPONENT: Interactive AI Feedback Desk */}
        <section className="lg:col-span-2">
          <AnimatePresence mode="wait">
            
            {/* INITIAL EMPTY STATE */}
            {!analysing && !analysis && !apiError && (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white border-2 border-[#1A1A1A] rounded-none p-6 shadow-[4px_4px_0px_0px_#1A1A1A] min-h-[460px] flex flex-col justify-between whitespace-normal"
                id="panel_empty"
              >
                <div>
                  <div className="flex items-center space-x-2 mb-5 border-b border-[#1A1A1A] pb-3">
                    <div className="p-1 px-2.5 bg-[#1A1A1A] text-white font-mono text-[9px] uppercase font-bold tracking-widest">
                      Ready
                    </div>
                    <span className="text-[10px] uppercase tracking-widest font-bold opacity-60">Status: Standby</span>
                  </div>

                  <h3 className="text-xl font-bold text-[#1A1A1A] font-serif italic mb-3">
                    Insights & Clarifications
                  </h3>
                  <p className="text-[#2D2D2D] font-serif text-sm mb-6 leading-relaxed opacity-90">
                    Compose or paste text to begin. Scribe's literary evaluation desk reviews syntax structure, passive verbs, mechanical errors, and offers stylistic variations.
                  </p>

                  <div className="space-y-4 pt-4 border-t border-dashed border-[#1A1A1A]/30">
                    <h4 className="text-[#1A1A1A] font-black text-[10px] uppercase tracking-widest mb-2 font-sans">
                      Verified Style Rules Checked:
                    </h4>
                    {GRAMMAR_TIPS.map((tip, idx) => (
                      <div key={idx} className="flex items-start space-x-3 text-xs leading-relaxed">
                        <div className="mt-0.5 bg-[#1A1A1A] text-[#F9F7F2] rounded-none p-0.5 border border-[#1A1A1A]">
                          <Check className="h-3 w-3" />
                        </div>
                        <div>
                          <p className="font-bold text-[#1A1A1A] uppercase tracking-wider text-[9px] font-sans">{tip.title}</p>
                          <p className="text-slate-600 text-[11px] leading-normal font-serif mt-0.5">{tip.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#1A1A1A] pt-4 mt-6 flex justify-between items-center text-[9px] uppercase tracking-widest font-bold text-slate-500">
                  <span className="flex items-center space-x-1">
                    <Info className="h-3.5 w-3.5 text-[#1A1A1A]" />
                    <span>Real-time Editorial Feedback</span>
                  </span>
                </div>
              </motion.div>
            )}

            {/* DYNAMIC ANALYSIS LOADING CHANGER */}
            {analysing && (
              <motion.div
                key="loading"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-white border-2 border-[#1A1A1A] rounded-none p-8 shadow-[4px_4px_0px_0px_#1A1A1A] flex flex-col items-center justify-center text-center min-h-[460px]"
                id="panel_loading"
              >
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-[#F9F7F2] border-2 border-[#1A1A1A] h-16 w-16 mx-auto animate-pulse"></div>
                  <Loader2 className="h-12 w-12 text-[#1A1A1A] animate-spin relative shrink-0" />
                </div>
                <h3 className="text-sm uppercase tracking-widest font-black text-[#1A1A1A] mb-2 animate-pulse font-sans">
                  Advisor Proofing...
                </h3>

                {/* Transition message loop */}
                <motion.p
                  key={loadingStep}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs text-slate-600 font-serif italic max-w-xs h-8"
                >
                  {loadingMessages[loadingStep]}
                </motion.p>

                <div className="mt-8 text-[9px] uppercase tracking-widest font-mono font-bold text-[#1A1A1A]/80 bg-[#F9F7F2] border border-[#1A1A1A] rounded-none px-4 py-2.5 max-w-xs">
                  Tip: Pruning filler terms keeps prose crisp and executive.
                </div>
              </motion.div>
            )}

            {/* API LEVEL DEPLOYMENT ERROR BLOCK */}
            {apiError && !analysing && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-[#FFF5F5] border-2 border-[#1A1A1A] rounded-none p-6 shadow-[4px_4px_0px_0px_#1A1A1A] min-h-[460px] flex flex-col justify-between"
                id="panel_error"
              >
                <div>
                  <div className="bg-[#1A1A1A] text-white h-10 w-10 flex items-center justify-center mb-4 border border-[#1A1A1A]">
                    <AlertCircle className="h-5 w-5 text-rose-450" />
                  </div>
                  <h3 className="text-md font-bold text-[#1A1A1A] font-serif italic mb-2">
                    Linguistic Parser Paused
                  </h3>
                  <div className="text-rose-850 text-xs bg-white border border-[#1A1A1A] p-4 rounded-none font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap mb-4">
                    {apiError}
                  </div>

                  {apiInstruction && (
                    <div className="bg-amber-50 border border-amber-600 p-4 rounded-none text-xs text-amber-900">
                      <p className="font-bold mb-1 uppercase tracking-wider flex items-center font-sans text-[10px]">
                        <Sparkles className="h-3.5 w-3.5 mr-1 text-amber-700" />
                        Credentials Needed:
                      </p>
                      <p className="leading-relaxed font-serif">
                        Connect your <strong className="font-semibold text-black">GEMINI_API_KEY</strong> securely via the Settings &gt; Secrets configuration deck inside the studio portal.
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-[#1A1A1A] mt-6 flex justify-end">
                  <button
                    onClick={handleAnalyze}
                    className="px-4 py-2.5 bg-[#1A1A1A] hover:bg-[#2C2C2C] text-white text-[10px] uppercase tracking-widest font-bold flex items-center space-x-1.5 cursor-pointer border border-[#1A1A1A]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Re-evaluate</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* INTERACTIVE COMPREHENSIVE GRAMMAR ANALYSIS RESULTS */}
            {analysis && !analysing && !apiError && (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
                id="panel_results"
              >
                {/* 1. Overall Readability / Sentiment overview badge */}
                <div className="bg-white border-2 border-[#1A1A1A] rounded-none p-5 shadow-[4px_4px_0px_0px_#1A1A1A]">
                  <div className="flex items-center justify-between mb-3 border-b border-[#1A1A1A]/20 pb-2">
                    <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-500 font-sans">
                      Manuscript Scorecard
                    </h3>
                    <div className="flex items-center space-x-1 px-2.5 py-0.5 border border-[#1A1A1A] bg-[#1A1A1A] text-white text-[9px] font-bold uppercase font-mono">
                      <Clock className="h-3 w-3 animate-pulse" />
                      <span>Evaluated</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-[#F9F7F2] border border-[#1A1A1A] rounded-none p-3">
                      <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black font-sans">Readability Index</p>
                      <p className="text-md font-serif italic font-bold text-[#1A1A1A] mt-0.5">
                        {analysis.metrics.readabilityScore || "Unmeasured"}
                      </p>
                    </div>
                    <div className="bg-[#F9F7F2] border border-[#1A1A1A] rounded-none p-3">
                      <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black font-sans">Detected Tone</p>
                      <p className="text-md font-serif italic font-bold text-[#1A1A1A] mt-0.5 capitalize">
                        {analysis.metrics.tone || "Standard"}
                      </p>
                    </div>
                  </div>

                  {analysis.generalSummary && (
                    <div className="text-xs text-slate-700 leading-relaxed mt-4 pt-3 border-t border-dashed border-[#1A1A1A]/30">
                      <strong className="text-[#1A1A1A] font-black uppercase tracking-widest text-[9px] block mb-1 font-sans">Editor Analysis:</strong>
                      <p className="font-serif italic text-sm">{analysis.generalSummary}</p>
                    </div>
                  )}
                </div>

                {/* Linguistic Thought Process Card (High Thinking Mode) */}
                {analysis.detailedThinking && (
                  <div className="bg-white border-2 border-[#1B3024] rounded-none p-5 shadow-[4px_4px_0px_0px_#1B3024] relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-1 px-2.5 bg-[#1B3024] text-[#F9F7F2] font-mono text-[8px] uppercase tracking-widest font-black">
                      Deep Critique
                    </div>
                    <div className="flex items-center space-x-2 mb-3 pb-2 border-b border-[#1B3024]/20">
                      <Sparkles className="h-4 w-4 text-[#1B3024] animate-pulse" />
                      <h3 className="text-[10px] font-black uppercase tracking-wider text-[#1B3024] font-sans">
                        Linguistic Thought Process
                      </h3>
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed font-serif whitespace-pre-line bg-[#F2FAF4] border border-[#1B3024]/10 p-3.5 italic">
                      {analysis.detailedThinking}
                    </p>
                  </div>
                )}

                {/* 2. Direct Grammatical Corrections list */}
                <div className="bg-white border-2 border-[#1A1A1A] rounded-none p-5 shadow-[4px_4px_0px_0px_#1A1A1A]">
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#1A1A1A]">
                    <div className="flex items-center space-x-2">
                      <SpellCheck className="h-4 w-4 text-[#1A1A1A]" />
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A] font-sans">
                        Identified Fixes ({analysis.corrections.length})
                      </h3>
                    </div>

                    {!analysis.isClean && analysis.corrections.length > 0 && (
                      <button
                        onClick={applyAllCorrections}
                        className="text-[10px] uppercase font-bold tracking-wider text-indigo-700 hover:text-indigo-900 flex items-center space-x-1 transition-colors cursor-pointer"
                        id="apply_all_fixes_btn"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                        <span className="underline decoration-indigo-600 decoration-2">Adopt All ({analysis.corrections.length})</span>
                      </button>
                    )}
                  </div>

                  {analysis.isClean || analysis.corrections.length === 0 ? (
                    <div className="py-8 px-4 text-center rounded-none bg-emerald-50 border border-emerald-600 flex flex-col items-center">
                      <div className="bg-[#1A1A1A] text-white p-2 mb-3 border border-[#1A1A1A]">
                        <Check className="h-4 w-4 text-emerald-400" />
                      </div>
                      <h4 className="text-[#1A1A1A] font-serif italic text-sm font-bold mb-1">
                        Manuscript is Immaculate
                      </h4>
                      <p className="text-slate-600 text-xs font-serif italic max-w-xs leading-relaxed">
                        Scribe has found no grammatical errors or spelling slips. It satisfies fine publication quality standards.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
                      <AnimatePresence initial={false}>
                        {analysis.corrections.map((corr, idx) => {
                          // Badge background colors based on issue category
                          const tagColors: Record<string, string> = {
                            grammar: "bg-red-100 text-red-800 border-red-300",
                            spelling: "bg-orange-100 text-orange-900 border-orange-300",
                            punctuation: "bg-amber-100 text-amber-900 border-amber-300",
                            style: "bg-blue-100 text-blue-900 border-blue-300",
                            "word-choice": "bg-purple-100 text-purple-900 border-purple-300",
                          };

                          return (
                            <motion.div
                              key={corr.id}
                              layout
                              initial={{ opacity: 0, y: 15 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -10, height: 0, margin: 0, padding: 0, transition: { duration: 0.2 } }}
                              transition={{ type: "spring", stiffness: 500, damping: 40 }}
                              className="p-4 bg-[#F9F7F2] border border-[#1A1A1A] rounded-none hover:bg-white transition-all flex flex-col justify-between space-y-3 text-xs overflow-hidden"
                              id={`correction_item_${idx}`}
                            >
                              <div className="flex items-center justify-between">
                                <span className={`px-2 py-0.5 text-[8px] font-mono font-bold uppercase border ${tagColors[corr.category] || "bg-slate-50 text-slate-600"}`}>
                                  {corr.category}
                                </span>
                                <button
                                  onClick={() => applyCorrection(corr)}
                                  className="text-[10px] uppercase tracking-widest font-bold text-white bg-[#1A1A1A] hover:bg-[#333333] px-2.5 py-1 rounded-none border border-[#1A1A1A] transition-all cursor-pointer"
                                  id={`fix_btn_${idx}`}
                                >
                                  <span>Apply Fix</span>
                                </button>
                              </div>

                              {/* Correction flow display */}
                              <div className="flex items-center flex-wrap gap-2.5 py-1">
                                <span className="text-red-700 font-serif italic line-through bg-red-105/30 px-1.5 py-0.5 border border-red-200 whitespace-pre">
                                  {corr.original}
                                </span>
                                <ArrowRight className="h-3 w-3 text-[#1A1A1A]" />
                                <span className="text-emerald-800 font-serif italic font-bold bg-emerald-50 px-1.5 py-0.5 border border-emerald-300 whitespace-pre">
                                  {corr.replacement}
                                </span>
                              </div>

                              {/* Educational helper text snippet */}
                              <p className="text-[11px] leading-relaxed text-slate-600 pl-2.5 border-l-2 border-[#1A1A1A] italic font-serif">
                                {corr.explanation}
                              </p>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  )}

                  <div className="mt-4 bg-[#F9F7F2] border border-[#1A1A1A] p-3 flex items-start space-x-2 text-[11px] text-[#1A1A1A]">
                    <Info className="h-4 w-4 mt-0.5 text-[#1A1A1A] shrink-0" />
                    <p className="leading-relaxed font-serif">
                      Hit <strong className="font-bold">"Apply Fix"</strong> to automatically amend the text. You can review and copy complete drafts at any time.
                    </p>
                  </div>
                </div>

                {/* 3. Styled Tone/Style Suggestion variations */}
                <div className="bg-white border-2 border-[#1A1A1A] rounded-none p-5 shadow-[4px_4px_0px_0px_#1A1A1A]">
                  <div className="flex items-center space-x-2 mb-4 pb-2 border-b border-[#1A1A1A]">
                    <Sparkles className="h-4 w-4 text-[#1A1A1A]" />
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#1A1A1A] font-sans">
                      Alternative Draft Narratives
                    </h3>
                  </div>

                  <div className="space-y-4">
                    {analysis.suggestions.map((sug, i) => (
                      <div
                        key={i}
                        className="p-4 bg-[#F9F7F2] hover:bg-white border border-[#1A1A1A] rounded-none transition-all space-y-2.5 text-xs"
                        id={`rewrite_item_${i}`}
                      >
                        <div className="flex items-center justify-between border-b border-[#1A1A1A]/10 pb-2">
                          <span className="font-serif italic font-bold text-[#1A1A1A] flex items-center space-x-1.5">
                            <span className="h-1.5 w-1.5 rounded-none bg-[#1A1A1A]"></span>
                            <span>{sug.tone}</span>
                          </span>

                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => copyToClipboard(sug.text, i)}
                              className="p-1 px-1.5 border border-[#1A1A1A] bg-white text-[#1A1A1A] hover:bg-slate-50 transition-all flex items-center relative cursor-pointer"
                              title="Copy rewrite proposal"
                              id={`sug_copy_btn_${i}`}
                            >
                              {copiedIndex === i ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
                              ) : (
                                <Clipboard className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              onClick={() => useRewrite(sug.text)}
                              className="text-[10px] font-bold uppercase tracking-widest text-white bg-[#1A1A1A] hover:bg-slate-800 border border-[#1A1A1A] px-2.5 py-1 rounded-none transition-all cursor-pointer"
                              id={`sug_apply_btn_${i}`}
                            >
                              Adopt
                            </button>
                          </div>
                        </div>

                        <p className="text-[#2D2D2D] text-xs italic font-serif leading-relaxed py-1">
                          "{sug.text}"
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 4. Complete fully polished text copying */}
                <div className="bg-[#1A1A1A] text-[#F9F7F2] rounded-none p-5 shadow-xs border-2 border-[#1A1A1A]">
                  <div className="flex items-center justify-between mb-3 border-b border-white/20 pb-2">
                    <div className="flex items-center space-x-2">
                      <ThumbsUp className="h-3.5 w-3.5 text-emerald-300" />
                      <h4 className="text-[9px] font-black uppercase tracking-widest text-slate-300">
                        Pristine Polished Draft
                      </h4>
                    </div>

                    <button
                      onClick={() => copyToClipboard(analysis.correctedText, "original")}
                      className="text-[10px] uppercase tracking-widest font-black flex items-center space-x-1.5 hover:underline text-white p-1 px-2.5 transition-colors cursor-pointer animate-none"
                      id="copy_pristine_btn"
                    >
                      {copiedOriginal ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          <span className="text-emerald-400 font-bold">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Clipboard className="h-3.5 w-3.5" />
                          <span>Copy Draft</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs italic font-serif leading-relaxed text-slate-200 select-all">
                    "{analysis.correctedText}"
                  </p>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </section>

      </main>

      {/* Elegant Footer Status Bar matching exact theme spacing */}
      <footer className="border-t border-[#1A1A1A] bg-[#F9F7F2] py-4 px-8 mt-12 flex flex-col sm:flex-row sm:justify-between sm:items-center max-w-7xl w-full mx-auto gap-4 text-[9px] uppercase tracking-widest font-bold">
        <div className="flex space-x-6 items-center justify-center sm:justify-start">
          <span>Stance: Ready</span>
          <span className="opacity-40">|</span>
          <span>Scribe Engine v1.1</span>
        </div>
        <div className="flex items-center justify-center sm:justify-end space-x-1.5">
          <span>Crafted with</span>
          <Heart className="h-2.5 w-2.5 text-[#1A1A1A] fill-[#1A1A1A] shrink-0" />
          <span>collaborating Gemini Flash Intelligent Proofing</span>
        </div>
      </footer>
    </div>
  );
}
