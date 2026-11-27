export type NavTab =
  | "command"
  | "agents"
  | "studio"
  | "research"
  | "campaigns"
  | "analytics";

export type AgentLifecycleState = "idle" | "processing" | "completed" | "failed";

export interface AgentActivity {
  state: AgentLifecycleState;
  agentId: "complaints" | "posting" | "funnel" | "audience_research" | "router" | null;
  agentName: string;
  operation: string;
  error?: string;
  updatedAt: string;
}

export interface AgentExecutionLogEntry {
  id: string;
  agentName: string;
  intent: string;
  operation: string;
  status: "completed" | "failed";
  timestamp: string;
}

export interface SystemStatus {
  status: string;
  gemini: {
    provider: string;
    model: string;
    configured: boolean;
    vertexai: boolean;
  };
  storage: {
    backend: string;
    counts: {
      complaints: number;
      posts: number;
      leads: number;
      emails: number;
      campaigns: number;
      personas: number;
      crm_segments: number;
      has_business_profile: boolean;
    };
  };
  agents: Array<{
    id: string;
    name: string;
    available: boolean;
  }>;
}

export interface BusinessProfile {
  product_name: string;
  tagline: string;
  description: string;
  target_audience: string;
  brand_tone: string;
  website_url: string;
  default_cta: string;
  updated_at?: string;
}

export interface AudiencePersona {
  id?: string;
  name: string;
  demographics: string;
  pain_points: string | string[];
  goals: string | string[];
  preferred_platforms?: string[];
  platforms?: string[];
  messaging_angles?: string[];
  description?: string;
  source?: string;
}

export interface WebsiteAnalysisResponse {
  site: {
    url: string;
    title?: string;
    description?: string;
    headings?: string;
    subheadings?: string;
    social_links?: Record<string, string>;
    social_presence?: Array<{ platform: string; url: string; status: string; title?: string; bio?: string }>;
    problem_phrases?: string[];
    error?: string;
  };
  research: {
    personas: AudiencePersona[];
    suggested_target_audience?: string;
    what_they_do?: string;
    suggested_business_goals?: string;
    suggested_audience_engagement?: string;
    analysis_source?: string;
    research_findings?: {
      services_found?: string[];
      key_phrases_from_site?: string[];
      pain_points_from_online_presence?: string[];
      social_profiles_found?: string[];
      analysis_method?: string;
    };
  };
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatResponse {
  reply: string;
  intent: string;
}

export interface CampaignAsset {
  id?: string;
  title: string;
  platform: string;
  content: string;
  subject?: string;
  hashtags?: string[];
  notes?: string;
  updated_at?: string;
}

export interface MarketingCampaign {
  id: string;
  name: string;
  overview: string;
  strategy: string;
  audience_research: string;
  assets: CampaignAsset[];
  metadata?: Record<string, string>;
  created_at?: string;
  updated_at?: string;
}

export interface SavedPost {
  id: string;
  platform: string;
  content: string;
  hashtags?: string[];
  status?: string;
  created_at?: string;
}

export interface SavedLead {
  id: string;
  name: string;
  email: string;
  stage?: string;
  score?: number;
}

export interface SavedComplaint {
  id: string;
  category?: string;
  severity?: string;
  resolved?: boolean;
  created_at?: string;
}
