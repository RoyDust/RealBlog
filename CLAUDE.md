# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a static blog built with Astro using the Fuwari template. It's a personal blog for RoyDust featuring posts, photo galleries, and multi-language support. The site uses Astro's content collections for managing blog posts and images, with Tailwind CSS for styling and Svelte for interactive components.

## Development Commands

All commands use `pnpm` as the package manager:

- `pnpm install` - Install dependencies
- `pnpm dev` - Start dev server at `localhost:4321`
- `pnpm build` - Build production site to `./dist/` (includes Pagefind search index generation)
- `pnpm preview` - Preview production build locally
- `pnpm check` - Run Astro checks for errors
- `pnpm format` - Format code using Biome
- `pnpm lint` - Lint and fix code using Biome
- `pnpm new-post <filename>` - Create a new blog post with frontmatter template

**Note:** This project requires Node.js >= 20 and pnpm >= 9.

## Architecture

### Content Collections

The project uses Astro's content collections defined in `src/content/config.ts`:

- **posts** (`src/content/posts/`) - Blog posts with frontmatter (title, published, description, image, tags, category, draft, lang)
- **images** (`src/content/images/`) - Photo gallery collections with the same schema as posts
- **spec** (`src/content/spec/`) - Special pages like About and Photos landing page

Draft posts are filtered out in production builds but visible in development.

### Content Utilities

`src/utils/content-utils.ts` provides key functions for content management:

- `getSortedPosts()` - Returns all posts sorted by date with prev/next navigation links
- `getSortedPostsList()` - Returns lightweight post list (no body content) for list pages
- `getTagList()` - Returns all tags with usage counts
- `getCategoryList()` - Returns all categories with post counts and URLs
- `getSortedImages()` / `getSortedImagesList()` - Similar functions for the images collection

### Configuration

- `src/config.ts` - Main site configuration including:
  - `siteConfig` - Site title, subtitle, language, theme colors, banner settings, TOC settings
  - `navBarConfig` - Navigation links
  - `profileConfig` - Author info and social links
  - `licenseConfig` - Content license settings
  - `expressiveCodeConfig` - Code block theme configuration

- `astro.config.mjs` - Astro configuration with integrations and markdown processing pipeline

### Internationalization

The blog supports multiple languages with translation files in `src/i18n/languages/`. The current site is configured for Chinese (`zh_CN`). Translation keys are defined in `src/i18n/i18nKey.ts` and accessed via `src/i18n/translation.ts`.

### Markdown Processing Pipeline

The markdown pipeline (configured in `astro.config.mjs`) includes:

**Remark plugins** (process markdown AST):
- `remark-math` - Math notation support
- `remark-reading-time` - Calculate reading time
- `remark-excerpt` - Extract post excerpts
- `remark-github-admonitions-to-directives` - Convert GitHub-style admonitions
- `remark-directive` - Handle custom directives
- `remark-sectionize` - Wrap sections for styling
- Custom `parseDirectiveNode` - Process directive nodes

**Rehype plugins** (process HTML AST):
- `rehype-katex` - Render math with KaTeX
- `rehype-slug` - Add IDs to headings
- `rehype-components` - Render custom components (GitHub cards, admonitions)
- `rehype-autolink-headings` - Add anchor links to headings

### Expressive Code

Code blocks use Expressive Code with custom plugins in `src/plugins/expressive-code/`:
- `custom-copy-button.ts` - Custom copy button styling
- `language-badge.ts` - Language badges on code blocks

### Page Transitions

The site uses Swup for smooth page transitions with custom hooks in `src/layouts/Layout.astro` to handle:
- Banner height changes between home and other pages
- Custom scrollbar initialization with OverlayScrollbars
- PhotoSwipe lightbox for images
- Navbar visibility based on scroll position

### Styling

- Tailwind CSS with custom configuration
- CSS variables for theming (hue-based color system)
- Dark/light mode support with localStorage persistence
- Custom scrollbar styling with OverlayScrollbars
- Banner positioning system with viewport-based calculations

## Key Patterns

### Adding New Posts

Use `pnpm new-post <filename>` which creates a file in `src/content/posts/` with the required frontmatter template. The script automatically adds `.md` extension if not provided.

### Adding New Photos

Create markdown files in `src/content/images/` with the same frontmatter schema as posts. Images are displayed in the photos gallery at `/photos/`.

### URL Structure

- Posts: `/posts/[slug]/`
- Photos: `/photos/[slug]/`
- Archive: `/archive/`
- About: `/about/`
- Category pages: Generated dynamically based on post categories

### Component Organization

- `src/components/` - Reusable Astro components
  - `control/` - Interactive controls (buttons, pagination)
  - `misc/` - Miscellaneous components (image wrapper, license, markdown renderer)
  - `widget/` - Sidebar widgets (profile, categories, tags, TOC)
- `src/layouts/` - Page layouts
- `src/pages/` - Route pages (uses Astro's file-based routing)

### Theme System

The theme uses a hue-based color system where the primary color is calculated from a configurable hue value (0-360). Users can change the hue via the display settings panel, and the choice persists in localStorage.

## Deployment Notes

Before deploying, update `site` and `base` in `astro.config.mjs` to match your deployment URL. The build process automatically generates a Pagefind search index for the site.
