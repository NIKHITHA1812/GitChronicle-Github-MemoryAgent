import { useEffect, useMemo, useState } from "react";
import { explainCommit, explainProject } from "../api/api";

function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-white/15 bg-white/5 p-8 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

function SeparatorLine() {
  return <div className="text-xs tracking-widest text-[#8b949e]">-----------------------------------</div>;
}

export default function CommitExplanation() {
  const data = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("repoData") || "null");
    } catch {
      return null;
    }
  }, []);

  const commits = data?.commits || [];

  const [activeAction, setActiveAction] = useState("overview"); // overview | commits | explain_commit | explain_project
  const [selectedSha, setSelectedSha] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("");
  const [result, setResult] = useState(null); // { type: 'commit'|'project', explanation: {...} }
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedSha && commits.length > 0) {
      setSelectedSha(commits[0].sha || "");
    }
  }, [commits, selectedSha]);

  if (!data || !commits) return <h2 className="px-4 py-10 text-center">No Data (Go to Dashboard)</h2>;

  const repoHostLabel = `${data.owner || ""}/${data.repo || ""}`.replace(/\/$/, "");

  const resetResultAndError = () => {
    setResult(null);
    setError("");
  };

  const handleExplainCommit = async () => {
    if (!selectedSha) {
      setError("Please select a commit first.");
      return;
    }

    setLoading(true);
    setLoadingLabel("Analyzing commit...");
    setError("");
    setResult(null);

    try {
      const res = await explainCommit(data.repository, selectedSha);
      setResult({ type: "commit", explanation: res?.explanation || res?.analysis || res });
    } catch (e) {
      console.error(e);
      setError("⚠️ Unable to fetch explanation. Please try again.");
    } finally {
      setLoading(false);
      setLoadingLabel("");
    }
  };

  const handleExplainProject = async () => {
    setLoading(true);
    setLoadingLabel("Analyzing project...");
    setError("");
    setResult(null);

    try {
      const res = await explainProject(data.repository);
      setResult({ type: "project", explanation: res?.explanation || res });
    } catch (e) {
      console.error(e);
      setError("⚠️ Unable to fetch explanation. Please try again.");
    } finally {
      setLoading(false);
      setLoadingLabel("");
    }
  };

  const activeButtonClass = (key) =>
    key === activeAction
      ? "bg-[#2ea44f] border-[#2ea44f] text-white"
      : "bg-white/5 border-white/15 text-[#c9d1d9] hover:bg-white/10";

  const projectOverview = data?.insights || {};
  const topModifiedFiles = projectOverview?.most_modified_files || [];
  const typeDist = projectOverview?.commit_type_distribution || {};

  const commitCount = data?.total_commits || commits.length;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="mb-6 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-[#f0f6fc]">🤖 Project Assistant</h1>
        <p className="mt-2 text-[#8b949e]">
          AI-Powered explanations for{" "}
          <a className="text-[#60a5fa] underline decoration-[#60a5fa]/30 underline-offset-2" href={data.repository} target="_blank" rel="noreferrer">
            {repoHostLabel}
          </a>
        </p>
      </div>

      <div className="mb-6">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${activeButtonClass("overview")}`}
            onClick={() => {
              setActiveAction("overview");
              resetResultAndError();
            }}
          >
            Overview
          </button>
          <button
            type="button"
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${activeButtonClass("commits")}`}
            onClick={() => {
              setActiveAction("commits");
              resetResultAndError();
            }}
          >
            Commits
          </button>
          <button
            type="button"
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${activeButtonClass("explain_commit")}`}
            onClick={() => {
              setActiveAction("explain_commit");
              resetResultAndError();
            }}
          >
            Explain Commit
          </button>
          <button
            type="button"
            className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${activeButtonClass("explain_project")}`}
            onClick={() => {
              setActiveAction("explain_project");
              resetResultAndError();
            }}
          >
            Explain Project
          </button>
        </div>
      </div>

      <GlassCard className="transition-all duration-300 hover:scale-[1.01] hover:shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
        {activeAction === "overview" && (
          <div className="animate-fade-in-up">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-[#f0f6fc]">🧩 Snapshot</h2>
                <p className="mt-2 text-[#adbac7]">
                  This repository has <span className="text-[#f0f6fc] font-semibold">{commitCount}</span> commits in the current analysis run.
                </p>
              </div>
              <div className="w-full md:max-w-sm">
                <h3 className="text-sm font-semibold text-[#f0f6fc]">🔥 Most Modified Areas</h3>
                <ul className="mt-3 space-y-2 text-sm text-[#adbac7]">
                  {topModifiedFiles.slice(0, 4).map((it) => (
                    <li key={`${it.filename}-${it.changes}`}>
                      - {it.filename} <span className="text-[#8b949e]">({it.changes} changes)</span>
                    </li>
                  ))}
                  {topModifiedFiles.length === 0 && <li className="text-[#8b949e]">No file data available.</li>}
                </ul>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-sm font-semibold text-[#f0f6fc]">📦 Change Type Mix</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(typeDist)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 6)
                  .map(([k, v]) => (
                    <span key={k} className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#c9d1d9]">
                      {k}: {v}
                    </span>
                  ))}
                {Object.keys(typeDist).length === 0 && (
                  <span className="text-sm text-[#8b949e]">No commit type distribution found.</span>
                )}
              </div>
            </div>
          </div>
        )}

        {activeAction === "commits" && (
          <div className="animate-fade-in-up">
            <div className="flex flex-col gap-4 md:flex-row md:items-end">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-[#f0f6fc]">Select a commit</label>
                <select
                  className="mt-2 w-full rounded-lg border border-[#30363d] bg-[#0d1117] px-4 py-3 text-[#c9d1d9] outline-none transition focus:border-[#2ea44f] focus:ring-2 focus:ring-[#2ea44f]/30"
                  value={selectedSha}
                  onChange={(e) => {
                    setSelectedSha(e.target.value);
                    resetResultAndError();
                  }}
                >
                  {commits.map((commit) => (
                    <option key={commit.sha} value={commit.sha}>
                      {commit.sha.substring(0, 7)} - {String(commit.message || "").split("\n")[0]} ({commit.author})
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-[#8b949e]">Use this picker to drive commit-level explanations.</p>
              </div>
            </div>
          </div>
        )}

        {(activeAction === "explain_commit" || activeAction === "explain_project") && (
          <div className="animate-fade-in-up">
            {activeAction === "explain_commit" && (
              <>
                <div className="flex flex-col gap-4 md:flex-row md:items-end">
                  <div className="flex-1">
                    <label className="block text-sm font-semibold text-[#f0f6fc]">Select a commit</label>
                    <select
                      className="mt-2 w-full rounded-lg border border-[#30363d] bg-[#0d1117] px-4 py-3 text-[#c9d1d9] outline-none transition focus:border-[#2ea44f] focus:ring-2 focus:ring-[#2ea44f]/30"
                      value={selectedSha}
                      onChange={(e) => setSelectedSha(e.target.value)}
                    >
                      {commits.map((commit) => (
                        <option key={commit.sha} value={commit.sha}>
                          {commit.sha.substring(0, 7)} - {String(commit.message || "").split("\n")[0]} ({commit.author})
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-[#2ea44f] px-6 py-3 font-semibold text-white transition duration-200 hover:scale-[1.03] hover:bg-[#39b45a] active:scale-95 disabled:cursor-not-allowed disabled:opacity-80 md:mt-0"
                    onClick={handleExplainCommit}
                    disabled={!selectedSha || loading}
                  >
                    {loading && loadingLabel.includes("commit") ? (
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
                        <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                      </svg>
                    ) : null}
                    {loading ? "Analyzing..." : "Explain Commit"}
                  </button>
                </div>
              </>
            )}

            {activeAction === "explain_project" && (
              <>
                <div className="flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-[#f0f6fc]">✨ Explain Project</h2>
                    <p className="mt-2 text-sm text-[#adbac7]">
                      Get a structured, human-friendly overview of what this repository does.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="rounded-lg bg-[#2ea44f] px-6 py-3 font-semibold text-white transition duration-200 hover:scale-[1.03] hover:bg-[#39b45a] active:scale-95 disabled:cursor-not-allowed disabled:opacity-80"
                    onClick={handleExplainProject}
                    disabled={loading}
                  >
                    {loading && loadingLabel.includes("project") ? (
                      <span className="inline-flex items-center gap-2">
                        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
                          <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                        </svg>
                        Analyzing...
                      </span>
                    ) : (
                      "Explain Project"
                    )}
                  </button>
                </div>
              </>
            )}

            {error ? <p className="mt-4 text-sm text-red-200">{error}</p> : null}
          </div>
        )}
      </GlassCard>

      {result && (
        <div className="mt-6 animate-fade-in-up">
          <GlassCard>
            <SeparatorLine />
            {result.type === "project" ? (
              <div className="mt-4 space-y-5 text-left">
                <h2 className="text-2xl font-bold text-[#f0f6fc]">🧠 Project Explanation</h2>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">📌 What This Project Does</h3>
                  <p className="mt-2 text-[#adbac7] leading-relaxed">{result.explanation?.what_project_does}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">⚙️ How It Works</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[#adbac7]">
                    {(result.explanation?.how_it_works || []).map((step, idx) => (
                      <li key={`${idx}-${step}`}>{step}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">📂 Main Parts</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[#adbac7]">
                    {(result.explanation?.main_parts || []).map((part, idx) => (
                      <li key={`${idx}-${part}`}>{part}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">🚀 Key Features</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[#adbac7]">
                    {(result.explanation?.key_features || []).map((f, idx) => (
                      <li key={`${idx}-${f}`}>{f}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">💡 Summary</h3>
                  <p className="mt-2 text-[#adbac7] leading-relaxed">{result.explanation?.summary}</p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-5 text-left">
                <h2 className="text-2xl font-bold text-[#f0f6fc]">🧠 Commit Explanation</h2>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">📌 What Changed</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[#adbac7]">
                    {(result.explanation?.what_changed || []).map((item, idx) => (
                      <li key={`${idx}-${item}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">⚙️ Why It Was Done</h3>
                  <p className="mt-2 text-[#adbac7] leading-relaxed">{result.explanation?.why_it_was_done}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">🔄 Impact</h3>
                  <p className="mt-2 text-[#adbac7] leading-relaxed">{result.explanation?.impact}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-[#f0f6fc]">💡 Simple Explanation</h3>
                  <p className="mt-2 text-[#adbac7] leading-relaxed">{result.explanation?.simple_explanation}</p>
                </div>
              </div>
            )}

            <div className="mt-6">
              <SeparatorLine />
            </div>
          </GlassCard>
        </div>
      )}

      {loading && (
        <div className="mt-4 text-center text-sm text-[#8b949e]">
          <span className="inline-flex items-center gap-2">
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.3" strokeWidth="4" />
              <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            </svg>
            {loadingLabel}
          </span>
        </div>
      )}
    </div>
  );
}
