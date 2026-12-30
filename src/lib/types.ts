export type ProjectStatus = "live" | "beta" | "maintenance";

export interface Project {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  url: string;
  thumbnail_url: string;
  mobile_thumbnail_url: string;
  category: string;
  status: ProjectStatus;
  tech_stack: string[];
  featured: boolean;
  is_published: boolean;
  sort_order: number;
  click_count: number;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  site_name: string;
  site_tagline: string;
  hero_title: string;
  hero_description: string;
  owner_name: string;
  contact_email: string;
  whatsapp_url: string;
  github_url: string;
  instagram_url: string;
  linkedin_url: string;
  footer_text: string;
}

export interface DailyClickPoint {
  date: string;
  label: string;
  visits: number;
  opens: number;
}

export interface DashboardStats {
  totalProjects: number;
  publishedProjects: number;
  liveProjects: number;
  betaProjects: number;
  maintenanceProjects: number;
  totalClicks: number;
  totalViews: number;
  topProjects: Array<{
    id: number;
    title: string;
    category: string;
    status: ProjectStatus;
    click_count: number;
    view_count: number;
    url: string;
  }>;
  dailyActivity: DailyClickPoint[];
  recentProjects: Project[];
}

export interface SessionPayload {
  sub: number;
  username: string;
  iat: number;
  exp: number;
}

export type AiProvider = "gemini" | "openai" | "groq" | "openrouter";

export interface AiProviderPreset {
  id: AiProvider;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  defaultBaseUrl: string;
  keyUrl: string;
  keyHint: string;
}

export interface AiSettingsPublic {
  provider: AiProvider;
  model: string;
  base_url: string;
  auto_screenshot: boolean;
  has_api_key: boolean;
  api_key_masked: string;
  source: "database" | "env" | "none";
}

export interface WebsiteAnalysisResult {
  title: string;
  url: string;
  tagline: string;
  summary: string;
  thumbnail_url: string;
  mobile_thumbnail_url: string;
  category: string;
  status: ProjectStatus;
  sort_order: number;
  tech_stack: string[];
  featured: boolean;
  is_published: boolean;
  meta: {
    used_ai: boolean;
    provider_label: string;
    model: string;
    thumbnail_source: "og_image" | "screenshot" | "none";
    mobile_thumbnail_source: "screenshot" | "none";
    http_status: number | null;
    warnings: string[];
  };
}
