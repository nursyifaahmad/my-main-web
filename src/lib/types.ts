export type ProjectStatus = "live" | "beta" | "maintenance";

export interface Project {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  url: string;
  thumbnail_url: string;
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
