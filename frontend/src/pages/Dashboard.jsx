import { useState } from "react";
import { analyzeRepo } from "../api/api";

const EXTENSION_TECH_MAP = {
  ".py": "Python",
  ".js": "JavaScript",
  ".jsx": "React",
  ".ts": "TypeScript",
  ".tsx": "React + TypeScript",
  ".java": "Java",
  ".go": "Go",
  ".rb": "Ruby",
  ".php": "PHP",
  ".md": "Markdown",
  ".yml": "YAML",
  ".yaml": "YAML",
  ".json": "JSON",
};

function normalizeTechStack(commits = []) {
  const set = new Set();
  commits.forEach((commit) => {
    (commit.files || []).forEach((file) => {
      const filename = file.filename || "";
      const extension = filename.slice(filename.lastIndexOf("."));
      const mapped = EXTENSION_TECH_MAP[extension];
      if (mapped) set.add(mapped);
      if (filename.endsWith("requirements.txt")) set.add("FastAPI/Python backend");
      if (filename.endsWith("package.json")) set.add("React/Vite frontend");
      if (filename.includes("Dockerfile")) set.add("Docker");
    });
  });
  return Array.from(set).slice(0, 6);
}

function buildDisplaySummary(data) {
  const repoName = `${data.owner || "repository"}/${data.repo || ""}`.replace(/\/$/, "");
  const commits = data.commits || [];
  const phases = data.development_phases || [];
  const insights = data.insights || {};

  const overview = `This project snapshot for ${repoName} contains ${data.total_commits || commits.length} commits with active iteration across core modules and supporting infrastructure.`;
  const techStack = normalizeTechStack(commits);

  const keyComponents = (insights.most_modified_files || [])
    .slice(0, 4)
    .map((item) => `${item.filename}: changed frequently (${item.changes} changes), likely a central area of development.`);

  const howItWorks = phases.slice(0, 3).map((phase, index) => {
    const step = index + 1;
    return `Step ${step}: ${phase.phase_name} with ${phase.commit_count} commits, showing how the codebase evolved through this stage.`;
  });

  const suggestions = [
    "Add contribution docs and architecture notes for faster onboarding.",
    "Introduce CI checks (lint + tests) to keep quality stable across frequent commits.",
    "Prioritize unit tests around highly modified files to reduce regressions.",
  ];

  return {
    overview,
    techStack: techStack.length ? techStack : ["Tech stack not detected from available commit files."],
    keyComponents: keyComponents.length ? keyComponents : ["No dominant file components detected yet."],
    howItWorks: howItWorks.length ? howItWorks : ["Repository phases are still being generated."],
    suggestions,
  };
}

export default function Dashboard() {
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleAnalyze = async () => {
    if (!repoUrl.trim()) {
      setError("Please provide a GitHub repository URL.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await analyzeRepo(repoUrl.trim());
      localStorage.setItem("repoData", JSON.stringify(res));
      setResult(buildDisplaySummary(res));
    } catch {
      setError("Unable to analyze repository right now. Please verify the URL and try again.");
    }
    setLoading(false);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-[#0d1117] to-[#161b22] px-4 py-10">
      <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#2ea44f]/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-[#58a6ff]/10 blur-3xl" />

      <div className="mx-auto flex min-h-[calc(100vh-8rem)] w-full max-w-4xl flex-col items-center justify-center gap-6">
        <div className="animate-fade-in-up w-full rounded-2xl border border-white/15 bg-white/5 p-8 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_24px_60px_rgba(0,0,0,0.55)] md:p-10">
          <h1 className="text-center text-4xl font-bold tracking-tight text-[#f0f6fc] md:text-5xl">
            GitHub Project Analyzer
          </h1>
          <p className="mt-3 text-center text-base text-[#8b949e] md:text-lg">
            Analyze any public repository in one click
          </p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <div className="w-full">
              <input
                className="w-full rounded-lg border border-[#30363d] bg-[#0d1117] px-4 py-3 text-[#c9d1d9] outline-none transition focus:border-[#2ea44f] focus:ring-2 focus:ring-[#2ea44f]/30"
                placeholder="Paste GitHub repository URL..."
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
              />
              <p className="mt-2 text-sm text-[#8b949e]">Supports public GitHub repositories</p>
            </div>

            <button
              className="flex items-center justify-center gap-2 rounded-lg bg-[#2ea44f] px-6 py-3 font-semibold text-white transition duration-200 hover:scale-[1.03] hover:bg-[#39b45a] active:scale-95 disabled:cursor-not-allowed disabled:opacity-80"
              onClick={handleAnalyze}
              disabled={loading}
            >
              {loading && (
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
                  <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              )}
              {loading ? "Analyzing..." : "Analyze"}
            </button>
          </div>

          {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
        </div>

        {result && (
          <section className="animate-fade-in-up w-full rounded-2xl border border-white/15 bg-white/5 p-8 shadow-[0_14px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl md:p-10">
            <div className="space-y-6 text-left text-[#c9d1d9]">
              <div>
                <h2 className="text-xl font-semibold text-[#f0f6fc]">📊 Project Overview</h2>
                <p className="mt-2 leading-relaxed text-[#adbac7]">{result.overview}</p>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-[#f0f6fc]">⚙️ Tech Stack</h2>
                <ul className="mt-2 space-y-1 text-[#adbac7]">
                  {result.techStack.map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-[#f0f6fc]">📁 Key Components</h2>
                <ul className="mt-2 space-y-2 text-[#adbac7]">
                  {result.keyComponents.map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-[#f0f6fc]">🧠 How It Works</h2>
                <ul className="mt-2 space-y-2 text-[#adbac7]">
                  {result.howItWorks.map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="text-xl font-semibold text-[#f0f6fc]">🚀 Suggestions</h2>
                <ul className="mt-2 space-y-2 text-[#adbac7]">
                  {result.suggestions.map((item) => (
                    <li key={item}>- {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}