// Trusted CMS markup, for public pages only. The view excludes drafts.
const endpoint = 'https://lgrqurlpkogsbiidmuaa.supabase.co/rest/v1/cms_published_custom_code?select=head,body_start,body_end&section=eq.custom&limit=1';
const fallback = '<script defer src="/assets/cms-custom-code-runtime.js?v=1"></script>';
const runtime = /<script\b[^>]*\bsrc=["']\/assets\/cms-custom-code-runtime\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/gi;
const fields = ['head', 'body_start', 'body_end'];

export async function publishedCode(publicKey) {
  try {
    const response = await fetch(endpoint, {
      headers: { apikey: publicKey },
      signal: AbortSignal.timeout(1500)
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1 || !rows[0]) {
      throw new Error('No published settings row');
    }
    const code = {};
    for (const name of fields) {
      const value = rows[0][name];
      if (value !== null && typeof value !== 'string') throw new Error('Invalid slot');
      code[name] = value || '';
    }
    return code;
  } catch {
    // Serve the original page and let the existing browser loader retry.
    console.warn('Using the browser fallback for published custom code');
    return null;
  }
}

export function renderCode(html, code) {
  const clean = html.replace(runtime, '');
  if (!code) return clean.replace(/<\/head>/i, close => fallback + close);
  // One pass over the template. Never reprocess a snippet or interpret $& etc.
  // Keep the charset declaration early. The CMS owns the single pixel initializer.
  // If a template omits the charset, use the closing head tag as a fallback.
  let pendingHead = code.head;
  return clean.replace(/<meta\s+charset\s*=[^>]*>|<\/head>|<body\b[^>]*>|<\/body>/gi, tag => {
    const lower = tag.toLowerCase();
    if (lower.startsWith('<meta') || lower === '</head>') {
      const snippet = pendingHead;
      pendingHead = '';
      return lower === '</head>' ? snippet + tag : tag + snippet;
    }
    if (lower === '</body>') return code.body_end + tag;
    return tag + code.body_start;
  });
}

// Keep failed lookups out of shared caches; cache successful pages for a minute.
export const htmlCache = ok => ok ? 'public, max-age=0, s-maxage=60' : 'no-store';
