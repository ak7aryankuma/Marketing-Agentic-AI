import type {
  AudiencePersona,
  BusinessProfile,
  CampaignAsset,
  ChatResponse,
  ChatTurn,
  MarketingCampaign,
  SavedComplaint,
  SavedLead,
  SavedPost,
  SystemStatus,
  WebsiteAnalysisResponse,
} from "../types/api";

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || "/api";

let runtimeApiKey = "";

export function setRuntimeApiKey(key: string): void {
  runtimeApiKey = key.trim();
}

export function getRuntimeApiKey(): string {
  return runtimeApiKey;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body && typeof init.body === "string") {
    headers.set("Content-Type", "application/json");
  }
  if (runtimeApiKey) {
    headers.set("X-API-Key", runtimeApiKey);
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const payload = (await res.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

async function requestBlob(path: string): Promise<{ blob: Blob; filename: string }> {
  const headers = new Headers();
  if (runtimeApiKey) {
    headers.set("X-API-Key", runtimeApiKey);
  }
  const res = await fetch(`${BASE_URL}${path}`, { headers });
  if (!res.ok) {
    throw new Error(`Export failed (HTTP ${res.status})`);
  }
  const disp = res.headers.get("Content-Disposition") || "";
  const match = disp.match(/filename="([^"]+)"/);
  return {
    blob: await res.blob(),
    filename: match ? match[1] : "export",
  };
}

export const api = {
  getStatus: () => request<SystemStatus>("/status"),
  getProfile: () => request<BusinessProfile>("/profile"),
  saveProfile: (profile: BusinessProfile) =>
    request<BusinessProfile>("/profile", { method: "PUT", body: JSON.stringify(profile) }),
  getPersonas: () => request<AudiencePersona[]>("/personas"),
  createPersona: (persona: AudiencePersona) =>
    request<AudiencePersona>("/personas", { method: "POST", body: JSON.stringify(persona) }),
  analyzeWebsite: (url: string) =>
    request<WebsiteAnalysisResponse>("/analyze/website", {
      method: "POST",
      body: JSON.stringify({ url }),
    }),
  importCrm: (data: string, format: "csv" | "json", merge = true) =>
    request<{ imported: number; total: number; segments: Record<string, number>; summary: string }>(
      "/crm/import",
      { method: "POST", body: JSON.stringify({ data, format, merge }) },
    ),
  sendChat: (message: string, history: ChatTurn[] = [], model?: string | null) =>
    request<ChatResponse>("/chat", {
      method: "POST",
      body: JSON.stringify({ message, history, model: model || undefined }),
    }),
  listCampaigns: () => request<MarketingCampaign[]>("/campaigns"),
  getCampaign: (id: string) => request<MarketingCampaign>(`/campaigns/${encodeURIComponent(id)}`),
  createCampaign: (payload: {
    name: string;
    overview?: string;
    strategy?: string;
    audience_research?: string;
    assets?: CampaignAsset[];
  }) => request<MarketingCampaign>("/campaigns", { method: "POST", body: JSON.stringify(payload) }),
  updateCampaign: (
    id: string,
    payload: Partial<{
      name: string;
      overview: string;
      strategy: string;
      audience_research: string;
      assets: CampaignAsset[];
    }>,
  ) =>
    request<MarketingCampaign>(`/campaigns/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  exportCampaign: (id: string, format: "zip" | "md" | "txt" | "json" | "csv") =>
    requestBlob(`/campaigns/${encodeURIComponent(id)}/export?format=${format}`),
  downloadAsset: (campaignId: string, assetId: string, format: "md" | "txt") =>
    requestBlob(
      `/campaigns/${encodeURIComponent(campaignId)}/assets/${encodeURIComponent(assetId)}/download?format=${format}`,
    ),
  listPosts: () => request<SavedPost[]>("/posts"),
  listEmails: () => request<Array<{ id: string; campaign_name?: string; subject_line?: string }>>("/emails"),
  listComplaints: () => request<SavedComplaint[]>("/complaints"),
  listLeads: () => request<SavedLead[]>("/leads"),
};
