// Check inline Markdown links in the two contributor-facing documents.
import { readFileSync, statSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const external = new Set();
const markdown = file => readFileSync(file, 'utf8').replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');

function hasHeading(file, anchor) {
  const ids = new Set();
  for (const [, title] of markdown(file).matchAll(/^#{1,6}\s+(.+)$/gm)) {
    const base = title.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '').replaceAll(' ', '-');
    let id = base;
    for (let n = 1; ids.has(id); n++) id = base + '-' + n;
    ids.add(id);
  }
  return ids.has(anchor);
}

for (const file of ['README.md', 'CONTRIBUTING.md']) {
  for (const [, link] of markdown(file).matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    if (/^https?:\/\//i.test(link)) {
      external.add(link);
      continue;
    }
    if (link.startsWith('mailto:')) continue;
    try {
      const [path, fragment] = link.split('#');
      const target = path ? resolve(dirname(file), decodeURIComponent(path.split('?')[0])) : resolve(file);
      if (!target.startsWith(process.cwd() + sep)) throw Error('outside repository');
      const info = statSync(target);
      if (fragment && info.isFile() && target.endsWith('.md') &&
          !hasHeading(target, decodeURIComponent(fragment))) throw Error('missing heading');
    } catch (error) {
      console.error(`::error file=${file}::Broken link ${link} (${error.message})`);
      process.exitCode = 1;
    }
  }
}

await Promise.all([...external].map(async url => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    await response.body?.cancel();
    if (!response.ok) throw Error('HTTP ' + response.status);
  } catch (error) {
    console.warn(`::warning::${url} (${error.message})`);
  }
}));
