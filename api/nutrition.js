// Vercel serverless function: GET /api/nutrition?search_terms=chicken&...
// Proxies Open Food Facts so the app can send the required custom User-Agent.
const ALLOWED_PARAMS = ['search_terms', 'search_simple', 'action', 'json', 'sort_by', 'page_size', 'page', 'fields'];
const USER_AGENT = 'Nutrialize/1.0 (https://github.com/eljhrss/IT301NS_Nutrialize_FinalProject)';

async function fetchWithRetry(url, options, attempts = 2) {
  let last;
  for (let i = 0; i < attempts; i++) {
    const response = await fetch(url, options);
    if (response.status !== 503 && response.status !== 429) return response;
    last = response;
    if (i < attempts - 1) await new Promise(resolve => setTimeout(resolve, 700));
  }
  return last;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const term = String(req.query.search_terms || '').trim();
  if (term.length < 2 || term.length > 50) {
    return res.status(400).json({ error: 'Invalid search term' });
  }

  // Only forward known parameters
  const params = new URLSearchParams();
  ALLOWED_PARAMS.forEach(key => {
    if (req.query[key] !== undefined) params.set(key, String(req.query[key]).slice(0, 300));
  });
  params.set('json', '1');
  params.set('page_size', String(Math.min(Number(params.get('page_size')) || 10, 20)));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);

  try {
    const response = await fetchWithRetry(
      `https://world.openfoodfacts.org/cgi/search.pl?${params.toString()}`,
      { headers: { 'User-Agent': USER_AGENT }, signal: controller.signal }
    );

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Open Food Facts is busy or returned an error' });
    }

    const data = await response.json();
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=300');
    return res.status(200).json(data);
  } catch (err) {
    const timedOut = err && err.name === 'AbortError';
    return res.status(timedOut ? 504 : 502).json({
      error: timedOut ? 'Open Food Facts timed out' : 'Could not reach Open Food Facts'
    });
  } finally {
    clearTimeout(timer);
  }
};
