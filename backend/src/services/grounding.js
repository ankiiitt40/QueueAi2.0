const url = () => 'https://generativelanguage.googleapis.com/v1beta/models/' +
  encodeURIComponent(process.env.GEMINI_MODEL || 'gemini-2.5-flash') + ':generateContent';

export async function gemini(prompt, options, timeout = 30000) {
  const response = await fetch(url(), {
    method: 'POST', signal: AbortSignal.timeout(timeout),
    headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], ...options })
  });
  if (!response.ok) throw Error('GEMINI_' + response.status);
  return (await response.json()).candidates?.[0];
}

export function citations(candidate) {
  const metadata = candidate?.groundingMetadata;
  const body = candidate?.content?.parts?.map(part => part.text).join(' ') || '';
  const evidence = [];
  for (const support of metadata?.groundingSupports || []) {
    const claim = support.segment?.text?.trim();
    if (!claim || claim.length > 1000 || !body.includes(claim)) continue;
    const sources = [];
    for (const index of support.groundingChunkIndices || []) {
      const web = metadata.groundingChunks?.[index]?.web;
      if (!web?.uri || !URL.canParse(web.uri)) continue;
      const parsed = new URL(web.uri);
      if (parsed.protocol === 'https:' && !parsed.username && !parsed.password)
        sources.push({ url: parsed.href, title: String(web.title || parsed.hostname).slice(0,120) });
    }
    if (sources.length) evidence.push({ claim, sources: sources.slice(0,4) });
  }
  return evidence.slice(0,12);
}

export async function research(params) {
  const researchedAt = new Date();
  if (params.executionMode !== 'simulation' && process.env.GEMINI_GROUNDING === 'true') {
    try {
      const result = await gemini('Find recent, dated developments from authoritative sources. Cite each claim separately. Exclude rumors, sensitive allegations and advice. Topic data: ' +
        JSON.stringify([params.niche, params.topic, researchedAt]), { tools: [{ google_search: {} }] }, 15000);
      const evidence = citations(result);
      if (evidence.length) return { kind: 'grounded', researchedAt, evidence };
    } catch { /* A search outage must not become fabricated news. */ }
  }
  return { kind: 'evergreen', researchedAt, evidence: [] };
}
