# @requestdesk/astro

Astro components and utilities for RequestDesk integrations.

## Installation

```bash
npm install @requestdesk/astro
```

## WordPress Headless Client

Connect your Astro site to WordPress using the RequestDesk Headless API.

### Setup

1. Install the [RequestDesk Connector](https://github.com/brentwpeterson/requestdesk-wordpress) plugin on your WordPress site
2. Go to **RequestDesk > Headless API** in WordPress admin
3. Generate an API key
4. Add environment variables to your Astro project:

```env
WORDPRESS_URL=https://your-wordpress-site.com
WORDPRESS_API_KEY=your-api-key
```

### Usage

```typescript
import {
  getPosts,
  getPost,
  getPages,
  getSite
} from '@requestdesk/astro/wordpress';

// Get paginated posts
const { posts, pagination } = await getPosts({
  page: 1,
  category: 'news'
});

// Get single post by slug
const { post } = await getPost('hello-world');

// Get site metadata and menus
const { site } = await getSite();
```

### Available Functions

#### Posts
- `getPosts(params?)` - Get paginated post list
- `getPost(slug)` - Get single post by slug
- `getAllPosts(params?)` - Fetch all posts (use carefully)
- `getRecentPosts(count?)` - Get recent posts
- `getPostsByCategory(category, params?)` - Filter by category
- `getPostsByTag(tag, params?)` - Filter by tag

#### Pages
- `getPages(params?)` - Get paginated page list
- `getPage(slug)` - Get single page by slug
- `getAllPages()` - Fetch all pages
- `getTopLevelPages()` - Get pages with no parent

#### Site
- `getSite()` - Get site metadata, categories, menus
- `getCategories()` - Get all categories
- `getMenus()` - Get all menus
- `getMenu(location)` - Get specific menu

#### Utilities
- `formatDate(dateString, locale?)` - Format date
- `formatRelativeTime(dateString)` - "2 days ago"
- `formatReadingTime(minutes)` - "5 min read"
- `isRecentlyUpdated(post, days?)` - Check if recently modified
- `isConfigured()` - Check if WordPress is configured

### TypeScript Types

All types are exported:

```typescript
import type {
  WPPost,
  WPPage,
  WPSite,
  WPSeo,
  WPCategory,
  WPTag,
  WPAuthor,
  WPPagination
} from '@requestdesk/astro/wordpress';
```

## Requirements

- Astro 4.0+
- WordPress with RequestDesk Connector plugin

## License

MIT
