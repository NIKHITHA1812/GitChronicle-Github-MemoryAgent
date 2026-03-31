from fastapi import APIRouter
from typing import Any, Dict, List
from collections import Counter

from app.models.repo_request import RepoRequest
from app.models.commit_request import CommitRequest
from app.services.repo_analyzer import RepoAnalyzer
from app.services.commit_analyzer import CommitAnalyzer

router = APIRouter()

repo_analyzer = RepoAnalyzer()
commit_analyzer = CommitAnalyzer()


@router.post("/analyze-repo")
def analyze_repo(request: RepoRequest):
    return repo_analyzer.analyze_repository(request.repo_url)


@router.post("/analyze-commit")
def analyze_commit(request: CommitRequest):
    return commit_analyzer.analyze_commit(
        request.repo_url,
        request.sha,
    )


def _extract_commit_fields(commit_analysis: Any):
    """
    Returns (overall_summary, file_insights) from the commit analyzer output.
    The LLM engine may return a string when API keys are missing.
    """
    if isinstance(commit_analysis, dict):
        return (
            commit_analysis.get("overall_summary", "") or "",
            commit_analysis.get("file_insights", {}) or {},
        )
    return str(commit_analysis or ""), {}


def _build_commit_explanation(commit_data: Dict[str, Any]):
    files = commit_data.get("files") or []
    files_sorted = sorted(files, key=lambda f: f.get("changes", 0), reverse=True)
    top_files = files_sorted[:3]

    message = commit_data.get("message") or ""
    message_first_line = message.split("\n")[0].strip() if isinstance(message, str) else ""

    overall_summary, _file_insights = _extract_commit_fields(commit_data.get("analysis"))

    what_changed = [
        f"{f.get('filename')} ({f.get('changes', 0)} changes)" for f in top_files if f.get("filename")
    ]
    if not what_changed:
        what_changed = ["Relevant source files were updated."]

    # Beginner-friendly explanation.
    why_it_was_done = (
        "Based on the commit message"
        + (f" '{message_first_line}'" if message_first_line else "")
        + ", the changes aim to improve behavior and maintainability."
    )

    impact = (
        f"This commit touches {len(files)} file(s). "
        "Changes in these areas can affect how features work or how reliably the code behaves."
    )

    simple_explanation = overall_summary.strip() or (
        "This commit updates parts of the codebase to improve functionality and reduce issues."
    )

    return {
        "what_changed": what_changed,
        "why_it_was_done": why_it_was_done,
        "impact": impact,
        "simple_explanation": simple_explanation,
    }


def _build_project_explanation(repo_analysis: Dict[str, Any]):
    owner = repo_analysis.get("owner") or ""
    repo = repo_analysis.get("repo") or ""
    total_commits = repo_analysis.get("total_commits") or 0

    insights = repo_analysis.get("insights") or {}
    most_modified_files = insights.get("most_modified_files") or []
    commit_type_distribution = insights.get("commit_type_distribution") or {}
    phases = repo_analysis.get("development_phases") or []

    # Main parts: group by top-level directory from most modified files.
    main_parts_counter = Counter()
    for item in most_modified_files[:10]:
        filename = item.get("filename") or ""
        top_dir = filename.split("/")[0] if "/" in filename else filename.split("\\")[0]
        if top_dir:
            main_parts_counter[top_dir] += int(item.get("changes") or 0)

    main_parts = []
    for dir_name, _score in main_parts_counter.most_common(5):
        main_parts.append(f"`{dir_name}/` - frequently updated area of the codebase")
    if not main_parts:
        main_parts = ["Main parts were not detected yet from the available commit data."]

    # How it works: follow the backend pipeline.
    how_it_works = [
        "Fetch commits and file diffs from GitHub for the provided repository.",
        "Enrich commit file entries and preprocess patches.",
        "Classify commits into change types, then group them into development phases.",
        "Generate repository-level insights (commit type distribution and most modified files).",
        "Produce a human-friendly explanation that highlights what changed and why it matters.",
    ]
    if phases:
        phase_names = [p.get("phase_name") for p in phases if p.get("phase_name")]
        if phase_names:
            how_it_works[3] = f"Group work into phases like {', '.join(phase_names[:4])} and summarize the evolution across commits."

    # Key features: map commit types to plain-language features.
    type_map = {
        "feature": "feature development",
        "bugfix": "bug fixes and reliability improvements",
        "refactor": "code refactors that improve structure",
        "docs": "documentation updates",
        "test": "test additions and coverage improvements",
        "optimization": "performance optimizations",
        "chore": "maintenance and dependency updates",
        "other": "general maintenance work",
    }
    key_feature_types = sorted(commit_type_distribution.items(), key=lambda x: x[1], reverse=True)[:4]
    key_features = [type_map.get(k, k) for k, _v in key_feature_types if k]
    if not key_features:
        key_features = ["A mix of feature work, bug fixes, and maintenance across the codebase."]

    what_project_does = (
        f"GitChronicle analyzes a GitHub repository by reading its commit history, "
        f"classifying changes, and summarizing the project’s evolution in plain language. "
        f"For this repo, it processed about {total_commits} commit(s)."
    )

    summary = (
        "This project helps you quickly understand what’s been happening in a codebase without reading every commit. "
        "It highlights actively changing areas, groups work into phases, and turns change signals into human-friendly explanations."
    )

    return {
        "what_project_does": what_project_does,
        "how_it_works": how_it_works,
        "main_parts": main_parts,
        "key_features": key_features,
        "summary": summary,
    }


@router.post("/explain-commit")
def explain_commit(request: CommitRequest):
    """
    Returns a human-friendly commit explanation formatted for the UI.
    """
    commit_data = commit_analyzer.analyze_commit(request.repo_url, request.sha)
    return {
        "repo_url": request.repo_url,
        "sha": request.sha,
        "explanation": _build_commit_explanation(commit_data),
    }


@router.post("/explain-project")
def explain_project(request: RepoRequest):
    """
    Returns a human-friendly project explanation formatted for the UI.
    """
    repo_analysis = repo_analyzer.analyze_repository(request.repo_url)
    return {
        "repo_url": request.repo_url,
        "owner": repo_analysis.get("owner"),
        "repo": repo_analysis.get("repo"),
        "explanation": _build_project_explanation(repo_analysis),
    }