/**
 * OpenWiki Core Capability Brick
 *
 * Standalone knowledge graph hub discovery, markdown wiki parsing,
 * staleness auditing, and structural bootstrap operations.
 * Operates with zero host coupling and zero runtime dependencies.
 */
import fs from 'node:fs';
import path from 'node:path';

/**
 * Discovers markdown wiki hubs within a specified directory.
 * @param {object} options
 * @param {string} options.root Base directory to inspect
 * @param {string} [options.subfolder='openwiki'] Documentation folder name
 * @returns {Array<{ name: string, title: string, path: string, lines: number, size_bytes: number }>}
 */
export function discoverWikiHubs({ root = '.', subfolder = 'openwiki' } = {}) {
  const targetDir = path.resolve(root, subfolder);
  if (!fs.existsSync(targetDir)) return [];

  const stat = fs.statSync(targetDir, { throwIfNoEntry: false });
  if (!stat || !stat.isDirectory()) return [];

  const hubs = [];
  const entries = fs.readdirSync(targetDir, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const fullPath = path.join(targetDir, entry.name);
    try {
      const content = fs.readFileSync(fullPath, 'utf8');
      const titleMatch = content.match(/^#\s+(.+)$/m);
      const title = titleMatch ? titleMatch[1].trim() : entry.name.replace(/\.md$/, '');
      const lines = content.split('\n').length;
      hubs.push({
        name: entry.name,
        title,
        path: path.relative(root, fullPath),
        lines,
        size_bytes: Buffer.byteLength(content, 'utf8')
      });
    } catch {
      // Unreadable file skipped cleanly
    }
  }

  return hubs.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Parses markdown hub content into structured headings, internal links, and statistics.
 * @param {string} content Markdown document content
 * @returns {{ title: string, headings: string[], links: string[], lineCount: number, wordCount: number }}
 */
export function parseWikiHub(content = '') {
  if (typeof content !== 'string') {
    return { title: 'Untitled', headings: [], links: [], lineCount: 0, wordCount: 0 };
  }

  const lines = content.split('\n');
  const lineCount = lines.length;
  const wordCount = content.trim().length ? content.trim().split(/\s+/).length : 0;

  const headings = [];
  let title = 'Untitled';

  for (const line of lines) {
    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      const text = match[2].trim();
      headings.push(text);
      if (match[1].length === 1 && title === 'Untitled') {
        title = text;
      }
    }
  }

  const links = [];
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let linkMatch;
  while ((linkMatch = linkRegex.exec(content)) !== null) {
    links.push({ text: linkMatch[1], href: linkMatch[2] });
  }

  return {
    title,
    headings,
    links,
    lineCount,
    wordCount
  };
}

/**
 * Inspects documentation directory staleness by checking generation marker state.
 * @param {object} options
 * @param {string} options.root Project root containing an openwiki directory
 * @returns {{ hasWiki: boolean, isStale: boolean, generatedAt: string | null, status: string | null, fileCount: number }}
 */
export function inspectWikiStaleness({ root = '.' } = {}) {
  const wikiDir = path.resolve(root, 'openwiki');
  if (!fs.existsSync(wikiDir)) {
    return { hasWiki: false, isStale: true, generatedAt: null, status: null, fileCount: 0 };
  }

  let fileCount = 0;
  try {
    const entries = fs.readdirSync(wikiDir, { withFileTypes: true });
    fileCount = entries.filter(e => e.isFile() && e.name.endsWith('.md')).length;
  } catch {
    fileCount = 0;
  }

  const markerPath = path.join(wikiDir, '.last-update.json');
  let generatedAt = null;
  let status = null;

  try {
    const raw = fs.readFileSync(markerPath, 'utf8');
    const parsed = JSON.parse(raw);
    generatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null;
    status = typeof parsed.status === 'string' ? parsed.status : null;
  } catch {
    // Marker missing or unreadable
  }

  const isStale = generatedAt === null || fileCount === 0;

  return {
    hasWiki: true,
    isStale,
    generatedAt,
    status,
    fileCount
  };
}

/**
 * Ensures standard wiki files exist without overwriting authored work.
 * @param {object} options
 * @param {string} options.targetDirectory Destination directory path
 * @param {Record<string, string>} [options.templates={}] Filename to markdown content map
 * @param {boolean} [options.dryRun=false] When true, computes actions without filesystem modification
 * @returns {{ created: string[], preserved: string[], directory: string }}
 */
export function bootstrapWikiPages({ targetDirectory, templates = {}, dryRun = false } = {}) {
  if (!targetDirectory || typeof targetDirectory !== 'string') {
    throw new Error('Target directory must be a valid path string');
  }

  const destination = path.resolve(targetDirectory);
  const created = [];
  const preserved = [];

  if (!dryRun && !fs.existsSync(destination)) {
    fs.mkdirSync(destination, { recursive: true });
  }

  for (const [filename, content] of Object.entries(templates)) {
    const filePath = path.join(destination, filename);
    if (fs.existsSync(filePath)) {
      preserved.push(filename);
    } else {
      created.push(filename);
      if (!dryRun) {
        fs.writeFileSync(filePath, String(content), 'utf8');
      }
    }
  }

  return {
    directory: destination,
    created,
    preserved
  };
}
