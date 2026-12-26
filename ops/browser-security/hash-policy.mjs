// node hash-policy.mjs .next/server/app > candidate.conf
// Build from the exact deployed HTML. Regenerate for every build, then validate
// the candidate before reloading nginx. Dynamic pages retain their existing CSP.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export function inlineHashes(html) {
  // Parse the controlled Next build output only. Keep all whitespace in script
  // bodies, including Flight chunks. HTML input preprocessing converts CRLF/CR.
  const hashes = new Set();
  const text = html.replace(/\r\n?/g, '\n');
  const tags = /<!--[\s\S]*?-->|<script(?=[\s>])((?:[^"'<>]|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi;
  for (const [, attributes, body] of text.matchAll(tags)) {
    if (!body) continue;
    const names = attributes.replace(/"[^"]*"|'[^']*'/g, '""');
    if (/\ssrc(?=[\s=]|$)/i.test(names)) continue;
    hashes.add("'sha256-" + createHash('sha256').update(body).digest('base64') + "'");
  }
  return [...hashes];
}

function* files(dir, prefix='') {
  for (const entry of readdirSync(dir, { withFileTypes:true })) {
    // Avoid variable expansion, escape sequences, regex map keys and traversal.
    if (!/^[a-zA-Z0-9_-][a-zA-Z0-9._~-]*$/.test(entry.name)) continue;
    const path = join(dir,entry.name), name = prefix + '/' + entry.name;
    if (entry.isDirectory()) yield* files(path,name);
    else if (entry.isFile() && name.endsWith('.html')) yield [name.slice(0,-5),path];
  }
}

export function generate(dir) {
  const manifest = resolve(dir,'../../prerender-manifest.json');
  const routes = existsSync(manifest) ? JSON.parse(readFileSync(manifest,'utf8')).routes : undefined;
  const entries = new Map();
  let maxBytes = 0;
  for (const [name, file] of files(dir)) {
    const uri = name==='/index' ? '/' : name.endsWith('/index') && !routes?.[name] ? name.slice(0,-6) : name;
    if (uri==='/_not-found' || uri==='/_global-error') continue;
    // Next emits .html files even when a production-only notFound() ran.
    const meta = file.slice(0,-5) + '.meta';
    if (existsSync(meta) && (JSON.parse(readFileSync(meta,'utf8')).status ?? 200) !== 200) continue;
    if (routes) {
      const route = routes[uri];
      if (!route || route.initialRevalidateSeconds !== false ||
          (route.response && route.response!=='complete') || (route.compute && route.compute!=='static')) continue;
    }
    const key = uri.toLowerCase(); // nginx string map lookups ignore case
    if (entries.has(key)) throw Error('Conflicting static page routes at '+uri);
    const hashes = inlineHashes(readFileSync(file, 'utf8'));
    const value = ["script-src 'self' https://challenges.cloudflare.com", ...hashes].join(' ')
      + "; script-src-attr 'none'; base-uri 'none'; object-src 'none';";
    const line = '    "' + uri + '" "' + value + '";';
    if (Buffer.byteLength(line) >= 4000) throw Error('Oversized nginx map line at '+uri);
    maxBytes = Math.max(maxBytes,Buffer.byteLength('Content-Security-Policy: '+value+'\r\n'));
    entries.set(key,line);
  }
  if (!entries.size) throw Error('No static HTML routes found');
  return { count: entries.size, maxBytes, config: [
    'map $uri $myskywish_scripts {','    default "";', ...[...entries.values()].sort(),'}',''
  ].join('\n') };
}

if (import.meta.main) {
  try {
    if (process.argv.length!==3) throw Error('Usage: node hash-policy.mjs <.next/server/app>');
    const {count,maxBytes,config}=generate(resolve(process.argv[2]));
    process.stderr.write(count+' static pages, largest CSP header '+maxBytes+' bytes\n');
    process.stdout.write(config);
  } catch (e) {
    console.error('CSP generation failed:',e.message);
    process.exitCode=1;
  }
}
