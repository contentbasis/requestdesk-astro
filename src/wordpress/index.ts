/**
 * WordPress Headless API Client
 *
 * Connects to WordPress sites using the RequestDesk Headless API
 * for use with Astro frontends.
 *
 * @example
 * ```typescript
 * import { getPosts, getPost, getSite } from '@requestdesk/astro/wordpress';
 *
 * const posts = await getPosts({ page: 1, category: 'news' });
 * const post = await getPost('hello-world');
 * const site = await getSite();
 * ```
 */

// =============================================================================
// Types
// =============================================================================

export interface WPAuthor {
  name: string;
  slug: string;
  avatar: string;
}

export interface WPCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  count?: number;
}

export interface WPTag {
  id: number;
  name: string;
  slug: string;
}

export interface WPSeo {
  title: string;
  description: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image: string | null;
  robots: string;
  focus_keyphrase: string;
}

export interface WPPost {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  featured_image: string | null;
  featured_image_alt: string | null;
  published_at: string;
  modified_at: string;
  author: WPAuthor;
  categories: WPCategory[];
  tags: WPTag[];
  word_count: number;
  reading_time_minutes: number;
  seo: WPSeo;
}

export interface WPPageParent {
  id: number;
  slug: string | null;
  title: string | null;
}

export interface WPPageChild {
  id: number;
  slug: string;
  title: string;
  menu_order: number;
}

export interface WPPage {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content?: string;
  featured_image: string | null;
  featured_image_alt: string | null;
  published_at: string;
  modified_at: string;
  parent: WPPageParent;
  children?: WPPageChild[];
  menu_order: number;
  template: string;
  seo: WPSeo;
}

export interface WPMenuItem {
  title: string;
  url: string;
  target: string;
}

export interface WPSite {
  name: string;
  description: string;
  url: string;
  language: string;
  timezone: string;
  date_format: string;
  time_format: string;
  logo: string | null;
  favicon: string | null;
  categories: WPCategory[];
  menus: Record<string, WPMenuItem[]>;
  plugin_version: string;
  wordpress_version: string;
}

export interface WPPagination {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

// API Response types
export interface WPPostListResponse {
  success: boolean;
  posts: WPPost[];
  pagination: WPPagination;
}

export interface WPPostResponse {
  success: boolean;
  post: WPPost;
}

export interface WPPageListResponse {
  success: boolean;
  pages: WPPage[];
  pagination: WPPagination;
}

export interface WPPageResponse {
  success: boolean;
  page: WPPage;
}

export interface WPSiteResponse {
  success: boolean;
  site: WPSite;
}

export interface WPErrorResponse {
  code: string;
  message: string;
  data: { status: number };
}

// Query parameter types
export interface GetPostsParams {
  page?: number;
  per_page?: number;
  category?: string;
  tag?: string;
  search?: string;
  orderby?: 'date' | 'modified' | 'title';
  order?: 'ASC' | 'DESC';
}

export interface GetPagesParams {
  page?: number;
  per_page?: number;
  parent?: number;
}

// =============================================================================
// Configuration
// =============================================================================

export interface WordPressConfig {
  url: string;
  apiKey: string;
}

let customConfig: WordPressConfig | null = null;

/**
 * Set custom WordPress configuration (for non-Astro environments or testing)
 */
export function setConfig(config: WordPressConfig): void {
  customConfig = config;
}

/**
 * Get WordPress configuration from environment variables or custom config
 */
function getConfig(): WordPressConfig {
  if (customConfig) {
    return customConfig;
  }

  // Try to get from environment (works in Astro with import.meta.env)
  const url = typeof process !== 'undefined'
    ? process.env.WORDPRESS_URL || ''
    : '';
  const apiKey = typeof process !== 'undefined'
    ? process.env.WORDPRESS_API_KEY || process.env.REQUESTDESK_API_KEY || ''
    : '';

  return { url, apiKey };
}

/**
 * Check if WordPress is configured
 */
export function isConfigured(): boolean {
  const config = getConfig();
  return !!(config.url && config.apiKey);
}

// =============================================================================
// Core Fetch Function
// =============================================================================

export class WordPressError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'WordPressError';
    this.code = code;
    this.status = status;
  }
}

async function wpFetch<T>(
  endpoint: string,
  params?: Record<string, string | number | undefined>
): Promise<T> {
  const config = getConfig();

  if (!config.url || !config.apiKey) {
    throw new WordPressError(
      'not_configured',
      'WordPress URL or API key not configured. Set WORDPRESS_URL and WORDPRESS_API_KEY environment variables, or call setConfig().',
      500
    );
  }

  const url = new URL(`${config.url}/wp-json/requestdesk/v1/headless${endpoint}`);

  // Add query parameters
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  const response = await fetch(url.toString(), {
    headers: {
      'X-RequestDesk-API-Key': config.apiKey,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    const error = await response.json() as WPErrorResponse;
    throw new WordPressError(
      error.code || 'unknown_error',
      error.message || `HTTP ${response.status}`,
      response.status
    );
  }

  return response.json();
}

// =============================================================================
// Posts API
// =============================================================================

/**
 * Get a paginated list of posts
 */
export async function getPosts(params: GetPostsParams = {}): Promise<WPPostListResponse> {
  return wpFetch<WPPostListResponse>('/posts', params as Record<string, string | number>);
}

/**
 * Get a single post by slug
 */
export async function getPost(slug: string): Promise<WPPostResponse> {
  return wpFetch<WPPostResponse>(`/posts/${encodeURIComponent(slug)}`);
}

/**
 * Get all posts (fetches all pages)
 * Use with caution on sites with many posts
 */
export async function getAllPosts(params: Omit<GetPostsParams, 'page'> = {}): Promise<WPPost[]> {
  const allPosts: WPPost[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await getPosts({ ...params, page, per_page: 50 });
    allPosts.push(...response.posts);
    hasMore = response.pagination.has_next;
    page++;
  }

  return allPosts;
}

/**
 * Get recent posts (convenience wrapper)
 */
export async function getRecentPosts(count: number = 5): Promise<WPPost[]> {
  const response = await getPosts({ per_page: count, orderby: 'date', order: 'DESC' });
  return response.posts;
}

/**
 * Get posts by category slug
 */
export async function getPostsByCategory(
  category: string,
  params: Omit<GetPostsParams, 'category'> = {}
): Promise<WPPostListResponse> {
  return getPosts({ ...params, category });
}

/**
 * Get posts by tag slug
 */
export async function getPostsByTag(
  tag: string,
  params: Omit<GetPostsParams, 'tag'> = {}
): Promise<WPPostListResponse> {
  return getPosts({ ...params, tag });
}

// =============================================================================
// Pages API
// =============================================================================

/**
 * Get a paginated list of pages
 */
export async function getPages(params: GetPagesParams = {}): Promise<WPPageListResponse> {
  return wpFetch<WPPageListResponse>('/pages', params as Record<string, string | number>);
}

/**
 * Get a single page by slug
 */
export async function getPage(slug: string): Promise<WPPageResponse> {
  return wpFetch<WPPageResponse>(`/pages/${encodeURIComponent(slug)}`);
}

/**
 * Get all pages (fetches all pages)
 */
export async function getAllPages(): Promise<WPPage[]> {
  const allPages: WPPage[] = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await getPages({ page, per_page: 100 });
    allPages.push(...response.pages);
    hasMore = response.pagination.has_next;
    page++;
  }

  return allPages;
}

/**
 * Get top-level pages (pages with no parent)
 */
export async function getTopLevelPages(): Promise<WPPage[]> {
  const response = await getPages({ parent: 0 });
  return response.pages;
}

// =============================================================================
// Site API
// =============================================================================

/**
 * Get site metadata including name, categories, and menus
 */
export async function getSite(): Promise<WPSiteResponse> {
  return wpFetch<WPSiteResponse>('/site');
}

/**
 * Get site categories
 */
export async function getCategories(): Promise<WPCategory[]> {
  const response = await getSite();
  return response.site.categories;
}

/**
 * Get site menus
 */
export async function getMenus(): Promise<Record<string, WPMenuItem[]>> {
  const response = await getSite();
  return response.site.menus;
}

/**
 * Get a specific menu by location name
 */
export async function getMenu(location: string): Promise<WPMenuItem[] | null> {
  const menus = await getMenus();
  return menus[location] || null;
}

// =============================================================================
// Utility Functions
// =============================================================================

/**
 * Format a WordPress date string to a localized date
 */
export function formatDate(dateString: string, locale: string = 'en-US'): string {
  return new Date(dateString).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Format a WordPress date string to a relative time (e.g., "2 days ago")
 */
export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return `${Math.floor(diffDays / 365)} years ago`;
}

/**
 * Generate a reading time string
 */
export function formatReadingTime(minutes: number): string {
  if (minutes < 1) return 'Less than 1 min read';
  if (minutes === 1) return '1 min read';
  return `${minutes} min read`;
}

/**
 * Check if a post was recently updated (within the last N days)
 */
export function isRecentlyUpdated(post: WPPost | WPPage, days: number = 7): boolean {
  const modified = new Date(post.modified_at);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return modified > cutoff;
}
