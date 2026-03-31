import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

export const analyzeRepo = async (repoUrl: string) => {
  const response = await API.post("/analyze-repo", {
    repo_url: repoUrl,
  });
  return response.data;
};

export const analyzeCommit = async (repoUrl: string, sha: string) => {
  const response = await API.post("/analyze-commit", {
    repo_url: repoUrl,
    sha: sha,
  });
  return response.data;
};

export const explainCommit = async (repoUrl: string, sha: string) => {
  const response = await API.post("/explain-commit", {
    repo_url: repoUrl,
    sha,
  });
  return response.data;
};

export const explainProject = async (repoUrl: string) => {
  const response = await API.post("/explain-project", {
    repo_url: repoUrl,
  });
  return response.data;
};