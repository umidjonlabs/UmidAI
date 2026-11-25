/**
 * UmidjonAi — Worldwide Open Databases & Knowledge Retrieval Engine (v4.0)
 * Connects 25 live, zero-key public global knowledge APIs across every domain:
 *  1. Wikipedia        — Multilingual Encyclopedia + Wikimedia Full Lead Summaries (uz, en, ru)
 *  2. Wikidata         — Structured World Knowledge Graph
 *  3. OpenAlex         — 250M+ Global Academic Papers, Authors & Citations
 *  4. arXiv            — Physics, Mathematics, Computer Science & AI Preprints
 *  5. Crossref         — 155M+ Peer-Reviewed DOI Scholarly Works
 *  6. PubMed (NCBI)    — US National Library of Medicine & Biomedical Studies
 *  7. ClinicalTrials   — US NIH Global Clinical Trials & Medical Treatments Registry
 *  8. DOAJ             — Directory of Open Access Peer-Reviewed Journals
 *  9. World Bank       — Global Macroeconomic, GDP, Population & Inflation Data
 * 10. REST Countries   — UN / World Bank Countries, Capitals & Profiles
 * 11. Open-Meteo Geo   — World Cities, Coordinates, Elevation & Live Weather
 * 12. OpenStreetMap    — Nominatim Global Geography, Landmarks & Regions
 * 13. Open Library     — Internet Archive Worldwide Books & ISBN Catalog
 * 14. Internet Archive — Global Historical Books, Manuscripts, Audio & Datasets
 * 15. GitHub           — Global Open-Source Software & Code Repositories
 * 16. StackOverflow    — Global Developer Q&A & Verified Coding Solutions
 * 17. NPM Registry     — Global JavaScript / TypeScript Package Ecosystem
 * 18. PyPI Registry    — Global Python Package Index & Documentation
 * 19. NASA Archive     — NASA Space, Missions, Telescopes & Science Media
 * 20. Hacker News      — Global Engineering, AI & Tech Industry Discussions
 * 21. GBIF             — Global Biodiversity & Biological Species Taxonomy
 * 22. CBU.uz FX        — Central Bank of Uzbekistan Official Daily Exchange Rates
 * 23. FX & Finance     — Global Live Currency Markets & CoinGecko Crypto Index
 * 24. Dictionary       — Global English Definitions, Phonetics & Linguistics
 * 25. AlQuran Cloud    — Authentic Quranic Verses & Translations (UZ / EN / AR)
 */

export type WorldSourceKey =
  | 'wikipedia'
  | 'wikidata'
  | 'openalex'
  | 'arxiv'
  | 'crossref'
  | 'pubmed'
  | 'clinicaltrials'
  | 'doaj'
  | 'worldbank'
  | 'countries'
  | 'geography'
  | 'osm'
  | 'openlibrary'
  | 'archive'
  | 'github'
  | 'stackoverflow'
  | 'npm'
  | 'pypi'
  | 'nasa'
  | 'technews'
  | 'biodiversity'
  | 'cbu'
  | 'finance'
  | 'dictionary'
  | 'alquran';

export interface SearchCitation {
  source:
    | 'Wikipedia'
    | 'Wikidata'
    | 'OpenAlex'
    | 'arXiv'
    | 'Crossref'
    | 'PubMed'
    | 'ClinicalTrials'
    | 'DOAJ'
    | 'World Bank'
    | 'REST Countries'
    | 'Open-Meteo'
    | 'OpenStreetMap'
    | 'Open Library'
    | 'Internet Archive'
    | 'GitHub'
    | 'StackOverflow'
    | 'NPM'
    | 'PyPI'
    | 'NASA'
    | 'Hacker News'
    | 'GBIF'
    | 'CBU.uz FX'
    | 'FX & Finance'
    | 'Dictionary'
    | 'AlQuran Cloud';
  category: string;
  title: string;
  snippet: string;
  url: string;
  authorOrJournal?: string;
  publishedDate?: string;
  doi?: string;
  metric?: string;
  score: number;
}

export interface GlobalSearchResult {
  query: string;
  englishQuery?: string;
  totalFound: number;
  sourcesQueried: string[];
  perSourceCounts: Record<string, number>;
  durationMs: number;
  citations: SearchCitation[];
  formattedContext: string;
}

const DEFAULT_HEADERS = {
  'User-Agent': 'UmidjonAi-WorldKnowledge/4.0',
  Accept: 'application/json',
};

// Deterministic Uzbek Cyrillic -> Uzbek Latin transliteration
export function cyrillicToUzbekLatin(input: string): string {
  const map: Record<string, string> = {
    А: 'A', а: 'a', Б: 'B', б: 'b', В: 'V', в: 'v', Г: 'G', г: 'g',
    Д: 'D', д: 'd', Е: 'E', е: 'e', Ё: 'Yo', ё: 'yo', Ж: 'J', ж: 'j',
    З: 'Z', з: 'z', И: 'I', и: 'i', Й: 'Y', й: 'y', К: 'K', к: 'k',
    Л: 'L', л: 'l', М: 'M', м: 'm', Н: 'N', н: 'n', О: 'O', о: 'o',
    П: 'P', п: 'p', Р: 'R', р: 'r', С: 'S', с: 's', Т: 'T', т: 't',
    У: 'U', у: 'u', Ф: 'F', ф: 'f', Х: 'X', х: 'x', Ц: 'Ts', ц: 'ts',
    Ч: 'Ch', ч: 'ch', Ш: 'Sh', ш: 'sh', Ъ: "'", ъ: "'", Ь: '', ь: '',
    Э: 'E', э: 'e', Ю: 'Yu', ю: 'yu', Я: 'Ya', я: 'ya',
    Ў: "O'", ў: "o'", Қ: 'Q', қ: 'q', Ғ: "G'", ғ: "g'", Ҳ: 'H', ҳ: 'h',
  };
  return input
    .split('')
    .map((ch) => (map[ch] !== undefined ? map[ch] : ch))
    .join('');
}

// Fast in-memory cache for free MyMemory translations (0 Gemini API quota used)
const translationCache = new Map<string, string>();

export async function translateQueryToEnglishFree(query: string): Promise<string> {
  const trimmed = (query || '').trim();
  if (!trimmed) return '';

  // Pure ASCII short queries already work directly across English global databases
  if (!/[^\x20-\x7E]/.test(trimmed) && !/\b(va|uchun|nima|qanday|qancha|bugun|haqida|kursi|ob-havo|aholi|tarix|kitob|davlat|o'zbekiston)\b/i.test(trimmed)) {
    return trimmed;
  }

  const cached = translationCache.get(trimmed);
  if (cached) return cached;

  const hasCyrillic = /[\u0400-\u04FF]/.test(trimmed);
  const hasUzSpecial = /[ўқғҳЎҚҒҲ]/.test(trimmed) || /o['‘ʻ]z|sh|ch/i.test(trimmed);
  const srcText = hasCyrillic && hasUzSpecial ? cyrillicToUzbekLatin(trimmed) : trimmed;
  const srcLang = hasCyrillic && !hasUzSpecial ? 'ru' : 'uz';

  try {
    const res = await fetchJson(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(srcText.slice(0, 260))}&langpair=${srcLang}|en`,
      650
    );
    const translated = res?.responseData?.translatedText;
    if (
      typeof translated === 'string' &&
      translated.trim().length >= 2 &&
      !translated.toUpperCase().includes('MYMEMORY WARNING') &&
      !translated.toUpperCase().includes('PLEASE SELECT')
    ) {
      const clean = translated.replace(/[?!."']+/g, ' ').replace(/\s+/g, ' ').trim();
      translationCache.set(trimmed, clean);
      return clean;
    }
  } catch {
    // Fallback below
  }

  const fallback = hasCyrillic ? cyrillicToUzbekLatin(trimmed) : trimmed;
  translationCache.set(trimmed, fallback);
  return fallback;
}

async function fetchJson(url: string, timeoutMs = 2200): Promise<any | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: DEFAULT_HEADERS,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchText(url: string, timeoutMs = 2200): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': DEFAULT_HEADERS['User-Agent'] },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function reconstructAbstract(invertedIndex: Record<string, number[]> | null | undefined): string {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words: string[] = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (pos < 80) words[pos] = word;
    }
  }
  const text = words.filter(Boolean).join(' ').trim();
  return text ? (text.length > 260 ? text.slice(0, 260) + '...' : text) : '';
}

// Strip Uzbek/Cyrillic/Russian/English question filler words for sharper entity search
export function cleanSearchTerm(input: string): string {
  const cleaned = input
    .replace(
      /(?:^|(?<=[^\p{L}\p{N}_]))(haqida|nima|kim|qachon|qayerda|qayerdan|qancha|qanday|necha|nechanchi|tushuntir|tushuntiring|aytib|ber|bering|ma'lumot|malumot|so'zlab|yozib|kerak|bo'yicha|tarixi|poytaxti|aholisi|haqidagi|ob-havo|havo|soat|vaqt|hozir|bugun|ertaga|ҳақида|нима|ким|қачон|қаерда|қанча|қандай|неча|маълумот|тарихи|пойтахти|аҳолиси|об-ҳаво|ҳаво|соат|вақт|ҳозир|бугун|эртага|what|who|where|when|why|how|many|much|tell|me|about|explain|define|please|info|information|what's|who's|weather|time|что|кто|где|когда|почему|как|сколько|расскажи|про|о|об|информация|погода|время)(?=$|[^\p{L}\p{N}_])/giu,
      ' '
    )
    .replace(/[?!«»"“”„()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= 2 ? cleaned : input.trim();
}

// 1. Wikipedia Multilingual Search + Wikimedia Full REST Summary enrichment
export async function searchWikipedia(
  query: string,
  lang = 'en',
  maxResults = 3,
  englishQuery?: string
): Promise<SearchCitation[]> {
  const fetchWiki = async (subdomain: string, q: string, limit: number): Promise<SearchCitation[]> => {
    const cleanQ = cleanSearchTerm(q);
    if (!cleanQ) return [];
    const endpoint = `https://${subdomain}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      cleanQ
    )}&format=json&origin=*&utf8=1`;
    const data = await fetchJson(endpoint, 4000);
    const items = data?.query?.search || [];
    const mapped: SearchCitation[] = items.slice(0, limit).map((item: any, idx: number) => ({
      source: 'Wikipedia' as const,
      category: 'Encyclopedia',
      title: item.title,
      snippet: (item.snippet || '').replace(/<[^>]*>?/gm, ''),
      url: `https://${subdomain}.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
      authorOrJournal: `Wikipedia (${subdomain.toUpperCase()})`,
      publishedDate: item.timestamp ? new Date(item.timestamp).toLocaleDateString() : undefined,
      score: Number((0.97 - idx * 0.03).toFixed(2)),
    }));

    // Enrich top #1 Wikipedia hit with full Wikimedia REST summary paragraph for higher factual accuracy
    if (mapped.length > 0) {
      const restUrl = `https://${subdomain}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        mapped[0].title.replace(/ /g, '_')
      )}`;
      const restData = await fetchJson(restUrl, 2200);
      if (restData?.extract && restData.extract.length > mapped[0].snippet.length) {
        mapped[0].snippet =
          restData.extract.length > 520 ? restData.extract.slice(0, 520) + '...' : restData.extract;
      }
    }
    return mapped;
  };

  const hasCyrillic = /[\u0400-\u04FF]/.test(query);
  const uzQuery = hasCyrillic ? cyrillicToUzbekLatin(query) : query;
  const enQ = (englishQuery && englishQuery.trim()) || (hasCyrillic ? uzQuery : query);

  const tasks: Promise<SearchCitation[]>[] = [fetchWiki('en', enQ, 2)];
  if (lang === 'uz_latn' || lang === 'uz_cyrl' || hasCyrillic) {
    tasks.push(fetchWiki('uz', uzQuery, 2));
  }
  if (lang === 'ru' || hasCyrillic) {
    tasks.push(fetchWiki('ru', query, 1));
  }

  const settled = await Promise.all(tasks);
  const merged = settled.flat();
  const seen = new Set<string>();
  return merged
    .filter((item) => {
      if (seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    })
    .slice(0, maxResults + 1);
}

// 2. Wikidata Structured Knowledge Graph
export async function searchWikidata(
  query: string,
  lang = 'en',
  maxResults = 2,
  englishQuery?: string
): Promise<SearchCitation[]> {
  const wdLang = lang === 'uz_latn' || lang === 'uz_cyrl' ? 'uz' : lang === 'ru' ? 'ru' : 'en';
  const raw = englishQuery && englishQuery.trim() ? englishQuery : cyrillicToUzbekLatin(query);
  const q = cleanSearchTerm(raw);
  const endpoint = `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(
    q
  )}&language=${wdLang}&uselang=${wdLang}&format=json&limit=${maxResults}`;
  const data = await fetchJson(endpoint, 4000);
  const items = data?.search || [];

  return items.slice(0, maxResults).map((item: any, idx: number) => ({
    source: 'Wikidata',
    category: 'Knowledge Graph',
    title: item.label || item.id,
    snippet: item.description || `Structured Wikidata Knowledge Graph entity (${item.id}).`,
    url: item.concepturi || `https://www.wikidata.org/wiki/${item.id}`,
    authorOrJournal: 'Wikidata Entity Registry',
    metric: item.id,
    score: Number((0.91 - idx * 0.04).toFixed(2)),
  }));
}

// 3. OpenAlex Worldwide Scholarly Index (250M+ Works)
export async function searchOpenAlex(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const endpoint = `https://api.openalex.org/works?search=${encodeURIComponent(
    query
  )}&per-page=${maxResults}&select=id,doi,title,publication_year,cited_by_count,primary_location,open_access,abstract_inverted_index`;
  const data = await fetchJson(endpoint, 5000);
  const items = data?.results || [];

  return items.map((item: any, idx: number) => {
    const venue = item.primary_location?.source?.display_name || 'OpenAlex Scholarly Index';
    const url = item.open_access?.oa_url || item.doi || item.id;
    const abstract = reconstructAbstract(item.abstract_inverted_index);
    return {
      source: 'OpenAlex',
      category: 'Academic & Science',
      title: item.title || 'Scholarly Publication',
      snippet:
        abstract ||
        `Indexed in ${venue} (${item.publication_year || 'N/A'}) with ${item.cited_by_count ?? 0} verified citations.`,
      url,
      authorOrJournal: venue,
      publishedDate: item.publication_year ? String(item.publication_year) : undefined,
      doi: item.doi ? item.doi.replace('https://doi.org/', '') : undefined,
      metric: typeof item.cited_by_count === 'number' ? `${item.cited_by_count.toLocaleString()} citations` : undefined,
      score: Number((0.95 - idx * 0.03).toFixed(2)),
    };
  });
}

// 4. arXiv Scientific Preprints (with OpenAlex arXiv index fallback)
export async function searchArXiv(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const cleanQuery = query.replace(/[^\w\s]/gi, ' ').trim() || query;
  const endpoint = `https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(
    cleanQuery
  )}&start=0&max_results=${maxResults}&sortBy=relevance&sortOrder=descending`;
  const xml = await fetchText(endpoint, 3200);

  const citations: SearchCitation[] = [];
  if (xml && xml.includes('<entry>')) {
    const entries = xml.split('<entry>');
    for (let i = 1; i < entries.length; i++) {
      const entry = entries[i];
      const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
      const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
      const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/);
      const publishedMatch = entry.match(/<published>([\s\S]*?)<\/published>/);

      const title = (titleMatch ? titleMatch[1] : 'arXiv Research Paper').replace(/\s+/g, ' ').trim();
      const rawSummary = (summaryMatch ? summaryMatch[1] : '').replace(/\s+/g, ' ').trim();
      const snippet = rawSummary.length > 260 ? rawSummary.slice(0, 260) + '...' : rawSummary;
      const url = idMatch ? idMatch[1].trim() : `https://arxiv.org/search/?query=${encodeURIComponent(query)}`;
      const pubDate = publishedMatch ? new Date(publishedMatch[1]).toLocaleDateString() : undefined;

      citations.push({
        source: 'arXiv',
        category: 'Academic & Science',
        title,
        snippet,
        url,
        authorOrJournal: 'arXiv Preprint',
        publishedDate: pubDate,
        score: Number((0.93 - (i - 1) * 0.03).toFixed(2)),
      });
    }
  }

  if (citations.length > 0) return citations;

  const oaEndpoint = `https://api.openalex.org/works?filter=locations.source.id:S4306400194&search=${encodeURIComponent(
    cleanQuery
  )}&per-page=${maxResults}&select=id,doi,title,publication_year,cited_by_count,open_access,abstract_inverted_index`;
  const oaData = await fetchJson(oaEndpoint, 4000);
  const items = oaData?.results || [];
  return items.map((item: any, idx: number) => {
    const abstract = reconstructAbstract(item.abstract_inverted_index);
    const url = item.open_access?.oa_url || item.doi || item.id;
    return {
      source: 'arXiv' as const,
      category: 'Academic & Science',
      title: item.title || 'arXiv Preprint',
      snippet:
        abstract ||
        `arXiv preprint (${item.publication_year || 'N/A'}) with ${item.cited_by_count ?? 0} citations.`,
      url,
      authorOrJournal: 'arXiv (OpenAlex Mirror)',
      publishedDate: item.publication_year ? String(item.publication_year) : undefined,
      doi: item.doi ? item.doi.replace('https://doi.org/', '') : undefined,
      score: Number((0.92 - idx * 0.03).toFixed(2)),
    };
  });
}

// 5. Crossref Peer-Reviewed DOI Literature
export async function searchCrossref(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const endpoint = `https://api.crossref.org/works?query=${encodeURIComponent(query)}&rows=${maxResults}&sort=relevance`;
  const data = await fetchJson(endpoint, 4500);
  const items = data?.message?.items || [];

  return items.map((item: any, idx: number) => {
    const title = Array.isArray(item.title) ? item.title[0] : 'Scholarly Work';
    const containerTitle = Array.isArray(item['container-title']) ? item['container-title'][0] : undefined;
    const url = item.URL || (item.DOI ? `https://doi.org/${item.DOI}` : '');
    const pubYear = item.published?.['date-parts']?.[0]?.[0];

    return {
      source: 'Crossref',
      category: 'Academic & Science',
      title,
      snippet: `Peer-reviewed publication in ${containerTitle || 'Academic Press'}. Citations: ${
        item['is-referenced-by-count'] ?? 0
      }.`,
      url,
      authorOrJournal: containerTitle || 'Crossref DOI Registry',
      publishedDate: pubYear ? String(pubYear) : undefined,
      doi: item.DOI,
      metric:
        typeof item['is-referenced-by-count'] === 'number'
          ? `${item['is-referenced-by-count']} refs`
          : undefined,
      score: Number((0.89 - idx * 0.03).toFixed(2)),
    };
  });
}

// 6. PubMed / NIH National Library of Medicine
export async function searchPubMed(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(
    query
  )}&retmax=${maxResults}&retmode=json&sort=relevance`;
  const searchData = await fetchJson(searchUrl, 4500);
  const ids: string[] = searchData?.esearchresult?.idlist || [];
  if (ids.length === 0) return [];

  const summaryUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(
    ','
  )}&retmode=json`;
  const summaryData = await fetchJson(summaryUrl, 4500);
  const result = summaryData?.result;
  if (!result) return [];

  return ids
    .map((id, idx) => {
      const item = result[id];
      if (!item || !item.title) return null;
      const firstAuthor = item.authors?.[0]?.name ? `${item.authors[0].name} et al.` : 'PubMed Indexed';
      return {
        source: 'PubMed' as const,
        category: 'Medicine & Health',
        title: item.title,
        snippet: `Published in ${item.fulljournalname || item.source || 'Biomedical Journal'} (${
          item.pubdate || 'N/A'
        }) by ${firstAuthor}. PMID: ${id}.`,
        url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
        authorOrJournal: item.fulljournalname || item.source,
        publishedDate: item.pubdate,
        metric: `PMID ${id}`,
        score: Number((0.94 - idx * 0.03).toFixed(2)),
      };
    })
    .filter(Boolean) as SearchCitation[];
}

// 7. ClinicalTrials.gov — Global Medical Clinical Trials Registry
export async function searchClinicalTrials(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const endpoint = `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(
    query
  )}&pageSize=${maxResults}`;
  const data = await fetchJson(endpoint, 4500);
  const studies = data?.studies || [];

  return studies.slice(0, maxResults).map((st: any, idx: number) => {
    const idMod = st.protocolSection?.identificationModule || {};
    const statusMod = st.protocolSection?.statusModule || {};
    const descMod = st.protocolSection?.descriptionModule || {};
    const nctId = idMod.nctId || 'NCT';
    const summary = descMod.briefSummary || 'Registered global clinical trial study.';
    return {
      source: 'ClinicalTrials' as const,
      category: 'Medicine & Health',
      title: idMod.briefTitle || nctId,
      snippet: `${summary.slice(0, 220)}${summary.length > 220 ? '...' : ''} Status: ${
        statusMod.overallStatus || 'ACTIVE'
      }.`,
      url: `https://clinicaltrials.gov/study/${nctId}`,
      authorOrJournal: idMod.organization?.fullName || 'NIH ClinicalTrials.gov',
      publishedDate: statusMod.lastUpdatePostDateStruct?.date,
      metric: statusMod.overallStatus || nctId,
      score: Number((0.92 - idx * 0.03).toFixed(2)),
    };
  });
}

// 8. DOAJ — Directory of Open Access Journals
export async function searchDOAJ(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const endpoint = `https://doaj.org/api/search/articles/${encodeURIComponent(query)}?pageSize=${maxResults}`;
  const data = await fetchJson(endpoint, 4500);
  const items = data?.results || [];

  return items.slice(0, maxResults).map((item: any, idx: number) => {
    const bib = item.bibjson || {};
    const link = bib.link?.find((l: any) => l.url)?.url || `https://doaj.org/article/${item.id}`;
    const journal = bib.journal?.title || 'Open Access Journal';
    return {
      source: 'DOAJ',
      category: 'Academic & Science',
      title: bib.title || 'Open Access Article',
      snippet: bib.abstract
        ? bib.abstract.slice(0, 250) + (bib.abstract.length > 250 ? '...' : '')
        : `Open access peer-reviewed article published in ${journal}.`,
      url: link,
      authorOrJournal: journal,
      publishedDate: bib.year ? String(bib.year) : undefined,
      score: Number((0.88 - idx * 0.03).toFixed(2)),
    };
  });
}

// 9. World Bank Global Economic Indicators (40+ countries in UZ/RU/EN)
const COUNTRY_MAP: Array<[RegExp, string]> = [
  [/uzbekistan|o'zbekiston|oʻzbekiston|ўзбекистон|uzb/i, 'UZB'],
  [/kazakhstan|qozog'iston|қозоғистон|казахстан/i, 'KAZ'],
  [/kyrgyzstan|qirg'iziston|кыргызстан|қирғизистон/i, 'KGZ'],
  [/tajikistan|tojikiston|таджикистан|тожикистон/i, 'TJK'],
  [/turkmenistan|turkmaniston|туркменистан|туркманистон/i, 'TKM'],
  [/azerbaijan|ozarbayjon|азербайджан|озарбайжон/i, 'AZE'],
  [/turkey|turkiya|türkiye|турция/i, 'TUR'],
  [/united states|usa|america|aqsh|сша|ақш/i, 'USA'],
  [/china|xitoy|китай|хитой/i, 'CHN'],
  [/russia|rossiya|россия/i, 'RUS'],
  [/germany|germaniya|германия/i, 'DEU'],
  [/united kingdom|britain|uk|britaniya|великобритания|британия/i, 'GBR'],
  [/france|fransiya|франция/i, 'FRA'],
  [/italy|italiya|италия/i, 'ITA'],
  [/spain|ispaniya|испания/i, 'ESP'],
  [/poland|polsha|польша/i, 'POL'],
  [/ukraine|ukraina|украина/i, 'UKR'],
  [/belarus|belarusiya|беларусь/i, 'BLR'],
  [/switzerland|shveytsariya|швейцария/i, 'CHE'],
  [/sweden|shvetsiya|швеция/i, 'SWE'],
  [/norway|norvegiya|норвегия/i, 'NOR'],
  [/netherlands|niderlandiya|gollandiya|нидерланды/i, 'NLD'],
  [/japan|yaponiya|япония/i, 'JPN'],
  [/south korea|korea|koreya|корея/i, 'KOR'],
  [/india|hindiston|индия|ҳиндистон/i, 'IND'],
  [/indonesia|indoneziya|индонезия/i, 'IDN'],
  [/malaysia|malayziya|малайзия/i, 'MYS'],
  [/singapore|singapur|сингапур/i, 'SGP'],
  [/pakistan|pokiston|пакистан|покистон/i, 'PAK'],
  [/iran|eron|иран|эрон/i, 'IRN'],
  [/afghanistan|afg'oniston|афганистан|афғонистон/i, 'AFG'],
  [/uae|emirates|dubai|baa|оаэ/i, 'ARE'],
  [/saudi|saudiya|саудия/i, 'SAU'],
  [/qatar|катар|қатар/i, 'QAT'],
  [/egypt|misr|египет|миср/i, 'EGY'],
  [/israel|isroil|израиль|исроил/i, 'ISR'],
  [/brazil|braziliya|бразилия/i, 'BRA'],
  [/canada|kanada|канада/i, 'CAN'],
  [/australia|avstraliya|австралия/i, 'AUS'],
  [/mexico|meksika|мексика/i, 'MEX'],
  [/argentina|аргентина/i, 'ARG'],
];

export async function searchWorldBank(query: string): Promise<SearchCitation[]> {
  let country = 'WLD';
  for (const [regex, code] of COUNTRY_MAP) {
    if (regex.test(query)) {
      country = code;
      break;
    }
  }

  let indicator = 'NY.GDP.MKTP.CD';
  let indicatorName = 'Gross Domestic Product (GDP, USD)';
  if (/population|aholi|аҳоли|население/i.test(query)) {
    indicator = 'SP.POP.TOTL';
    indicatorName = 'Total Population';
  } else if (/inflation|inflyatsiya|инфляция/i.test(query)) {
    indicator = 'FP.CPI.TOTL.ZG';
    indicatorName = 'Inflation Rate (Annual %)';
  } else if (/per capita|jon boshiga|на душу/i.test(query)) {
    indicator = 'NY.GDP.PCAP.CD';
    indicatorName = 'GDP per Capita (USD)';
  } else if (/unemployment|ishsizlik|ишсизлик|безработица/i.test(query)) {
    indicator = 'SL.UEM.TOTL.ZS';
    indicatorName = 'Unemployment Rate (%)';
  } else if (/life expectancy|umr davomiyligi|умр давомийлиги/i.test(query)) {
    indicator = 'SP.DYN.LE00.IN';
    indicatorName = 'Life Expectancy at Birth (Years)';
  }

  const endpoint = `https://api.worldbank.org/v2/country/${country}/indicator/${indicator}?format=json&per_page=3`;
  const data = await fetchJson(endpoint, 4500);
  if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) return [];

  const latest = data[1].find((d: any) => d.value !== null) || data[1][0];
  if (!latest || latest.value === null) return [];

  const formattedVal =
    typeof latest.value === 'number'
      ? latest.value > 1e6
        ? latest.value.toLocaleString(undefined, { maximumFractionDigits: 0 })
        : latest.value.toLocaleString(undefined, { maximumFractionDigits: 2 })
      : String(latest.value);

  return [
    {
      source: 'World Bank',
      category: 'Economy & Stats',
      title: `${indicatorName} — ${latest.country?.value || country} (${latest.date})`,
      snippet: `Official World Bank Open Data (${indicator}): ${formattedVal} recorded in ${latest.date} for ${
        latest.country?.value || country
      }.`,
      url: `https://data.worldbank.org/indicator/${indicator}?locations=${country}`,
      authorOrJournal: 'The World Bank Group',
      publishedDate: String(latest.date),
      metric: formattedVal,
      score: 0.97,
    },
  ];
}

// 10. Official World Countries Registry (via World Bank Country Directory)
const COUNTRY_ALIAS_TO_EN: Array<[RegExp, string]> = [
  [/o'zbekiston|oʻzbekiston|ўзбекистон|uzbekistan/i, 'uzbekistan'],
  [/qozog'iston|қозоғистон|казахстан|kazakhstan/i, 'kazakhstan'],
  [/qirg'iziston|қирғизистон|кыргызстан|kyrgyzstan/i, 'kyrgyz republic'],
  [/tojikiston|тожикистон|таджикистан|tajikistan/i, 'tajikistan'],
  [/turkmaniston|туркманистон|туркменистан|turkmenistan/i, 'turkmenistan'],
  [/ozarbayjon|озарбайжон|азербайджан|azerbaijan/i, 'azerbaijan'],
  [/turkiya|турция|turkey|türkiye/i, 'turkiye'],
  [/rossiya|россия|russia/i, 'russian federation'],
  [/xitoy|хитой|китай|china/i, 'china'],
  [/aqsh|ақш|сша|united states|america/i, 'united states'],
  [/germaniya|германия|germany/i, 'germany'],
  [/yaponiya|япония|japan/i, 'japan'],
  [/koreya|корея|south korea/i, 'korea, rep.'],
  [/fransiya|франция|france/i, 'france'],
  [/italiya|италия|italy/i, 'italy'],
  [/ispaniya|испания|spain/i, 'spain'],
  [/polsha|польша|poland/i, 'poland'],
  [/ukraina|украина|ukraine/i, 'ukraine'],
  [/belarusiya|беларусь|belarus/i, 'belarus'],
  [/shveytsariya|швейцария|switzerland/i, 'switzerland'],
  [/shvetsiya|швеция|sweden/i, 'sweden'],
  [/norvegiya|норвегия|norway/i, 'norway'],
  [/hindiston|ҳиндистон|индия|india/i, 'india'],
  [/indoneziya|индонезия|indonesia/i, 'indonesia'],
  [/malayziya|малайзия|malaysia/i, 'malaysia'],
  [/pokiston|покистон|пакистан|pakistan/i, 'pakistan'],
  [/eron|эрон|иран|iran/i, 'iran, islamic rep.'],
  [/misr|миср|египет|egypt/i, 'egypt, arab rep.'],
  [/baa|оаэ|emirates|dubai|uae/i, 'united arab emirates'],
  [/saudiya|саудия|saudi/i, 'saudi arabia'],
  [/qatar|қатар|катар/i, 'qatar'],
  [/braziliya|бразилия|brazil/i, 'brazil'],
  [/kanada|канада|canada/i, 'canada'],
  [/avstraliya|австралия|australia/i, 'australia'],
  [/britaniya|великобритания|united kingdom/i, 'united kingdom'],
];

let cachedCountriesList: any[] | null = null;
async function getWorldCountriesList(): Promise<any[]> {
  if (cachedCountriesList && cachedCountriesList.length > 0) return cachedCountriesList;
  const data = await fetchJson('https://api.worldbank.org/v2/country?format=json&per_page=300', 5000);
  if (Array.isArray(data) && Array.isArray(data[1])) {
    cachedCountriesList = data[1].filter((c: any) => c.capitalCity);
    return cachedCountriesList;
  }
  return [];
}

export async function searchRestCountries(query: string, maxResults = 2): Promise<SearchCitation[]> {
  let target = '';
  for (const [re, en] of COUNTRY_ALIAS_TO_EN) {
    if (re.test(query)) {
      target = en;
      break;
    }
  }
  const stopWords = new Set([
    'population', 'capital', 'economy', 'gdp', 'aholi', 'poytaxt', 'iqtisod', 'davlat', 'country',
    'usd', 'uzs', 'eur', 'rub', 'dollar', 'kurs', 'kursi', 'rate', 'rates', 'exchange', 'currency',
    'weather', 'ob-havo', 'havo', 'pogoda', 'city', 'shahar', 'toshkent', 'tashkent', 'bugun', 'qanday',
  ]);
  const tokens = cyrillicToUzbekLatin(query)
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  const list = await getWorldCountriesList();
  if (list.length === 0) return [];

  let matches: any[] = [];
  if (target) {
    matches = list.filter(
      (c: any) => String(c.name || '').toLowerCase() === target || String(c.name || '').toLowerCase().includes(target)
    );
  }
  if (matches.length === 0 && tokens.length > 0) {
    matches = list.filter((c: any) => {
      const name = String(c.name || '').toLowerCase();
      const cap = String(c.capitalCity || '').toLowerCase();
      const iso = String(c.id || '').toLowerCase();
      return tokens.some(
        (n) => name === n || cap === n || iso === n || (n.length >= 4 && (name.startsWith(n) || cap.startsWith(n)))
      );
    });
  }

  return matches.slice(0, maxResults).map((c: any, idx: number) => {
    const region = c.region?.value || 'World';
    const income = c.incomeLevel?.value || 'N/A';
    const coords =
      c.latitude && c.longitude ? `${Number(c.latitude).toFixed(2)}°, ${Number(c.longitude).toFixed(2)}°` : 'N/A';
    return {
      source: 'REST Countries',
      category: 'Geography & Nations',
      title: `${c.name} (${c.id}) — Official Country Profile`,
      snippet: `Capital: ${c.capitalCity || 'N/A'}. Region: ${region}. Income classification: ${income}. Coordinates: ${coords}. ISO-2: ${c.iso2Code}.`,
      url: `https://data.worldbank.org/country/${c.id}`,
      authorOrJournal: 'UN / World Bank Country Registry',
      metric: `Cap: ${c.capitalCity || c.id}`,
      score: Number((0.94 - idx * 0.04).toFixed(2)),
    };
  });
}

function describeWmoWeatherCode(code: number | undefined): string {
  if (code === undefined || code === null) return '';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Mixed conditions';
}

const FAST_WEATHER_CITIES: Array<{
  pattern: RegExp;
  name: string;
  country: string;
  country_code: string;
  latitude: number;
  longitude: number;
  timezone: string;
}> = [
  { pattern: /(?:^|[^\p{L}\p{N}_])(toshkent|tashkent|тошкент|ташкент)(?=$|[^\p{L}\p{N}_])/iu, name: 'Tashkent', country: 'Uzbekistan', country_code: 'UZ', latitude: 41.2995, longitude: 69.2401, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(samarqand|samarkand|самарқанд|самарканд)(?=$|[^\p{L}\p{N}_])/iu, name: 'Samarkand', country: 'Uzbekistan', country_code: 'UZ', latitude: 39.6542, longitude: 66.9597, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(buxoro|bukhara|бухоро|бухара)(?=$|[^\p{L}\p{N}_])/iu, name: 'Bukhara', country: 'Uzbekistan', country_code: 'UZ', latitude: 39.7747, longitude: 64.4286, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(andijon|andijan|андижон|андижан)(?=$|[^\p{L}\p{N}_])/iu, name: 'Andijan', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.7821, longitude: 72.3442, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(farg'?ona|fergana|фарғона|фергана)(?=$|[^\p{L}\p{N}_])/iu, name: 'Fergana', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.3842, longitude: 71.7843, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(namangan|наманган)(?=$|[^\p{L}\p{N}_])/iu, name: 'Namangan', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.9983, longitude: 71.6726, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(nukus|нукус|qoraqalpog'?iston)(?=$|[^\p{L}\p{N}_])/iu, name: 'Nukus', country: 'Uzbekistan', country_code: 'UZ', latitude: 42.4531, longitude: 59.6103, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(urganch|urgench|xorazm|урганч|хоразм)(?=$|[^\p{L}\p{N}_])/iu, name: 'Urgench', country: 'Uzbekistan', country_code: 'UZ', latitude: 41.55, longitude: 60.6333, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(qarshi|карши|қарши|qashqadaryo)(?=$|[^\p{L}\p{N}_])/iu, name: 'Qarshi', country: 'Uzbekistan', country_code: 'UZ', latitude: 38.8606, longitude: 65.7891, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(termiz|termez|термиз|термез|surxondaryo)(?=$|[^\p{L}\p{N}_])/iu, name: 'Termez', country: 'Uzbekistan', country_code: 'UZ', latitude: 37.2242, longitude: 67.2783, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(navoiy|navoi|навоий|навои)(?=$|[^\p{L}\p{N}_])/iu, name: 'Navoi', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.0844, longitude: 65.3792, timezone: 'Asia/Samarkand' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(jizzax|jizzakh|жиззах|джизак)(?=$|[^\p{L}\p{N}_])/iu, name: 'Jizzakh', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.1158, longitude: 67.8422, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(guliston|sirdaryo|гулистон|сирдарё)(?=$|[^\p{L}\p{N}_])/iu, name: 'Guliston', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.4897, longitude: 68.7842, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(qo'?qon|kokand|қўқон|коканд)(?=$|[^\p{L}\p{N}_])/iu, name: 'Kokand', country: 'Uzbekistan', country_code: 'UZ', latitude: 40.5286, longitude: 70.9425, timezone: 'Asia/Tashkent' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(moskva|moscow|москва|москве)(?=$|[^\p{L}\p{N}_])/iu, name: 'Moscow', country: 'Russia', country_code: 'RU', latitude: 55.7558, longitude: 37.6173, timezone: 'Europe/Moscow' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(dubay|dubai|дубай|дубае)(?=$|[^\p{L}\p{N}_])/iu, name: 'Dubai', country: 'United Arab Emirates', country_code: 'AE', latitude: 25.2048, longitude: 55.2708, timezone: 'Asia/Dubai' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(istanbul|istambul|истанбул|стамбул)(?=$|[^\p{L}\p{N}_])/iu, name: 'Istanbul', country: 'Turkey', country_code: 'TR', latitude: 41.0082, longitude: 28.9784, timezone: 'Europe/Istanbul' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(london|лондон|лондоне)(?=$|[^\p{L}\p{N}_])/iu, name: 'London', country: 'United Kingdom', country_code: 'GB', latitude: 51.5072, longitude: -0.1276, timezone: 'Europe/London' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(new\s+york|nyu-york|нью-йорк)(?=$|[^\p{L}\p{N}_])/iu, name: 'New York', country: 'United States', country_code: 'US', latitude: 40.7128, longitude: -74.006, timezone: 'America/New_York' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(seul|seoul|сеул)(?=$|[^\p{L}\p{N}_])/iu, name: 'Seoul', country: 'South Korea', country_code: 'KR', latitude: 37.5665, longitude: 126.978, timezone: 'Asia/Seoul' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(tokio|tokyo|токио)(?=$|[^\p{L}\p{N}_])/iu, name: 'Tokyo', country: 'Japan', country_code: 'JP', latitude: 35.6762, longitude: 139.6503, timezone: 'Asia/Tokyo' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(olmaota|almaty|алматы)(?=$|[^\p{L}\p{N}_])/iu, name: 'Almaty', country: 'Kazakhstan', country_code: 'KZ', latitude: 43.222, longitude: 76.8512, timezone: 'Asia/Almaty' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(ostona|astana|астана)(?=$|[^\p{L}\p{N}_])/iu, name: 'Astana', country: 'Kazakhstan', country_code: 'KZ', latitude: 51.1694, longitude: 71.4491, timezone: 'Asia/Almaty' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(bishkek|бишкек)(?=$|[^\p{L}\p{N}_])/iu, name: 'Bishkek', country: 'Kyrgyzstan', country_code: 'KG', latitude: 42.8746, longitude: 74.5698, timezone: 'Asia/Bishkek' },
  { pattern: /(?:^|[^\p{L}\p{N}_])(dushanbe|душанбе)(?=$|[^\p{L}\p{N}_])/iu, name: 'Dushanbe', country: 'Tajikistan', country_code: 'TJ', latitude: 38.5598, longitude: 68.787, timezone: 'Asia/Dushanbe' },
];

// 11. Open-Meteo World Geocoding, Local Time & Live Weather Forecast
export async function searchOpenMeteoGeo(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const latinizedRaw = cyrillicToUzbekLatin(query);
  const cleanPlaceRaw = latinizedRaw
    .replace(
      /(?:^|(?<=[^\p{L}\p{N}_]))(weather|ob-havo|ob|havo|pogoda|climate|city|shahar|shahri|temperature|harorat|qanday|qanaqa|hozir|bugun|ertaga|soat|necha|vaqt|time|clock|dollar|kurs|kursi|rate|rates|exchange|usd|uzs|eur|rub|valyuta|so'm|som|currency|what|is|in|the|and|va|for|v|vo|po|na|shaharda)(?=$|[^\p{L}\p{N}_])/giu,
      ' '
    )
    .replace(/[?!«»"“”„()]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const cleanPlace = cleanPlaceRaw.replace(/(dagi|da|ga|dan|ning|lik)\b/gi, '').replace(/\s+/g, ' ').trim();

  // Instant zero-geocoding match for major Uzbekistan & World cities
  const normalizedForCity = `${latinizedRaw} ${cleanPlace}`.replace(/(dagi|da|ga|dan|ning)\b/gi, '');
  const fastCity = FAST_WEATHER_CITIES.find((c) => c.pattern.test(normalizedForCity));
  let results: any[] = fastCity ? [fastCity] : [];

  if (results.length === 0) {
    if (!cleanPlace || cleanPlace.length < 2) return [];
    const fetchGeo = async (name: string) => {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        name
      )}&count=${maxResults}&language=en&format=json`;
      const data = await fetchJson(url, 2500);
      return Array.isArray(data?.results) ? data.results : [];
    };

    results = await fetchGeo(cleanPlace);
    if (results.length === 0 && cleanPlace.includes(' ')) {
      const parts = Array.from(
        new Set(
          cleanPlace
            .split(/\s+/)
            .map((p) => p.replace(/[^\w'-]/g, '').replace(/(dagi|da|ga|dan|ning)$/i, ''))
            .filter((p) => p.length >= 3)
        )
      );
      const sortedParts = parts.sort((a, b) => {
        const aIsCountry = /uzbekistan|o'zbekiston|russia|rossiya|china|america|usa/i.test(a) ? 1 : 0;
        const bIsCountry = /uzbekistan|o'zbekiston|russia|rossiya|china|america|usa/i.test(b) ? 1 : 0;
        return aIsCountry - bIsCountry;
      });
      for (const part of sortedParts) {
        results = await fetchGeo(part);
        if (results.length > 0) break;
      }
    }
  }
  if (results.length === 0) return [];

  const citations: SearchCitation[] = [];
  for (let i = 0; i < Math.min(results.length, maxResults); i++) {
    const loc = results[i];
    let weatherNote = '';
    let tempMetric = `${loc.latitude.toFixed(2)}°, ${loc.longitude.toFixed(2)}°`;

    if (i === 0) {
      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2`;
      const wxData = await fetchJson(wxUrl, 3200);
      if (wxData?.current) {
        const temp = wxData.current.temperature_2m;
        const hum = wxData.current.relative_humidity_2m;
        const wind = wxData.current.wind_speed_10m;
        const cond = describeWmoWeatherCode(wxData.current.weather_code);
        const localTime = wxData.current.time ? ` Local time: ${wxData.current.time}.` : '';
        const hi = wxData.daily?.temperature_2m_max?.[0];
        const lo = wxData.daily?.temperature_2m_min?.[0];
        const range = hi !== undefined && lo !== undefined ? ` Today range: ${lo}°C to ${hi}°C.` : '';
        weatherNote = ` Live weather: ${temp}°C (${cond}), humidity ${hum}%, wind ${wind} km/h.${range}${localTime}`;
        tempMetric = `${temp}°C`;
      }
    }

    citations.push({
      source: 'Open-Meteo',
      category: 'Geography & Weather',
      title: `${loc.name}${loc.admin1 ? `, ${loc.admin1}` : ''} (${loc.country || loc.country_code})`,
      snippet: `Coordinates: ${loc.latitude.toFixed(4)}° N, ${loc.longitude.toFixed(4)}° E. Elevation: ${
        loc.elevation ?? 0
      } m. Timezone: ${loc.timezone || 'UTC'}.${
        loc.population ? ` Population: ${loc.population.toLocaleString()}.` : ''
      }${weatherNote}`,
      url: `https://open-meteo.com/en/docs#latitude=${loc.latitude}&longitude=${loc.longitude}`,
      authorOrJournal: 'Open-Meteo Global Geo & Climate',
      metric: tempMetric,
      score: weatherNote ? Number((0.98 - i * 0.05).toFixed(2)) : Number((0.91 - i * 0.05).toFixed(2)),
    });
  }
  return citations;
}

// 12. OpenStreetMap Nominatim — World Places, Landmarks & Coordinates
export async function searchOSM(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const cleanPlace = cyrillicToUzbekLatin(query)
    .replace(/\b(map|location|where is|xarita|qayerda|joylashgan|ob-havo|weather|population|aholi|city|shahar|country|davlat|haqida|nima|qanday|the|in|of|and|va)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanPlace || cleanPlace.length < 3) return [];

  const fetchOsm = async (term: string) => {
    const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      term
    )}&format=json&limit=${maxResults}`;
    const res = await fetchJson(endpoint, 4000);
    return Array.isArray(res) ? res : [];
  };

  let data = await fetchOsm(cleanPlace);
  if (data.length === 0 && cleanPlace.includes(' ')) {
    const tokens = cleanPlace
      .split(/\s+/)
      .map((t) => t.replace(/[^\w'-]/g, ''))
      .filter((t) => t.length >= 4)
      .sort((a, b) => b.length - a.length);
    for (const tok of tokens.slice(0, 2)) {
      data = await fetchOsm(tok);
      if (data.length > 0) break;
    }
  }
  if (!Array.isArray(data) || data.length === 0) return [];

  return data.slice(0, maxResults).map((place: any, idx: number) => ({
    source: 'OpenStreetMap',
    category: 'Geography & Weather',
    title: place.display_name || place.name || cleanPlace,
    snippet: `Type: ${place.type || place.class || 'Place'}. Coordinates: ${Number(place.lat).toFixed(4)}°, ${Number(
      place.lon
    ).toFixed(4)}°. OSM ID: ${place.osm_id}.`,
    url: `https://www.openstreetmap.org/${place.osm_type || 'node'}/${place.osm_id}`,
    authorOrJournal: 'OpenStreetMap Nominatim',
    metric: `${Number(place.lat).toFixed(2)}°, ${Number(place.lon).toFixed(2)}°`,
    score: Number((0.88 - idx * 0.04).toFixed(2)),
  }));
}

// 13. Open Library — Worldwide Books & Authors Catalog
export async function searchOpenLibrary(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const endpoint = `https://openlibrary.org/search.json?q=${encodeURIComponent(
    query
  )}&limit=${maxResults}&fields=key,title,author_name,first_publish_year,edition_count,subject`;
  const data = await fetchJson(endpoint, 4500);
  const docs = data?.docs || [];

  return docs.slice(0, maxResults).map((book: any, idx: number) => {
    const authors = Array.isArray(book.author_name) ? book.author_name.slice(0, 2).join(', ') : 'Unknown Author';
    const subjects = Array.isArray(book.subject) ? book.subject.slice(0, 3).join(', ') : '';
    return {
      source: 'Open Library',
      category: 'Books & Literature',
      title: book.title || 'Published Book',
      snippet: `By ${authors}${book.first_publish_year ? ` (first published ${book.first_publish_year})` : ''}. ${
        book.edition_count || 1
      } recorded editions.${subjects ? ` Subjects: ${subjects}.` : ''}`,
      url: book.key ? `https://openlibrary.org${book.key}` : `https://openlibrary.org/search?q=${encodeURIComponent(query)}`,
      authorOrJournal: authors,
      publishedDate: book.first_publish_year ? String(book.first_publish_year) : undefined,
      metric: book.edition_count ? `${book.edition_count} editions` : undefined,
      score: Number((0.87 - idx * 0.03).toFixed(2)),
    };
  });
}

// 14. Internet Archive — Global Historical Books, Manuscripts & Digital Media
export async function searchInternetArchive(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const endpoint = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(
    query
  )}&fl[]=identifier,title,creator,year,mediatype&rows=${maxResults}&output=json`;
  const data = await fetchJson(endpoint, 4500);
  const docs = data?.response?.docs || [];

  return docs.slice(0, maxResults).map((item: any, idx: number) => ({
    source: 'Internet Archive',
    category: 'Books & Literature',
    title: item.title || item.identifier || 'Archive Item',
    snippet: `Creator: ${item.creator || 'Internet Archive Collection'}. Format: ${item.mediatype || 'texts'}${
      item.year ? ` (${item.year})` : ''
    }.`,
    url: `https://archive.org/details/${encodeURIComponent(item.identifier)}`,
    authorOrJournal: Array.isArray(item.creator) ? item.creator[0] : item.creator || 'Internet Archive',
    publishedDate: item.year ? String(item.year) : undefined,
    metric: item.mediatype,
    score: Number((0.86 - idx * 0.03).toFixed(2)),
  }));
}

// 15. GitHub — Global Open-Source Software & Code Repositories
export async function searchGitHub(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const endpoint = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=stars&order=desc&per_page=${maxResults}`;
  const data = await fetchJson(endpoint, 4500);
  const items = data?.items || [];

  return items.slice(0, maxResults).map((repo: any, idx: number) => ({
    source: 'GitHub',
    category: 'Code & Open Source',
    title: repo.full_name,
    snippet:
      (repo.description || 'Open-source software repository.') +
      ` Language: ${repo.language || 'Multi-language'}. Forks: ${(repo.forks_count ?? 0).toLocaleString()}.`,
    url: repo.html_url,
    authorOrJournal: repo.language || 'GitHub Repository',
    publishedDate: repo.updated_at ? new Date(repo.updated_at).toLocaleDateString() : undefined,
    metric: `★ ${(repo.stargazers_count ?? 0).toLocaleString()}`,
    score: Number((0.91 - idx * 0.03).toFixed(2)),
  }));
}

// 16. StackOverflow — Global Programming Q&A
export async function searchStackOverflow(query: string, maxResults = 3): Promise<SearchCitation[]> {
  const endpoint = `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&pagesize=${maxResults}&site=stackoverflow&q=${encodeURIComponent(
    query
  )}`;
  const data = await fetchJson(endpoint, 4000);
  const items = data?.items || [];

  return items.slice(0, maxResults).map((q: any, idx: number) => ({
    source: 'StackOverflow',
    category: 'Code & Open Source',
    title: q.title ? q.title.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&') : 'StackOverflow Q&A',
    snippet: `Tags: ${(q.tags || []).slice(0, 4).join(', ')}. ${q.answer_count ?? 0} answers · ${
      q.is_answered ? 'Accepted/Answered' : 'Open'
    }. Score: ${q.score ?? 0}.`,
    url: q.link,
    authorOrJournal: 'StackOverflow Community',
    publishedDate: q.last_activity_date ? new Date(q.last_activity_date * 1000).toLocaleDateString() : undefined,
    metric: `${q.score ?? 0} votes`,
    score: Number((0.9 - idx * 0.03).toFixed(2)),
  }));
}

// 17. NPM Registry — Global JS/TS Package Ecosystem
export async function searchNPM(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const cleanTerm = query.replace(/\b(npm|package|library|install|version|javascript|typescript|react)\b/gi, '').trim() || query;
  const endpoint = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(cleanTerm)}&size=${maxResults}`;
  const data = await fetchJson(endpoint, 3500);
  const objects = data?.objects || [];

  return objects.slice(0, maxResults).map((obj: any, idx: number) => {
    const p = obj.package || {};
    return {
      source: 'NPM' as const,
      category: 'Code & Open Source',
      title: `${p.name || 'npm-package'} (v${p.version || 'latest'})`,
      snippet: `${p.description || 'NPM software package.'} Maintainers: ${(p.publisher?.username || 'community')}.`,
      url: p.links?.npm || `https://www.npmjs.com/package/${encodeURIComponent(p.name || '')}`,
      authorOrJournal: 'NPM Registry',
      publishedDate: p.date ? new Date(p.date).toLocaleDateString() : undefined,
      metric: `v${p.version || 'latest'}`,
      score: Number((0.88 - idx * 0.03).toFixed(2)),
    };
  });
}

// 18. PyPI Registry — Global Python Package Index
export async function searchPyPI(query: string): Promise<SearchCitation[]> {
  const cleanPkg = query
    .replace(/\b(python|pip|install|pypi|library|package|how|to|use|what|is)\b/gi, ' ')
    .trim()
    .split(/\s+/)[0]
    ?.toLowerCase();
  if (!cleanPkg || cleanPkg.length < 2 || !/^[a-z0-9_-]+$/.test(cleanPkg)) return [];

  const data = await fetchJson(`https://pypi.org/pypi/${encodeURIComponent(cleanPkg)}/json`, 3500);
  const info = data?.info;
  if (!info || !info.name) return [];

  return [
    {
      source: 'PyPI',
      category: 'Code & Open Source',
      title: `${info.name} ${info.version || ''} (Python PyPI)`,
      snippet: `${info.summary || 'Official Python package on PyPI.'} Requires Python ${
        info.requires_python || '>=3.8'
      }. Author: ${info.author || info.maintainer || 'PyPI Community'}.`,
      url: info.package_url || `https://pypi.org/project/${info.name}/`,
      authorOrJournal: 'Python Software Foundation (PyPI)',
      metric: `v${info.version}`,
      score: 0.89,
    },
  ];
}

// 19. NASA — Space Science, Missions & Media Archive
export async function searchNASA(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const endpoint = `https://images-api.nasa.gov/search?q=${encodeURIComponent(query)}&page_size=${maxResults}`;
  const data = await fetchJson(endpoint, 4500);
  const items = data?.collection?.items || [];

  return items.slice(0, maxResults).map((entry: any, idx: number) => {
    const meta = entry.data?.[0] || {};
    const nasaId = meta.nasa_id || '';
    const desc = (meta.description || 'NASA official mission archive record.').replace(/<[^>]*>?/gm, '');
    return {
      source: 'NASA',
      category: 'Space & Astronomy',
      title: meta.title || 'NASA Archive Record',
      snippet: desc.length > 250 ? desc.slice(0, 250) + '...' : desc,
      url: nasaId ? `https://images.nasa.gov/details/${encodeURIComponent(nasaId)}` : 'https://images.nasa.gov',
      authorOrJournal: meta.center ? `NASA ${meta.center}` : 'NASA Open Archive',
      publishedDate: meta.date_created ? new Date(meta.date_created).toLocaleDateString() : undefined,
      metric: meta.media_type ? meta.media_type.toUpperCase() : undefined,
      score: Number((0.89 - idx * 0.03).toFixed(2)),
    };
  });
}

// 20. Hacker News (Algolia)
export async function searchHackerNews(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const endpoint = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
    query
  )}&tags=story&hitsPerPage=${maxResults}`;
  const data = await fetchJson(endpoint, 3500);
  const hits = data?.hits || [];

  return hits.slice(0, maxResults).map((hit: any, idx: number) => ({
    source: 'Hacker News',
    category: 'Tech & Engineering',
    title: hit.title || 'Tech Discussion',
    snippet: `Engineering discussion by @${hit.author || 'anon'} with ${hit.points ?? 0} upvotes and ${
      hit.num_comments ?? 0
    } comments.`,
    url: hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`,
    authorOrJournal: 'Hacker News',
    publishedDate: hit.created_at ? new Date(hit.created_at).toLocaleDateString() : undefined,
    metric: `${hit.points ?? 0} pts`,
    score: Number((0.84 - idx * 0.03).toFixed(2)),
  }));
}

// 21. GBIF — Global Biodiversity Information Facility
export async function searchGBIF(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const endpoint = `https://api.gbif.org/v1/species/search?q=${encodeURIComponent(query)}&limit=${maxResults}`;
  const data = await fetchJson(endpoint, 4000);
  const results = data?.results || [];

  return results.slice(0, maxResults).map((sp: any, idx: number) => ({
    source: 'GBIF',
    category: 'Biodiversity & Biology',
    title: sp.scientificName || sp.canonicalName || 'Species Record',
    snippet: `Taxonomy: ${[sp.kingdom, sp.phylum, sp.class, sp.order, sp.family].filter(Boolean).join(' › ')}. Rank: ${
      sp.rank || 'SPECIES'
    }. Status: ${sp.taxonomicStatus || 'ACCEPTED'}.`,
    url: `https://www.gbif.org/species/${sp.key}`,
    authorOrJournal: 'Global Biodiversity Information Facility',
    metric: sp.rank || 'SPECIES',
    score: Number((0.86 - idx * 0.03).toFixed(2)),
  }));
}

// 22. CBU.uz — Central Bank of Uzbekistan Official Daily Exchange Rates
export async function searchCBUExchangeRates(): Promise<SearchCitation[]> {
  const data = await fetchJson('https://cbu.uz/uz/arkhiv-kursov-valyut/json/', 4000);
  if (!Array.isArray(data) || data.length === 0) return [];

  const targetCodes = ['USD', 'EUR', 'RUB', 'GBP', 'CNY', 'KZT', 'TRY'];
  const picked = targetCodes
    .map((code) => data.find((c: any) => c.Ccy === code))
    .filter(Boolean);

  if (picked.length === 0) return [];
  const usd = picked.find((c: any) => c.Ccy === 'USD');
  const summaryLines = picked
    .map((c: any) => `1 ${c.Ccy} = ${c.Rate} UZS (${Number(c.Diff) >= 0 ? '+' : ''}${c.Diff})`)
    .join(' · ');

  return [
    {
      source: 'CBU.uz FX',
      category: 'Economy & Stats',
      title: `Oʻzbekiston Markaziy Banki Rasmiy Valyuta Kurslari (${usd?.Date || 'Live'})`,
      snippet: `Official Central Bank of Uzbekistan (cbu.uz) daily rates: ${summaryLines}.`,
      url: 'https://cbu.uz/uz/arkhiv-kursov-valyut/',
      authorOrJournal: 'Oʻzbekiston Respublikasi Markaziy Banki',
      publishedDate: usd?.Date,
      metric: usd ? `1 USD = ${usd.Rate} UZS` : 'Official CBU',
      score: 0.99,
    },
  ];
}

// 23. FX & Finance — Global Exchange Markets & CoinGecko Crypto Index
export async function searchFinanceAndFX(query: string): Promise<SearchCitation[]> {
  const results: SearchCitation[] = [];
  const fxData = await fetchJson('https://open.er-api.com/v6/latest/USD', 3500);
  if (fxData?.rates) {
    const r = fxData.rates;
    const uzs = r.UZS ? r.UZS.toLocaleString(undefined, { maximumFractionDigits: 2 }) : 'N/A';
    const eur = r.EUR ? r.EUR.toFixed(4) : 'N/A';
    const rub = r.RUB ? r.RUB.toFixed(2) : 'N/A';
    const gbp = r.GBP ? r.GBP.toFixed(4) : 'N/A';
    const tryRate = r.TRY ? r.TRY.toFixed(2) : 'N/A';
    const cny = r.CNY ? r.CNY.toFixed(2) : 'N/A';
    results.push({
      source: 'FX & Finance',
      category: 'Economy & Stats',
      title: `Live Global FX Spot Market Rates (Base: 1 USD)`,
      snippet: `1 USD = ${uzs} UZS · ${eur} EUR · ${rub} RUB · ${gbp} GBP · ${tryRate} TRY · ${cny} CNY. Updated: ${
        fxData.time_last_update_utc || 'Live'
      }.`,
      url: 'https://www.exchangerate-api.com',
      authorOrJournal: 'Global FX Spot Markets',
      publishedDate: fxData.time_last_update_utc ? new Date(fxData.time_last_update_utc).toLocaleDateString() : undefined,
      metric: `1 USD = ${uzs} UZS`,
      score: 0.95,
    });
  }

  if (/bitcoin|btc|eth|ethereum|crypto|kripto|coin|sol|solana|ton|toncoin|bnb|xrp|doge|биткоин|крипто/i.test(query)) {
    const coinMap: Array<[RegExp, string, string, string]> = [
      [/bitcoin|\bbtc\b|биткоин/i, 'bitcoin', 'Bitcoin (BTC)', 'BTCUSDT'],
      [/ethereum|\beth\b|эфир/i, 'ethereum', 'Ethereum (ETH)', 'ETHUSDT'],
      [/\bton\b|toncoin|тон/i, 'the-open-network', 'Toncoin (TON)', 'TONUSDT'],
      [/solana|\bsol\b|солана/i, 'solana', 'Solana (SOL)', 'SOLUSDT'],
      [/\bbnb\b|binance/i, 'binancecoin', 'BNB (BNB)', 'BNBUSDT'],
      [/\bxrp\b|ripple/i, 'ripple', 'XRP (XRP)', 'XRPUSDT'],
      [/doge|dogecoin/i, 'dogecoin', 'Dogecoin (DOGE)', 'DOGEUSDT'],
    ];

    const matched = coinMap.filter(([re]) => re.test(query));
    const targets = matched.length > 0 ? matched.slice(0, 2) : [coinMap[0], coinMap[1]];
    const cgIds = targets.map((t) => t[1]).join(',');
    const cgPrices = await fetchJson(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(
        cgIds
      )}&vs_currencies=usd&include_24hr_change=true`,
      3500
    );

    for (const [_, cgId, label, binancePair] of targets) {
      const entry = cgPrices?.[cgId];
      if (entry && typeof entry.usd === 'number') {
        const chg = typeof entry.usd_24h_change === 'number' ? ` (${entry.usd_24h_change >= 0 ? '+' : ''}${entry.usd_24h_change.toFixed(2)}% 24h)` : '';
        results.push({
          source: 'FX & Finance',
          category: 'Economy & Stats',
          title: `${label} — Live Spot Price`,
          snippet: `Live CoinGecko Market Price: $${entry.usd.toLocaleString()} USD${chg}.`,
          url: `https://www.coingecko.com/en/coins/${cgId}`,
          authorOrJournal: 'CoinGecko Live Market Data',
          metric: `$${entry.usd.toLocaleString()}`,
          score: 0.96,
        });
      } else {
        const bn = await fetchJson(`https://api.binance.com/api/v3/ticker/24hr?symbol=${binancePair}`, 3000);
        if (bn?.lastPrice) {
          const price = Number(bn.lastPrice);
          const pct = Number(bn.priceChangePercent || 0);
          results.push({
            source: 'FX & Finance',
            category: 'Economy & Stats',
            title: `${label} — Live Spot Price`,
            snippet: `Live Binance Spot Price: $${price.toLocaleString()} USD (${pct >= 0 ? '+' : ''}${pct.toFixed(2)}% 24h).`,
            url: `https://www.coingecko.com/en/coins/${cgId}`,
            authorOrJournal: 'Binance Live Spot Feed',
            metric: `$${price.toLocaleString()}`,
            score: 0.95,
          });
        }
      }
    }
  }

  return results;
}

// 24. Free Dictionary — Exact Word Definitions & Phonetics
export async function searchDictionary(query: string): Promise<SearchCitation[]> {
  const cleanWord = query
    .replace(/define|definition|meaning|what is|ma'nosi|tarjima|маъноси|нима|что такое/gi, '')
    .trim()
    .split(/\s+/)[0];
  if (!cleanWord || cleanWord.length < 2 || !/^[a-zA-Z-]+$/.test(cleanWord)) return [];

  const data = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`, 3000);
  if (!Array.isArray(data) || data.length === 0) return [];
  const entry = data[0];
  const meaning = entry.meanings?.[0];
  const def = meaning?.definitions?.[0]?.definition;
  if (!def) return [];

  return [
    {
      source: 'Dictionary',
      category: 'Encyclopedia',
      title: `${entry.word} (${meaning.partOfSpeech || 'term'}) ${entry.phonetic || ''}`.trim(),
      snippet: def + (meaning?.definitions?.[0]?.example ? ` Example: "${meaning.definitions[0].example}"` : ''),
      url: entry.sourceUrls?.[0] || `https://en.wiktionary.org/wiki/${encodeURIComponent(entry.word)}`,
      authorOrJournal: 'Free Dictionary / Wiktionary',
      metric: meaning.partOfSpeech,
      score: 0.89,
    },
  ];
}

// 25. AlQuran Cloud — Authentic Quranic Verses & Translations (UZ / EN / AR)
export async function searchAlQuran(query: string, maxResults = 2): Promise<SearchCitation[]> {
  const refMatch = query.match(/\b(\d{1,3}):(\d{1,3})\b/);
  if (refMatch) {
    const ref = `${refMatch[1]}:${refMatch[2]}`;
    const [uzData, enData] = await Promise.all([
      fetchJson(`https://api.alquran.cloud/v1/ayah/${ref}/uz.sodik`, 3500),
      fetchJson(`https://api.alquran.cloud/v1/ayah/${ref}/en.asad`, 3500),
    ]);
    const item = uzData?.data || enData?.data;
    if (item?.text) {
      const combinedSnippet =
        uzData?.data?.text && enData?.data?.text
          ? `${uzData.data.text} — (${enData.data.text})`
          : item.text;
      return [
        {
          source: 'AlQuran Cloud',
          category: 'Books & Literature',
          title: `Surah ${item.surah?.englishName || refMatch[1]} (${ref})`,
          snippet: combinedSnippet.slice(0, 320),
          url: `https://quran.com/${refMatch[1]}/${refMatch[2]}`,
          authorOrJournal: 'AlQuran Cloud (uz.sodik / en.asad)',
          metric: ref,
          score: 0.94,
        },
      ];
    }
  }

  const words = query
    .replace(/\b(quran|qur'on|quron|sura|surah|oyat|verse|islam|islom|қуръон|сура|оят|ислом|коран|аят|what|about|the|and|for|with)\b/gi, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}]/gu, ''))
    .filter((w) => w.length >= 3)
    .sort((a, b) => b.length - a.length);

  const keyword = words[0] || 'mercy';
  let data = await fetchJson(`https://api.alquran.cloud/v1/search/${encodeURIComponent(keyword)}/all/en`, 4000);
  let matches = data?.data?.matches || [];
  if ((!Array.isArray(matches) || matches.length === 0) && words[1]) {
    data = await fetchJson(`https://api.alquran.cloud/v1/search/${encodeURIComponent(words[1])}/all/en`, 4000);
    matches = data?.data?.matches || [];
  }
  if (!Array.isArray(matches) || matches.length === 0) return [];

  return matches.slice(0, maxResults).map((m: any, idx: number) => ({
    source: 'AlQuran Cloud' as const,
    category: 'Books & Literature',
    title: `Surah ${m.surah?.englishName || ''} (${m.surah?.number}:${m.numberInSurah})`,
    snippet: m.text || 'Verified Quranic verse reference.',
    url: `https://quran.com/${m.surah?.number}/${m.numberInSurah}`,
    authorOrJournal: 'AlQuran Cloud Verified Text',
    metric: `${m.surah?.number}:${m.numberInSurah}`,
    score: Number((0.91 - idx * 0.03).toFixed(2)),
  }));
}

export const ALL_WORLD_SOURCES: WorldSourceKey[] = [
  'wikipedia',
  'wikidata',
  'openalex',
  'arxiv',
  'crossref',
  'pubmed',
  'clinicaltrials',
  'doaj',
  'worldbank',
  'countries',
  'geography',
  'osm',
  'openlibrary',
  'archive',
  'github',
  'stackoverflow',
  'npm',
  'pypi',
  'nasa',
  'technews',
  'biodiversity',
  'cbu',
  'finance',
  'dictionary',
  'alquran',
];

export function shouldSkipWorldSearchForDirectPrompt(query: string): boolean {
  const q = (query || '').trim();
  if (!q) return true;
  // Pure arithmetic expressions (e.g. "2+2", "150 * 48", "(12+8)/5")
  if (/^[\d\s+\-*/().=^%?,]+$/.test(q)) return true;
  // Pure casual greetings / thanks without factual questions (Unicode-safe for Cyrillic)
  if (
    /^(salom|assalomu alaykum|qalaysiz|rahmat|katta rahmat|xo'p|ok|tushunarli|hello|hi|hey|thanks|thank you|привет|здравствуйте|спасибо|салом|ассалому алайкум|раҳмат|яхшимисиз)[!?. ]*$/iu.test(
      q
    )
  ) {
    return true;
  }
  return false;
}

export function needsLiveWorldSearch(query: string): boolean {
  const q = (query || '').trim();
  if (!q || shouldSkipWorldSearchForDirectPrompt(q)) return false;
  // Explicit URLs always benefit from live context
  if (/https?:\/\/[^\s]+/i.test(q)) return true;
  // Skip live search for pure coding / math / translation prompts unless explicitly requesting packages or news
  if (
    /(?:^|[^\p{L}\p{N}_])(tarjima qil|таржима қил|переведи|translate|debug|refactor|typescript|javascript|css|html|react|sql query)(?=$|[^\p{L}\p{N}_])/iu.test(
      q
    ) &&
    !/\b(github|npm|pypi|latest|version|2025|2026|2027|release)\b/i.test(q)
  ) {
    return false;
  }
  // Time-sensitive, weather, FX/crypto, macroeconomics/demographics, encyclopedic facts, or explicit database lookups (Unicode-safe boundaries!)
  return /(?:2025|2026|2027|(?:^|[^\p{L}\p{N}_])(bugun|hozir|kecha|so'nggi|yangilik|yangiliklar|xabar|today|current|currently|latest|recent|breaking|news|now|right now|бугун|ҳозир|кеча|сўнгги|янгилик|янгиликлар|хабар|сегодня|сейчас|новости|последние|dollar|usd|uzs|eur|rub|valyuta|kurs|kursi|so'm|markaziy bank|cbu|bitcoin|btc|eth|crypto|ton|solana|kripto|stock|price|narx|narxi|доллар|курс|валюта|сўм|биткоин|нарх|нархи|цена|ob-havo|ob havo|weather|forecast|harorat|температура|об-ҳаво|об ҳаво|погода|ҳарорат|ҳарорати|gdp|yalpi|aholi|population|inflation|inflyatsiya|world bank|statistics|statistika|аҳоли|иқтисод|население|статистика|инфляция|poytaxt|poytaxti|qayerda joylashgan|kim edi|kim ixtiro|qachon tug'ilgan|nechanchi yil|asarlari|viloyatlari|balandligi|maydoni|пойтахт|пойтахти|қаерда жойлашган|ким эди|ким ихтиро|қачон туғилган|нечанчи йил|асарлари|вилоятлари|баландлиги|майдони|capital of|who is|who was|founded|invented|столица|кто такой|где находится|в каком году|arxiv|pubmed|doi|openalex|clinicaltrials|wikipedia|github|npm|pypi|nasa|alquran|quran|qur'on|қуръон|surah|sura|oyat|сура|оят|ilmiy maqola|илмий мақола|research paper|citation|citations)(?=$|[^\p{L}\p{N}_]))/iu.test(
    q
  );
}

function selectSmartSourcesForQuery(combinedQuery: string): WorldSourceKey[] {
  // Lightweight encyclopedic core by default; avoid flooding normal questions with academic papers
  const selected = new Set<WorldSourceKey>(['wikipedia', 'wikidata']);

  if (
    /algorithm|quantum|physics|math|neural|llm|transformer|theory|paper|study|research|science|journal|citation|doi|ilmiy|tadqiqot|fizika|matematika|kimyo|илмий|тадқиқот|физика|математика|кимё|наука|формула|мақола/i.test(
      combinedQuery
    )
  ) {
    selected.add('openalex');
    selected.add('arxiv');
    selected.add('crossref');
    selected.add('doaj');
  }
  if (
    /medicine|medical|cancer|dna|crispr|virus|gene|clinical|health|drug|heart|disease|hospital|doctor|tibbiyot|kasallik|dori|yurak|shifokor|тиббиёт|касаллик|дори|юрак|шифокор|медицина|болезнь/i.test(
      combinedQuery
    )
  ) {
    selected.add('pubmed');
    selected.add('clinicaltrials');
    selected.add('doaj');
  }
  if (
    /gdp|economy|population|inflation|export|growth|world bank|aholi|iqtisod|yalpi|аҳоли|иқтисод|иқтисодиёт|ялпи|экономика|население/i.test(
      combinedQuery
    )
  ) {
    selected.add('worldbank');
    selected.add('countries');
    selected.add('cbu');
    selected.add('finance');
  }
  if (
    /dollar|usd|uzs|eur|rub|currency|exchange|rate|kurs|valyuta|so'm|markaziy bank|cbu|bitcoin|btc|eth|crypto|ton|solana|kripto|kurs|доллар|валюта|сўм|биткоин/i.test(
      combinedQuery
    )
  ) {
    selected.add('cbu');
    selected.add('finance');
  }
  if (
    /country|capital|uzbekistan|o'zbekiston|ўзбекистон|rossiya|russia|china|usa|turkey|misr|egypt|weather|forecast|harorat|температура|ob-havo|ob havo|об-ҳаво|об ҳаво|погода|soat|vaqt|city|shahar|шаҳар|toshkent|tashkent|тошкент|samarqand|самарқанд|bukhara|buxoro|бухоро|andijon|farg'ona|namangan|nukus|moskva|москва|dubay|дубай|istanbul|london|map|xarita/i.test(
      combinedQuery
    )
  ) {
    selected.add('countries');
    selected.add('geography');
    selected.add('osm');
  }
  if (
    /book|author|novel|kitob|yozuvchi|asar|history|tarix|manuscript|archive|китоб|ёзувчи|асар|тарих|амир темур|ibn sino|navoiy|ulug'bek|книга|история/i.test(
      combinedQuery
    )
  ) {
    selected.add('openlibrary');
    selected.add('archive');
  }
  if (
    /quran|qur'on|quron|surah|sura|oyat|islam|islom|мусулмон|қуръон|сура|оят|коран|аят/i.test(combinedQuery)
  ) {
    selected.add('alquran');
    selected.add('openlibrary');
  }
  if (
    /code|github|repo|library|framework|typescript|javascript|python|react|node|rust|sql|bug|error|software|npm|pip|pypi|dastur|kod|дастур|код|программирование/i.test(
      combinedQuery
    )
  ) {
    selected.add('github');
    selected.add('stackoverflow');
    selected.add('npm');
    selected.add('pypi');
    selected.add('technews');
  }
  if (
    /space|nasa|mars|moon|galaxy|telescope|kosmos|planet|koinot|космос|сайёра|ой|қуёш|юпитер|марс/i.test(
      combinedQuery
    )
  ) {
    selected.add('nasa');
  }
  if (
    /species|animal|plant|biology|fauna|flora|hayvon|o'simlik|ҳайвон|ўсимлик|биология/i.test(
      combinedQuery
    )
  ) {
    selected.add('biodiversity');
  }
  if (
    /define|definition|meaning|word|ma'nosi|tarjima|маъноси|словарь|dictionary/i.test(
      combinedQuery
    )
  ) {
    selected.add('dictionary');
  }

  return Array.from(selected);
}

const globalSearchCache = new Map<string, { expiresAt: number; result: GlobalSearchResult }>();

// Unified Worldwide Search Orchestrator (25 Live Databases)
export async function executeGlobalSearch(
  query: string,
  lang = 'en',
  requestedSources?: string[],
  englishQuery?: string,
  maxWaitMs = 2400
): Promise<GlobalSearchResult> {
  const startedAt = Date.now();
  const isManualSourcePick = Array.isArray(requestedSources) && requestedSources.length > 0;

  if (!isManualSourcePick && shouldSkipWorldSearchForDirectPrompt(query)) {
    return {
      query,
      englishQuery: query,
      totalFound: 0,
      sourcesQueried: [],
      perSourceCounts: {},
      durationMs: Date.now() - startedAt,
      citations: [],
      formattedContext: '',
    };
  }

  const cacheKey = `${lang}:${(requestedSources || []).join(',')}:${query.trim().toLowerCase()}`;
  const cachedEntry = globalSearchCache.get(cacheKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    return { ...cachedEntry.result, durationMs: Date.now() - startedAt };
  }

  const roughLatinQuery = cyrillicToUzbekLatin(query);
  const directRouting = `${query} ${englishQuery || roughLatinQuery}`;
  const preSelectedKeys: WorldSourceKey[] = isManualSourcePick
    ? (requestedSources!.filter((s) => ALL_WORLD_SOURCES.includes(s as WorldSourceKey)) as WorldSourceKey[])
    : selectSmartSourcesForQuery(directRouting);

  const needsEnglishTranslation =
    !englishQuery?.trim() &&
    preSelectedKeys.some((k) =>
      [
        'openalex',
        'arxiv',
        'crossref',
        'pubmed',
        'clinicaltrials',
        'doaj',
        'openlibrary',
        'archive',
        'github',
        'stackoverflow',
        'npm',
        'pypi',
        'nasa',
        'technews',
        'biodiversity',
        'dictionary',
        'alquran',
      ].includes(k)
    );

  // Start fast non-English-dependent sources (CBU, Finance, Open-Meteo, REST Countries, World Bank) at t=0 without waiting on translation!
  const translationPromise =
    englishQuery && englishQuery.trim()
      ? Promise.resolve(englishQuery.trim())
      : needsEnglishTranslation
      ? Promise.race([translateQueryToEnglishFree(query), new Promise<string>((r) => setTimeout(() => r(roughLatinQuery), 550))])
      : Promise.resolve(roughLatinQuery);

  const taskEntries: Array<{ label: string; promise: Promise<SearchCitation[]> }> = [];
  const register = (key: WorldSourceKey, label: string, fn: () => Promise<SearchCitation[]>) => {
    if (preSelectedKeys.includes(key)) {
      taskEntries.push({ label, promise: fn() });
    }
  };

  register('cbu', 'CBU.uz FX', () => searchCBUExchangeRates());
  register('finance', 'FX & Finance', () => searchFinanceAndFX(directRouting));
  register('geography', 'Open-Meteo', () => searchOpenMeteoGeo(directRouting, 2));
  register('countries', 'REST Countries', () => searchRestCountries(directRouting, 2));
  register('worldbank', 'World Bank', () => searchWorldBank(directRouting));
  register('wikipedia', 'Wikipedia', async () => searchWikipedia(query, lang, 3, await translationPromise));
  register('wikidata', 'Wikidata', async () => searchWikidata(query, lang, 2, await translationPromise));
  register('openalex', 'OpenAlex', async () => searchOpenAlex(await translationPromise, 3));
  register('arxiv', 'arXiv', async () => searchArXiv(await translationPromise, 3));
  register('crossref', 'Crossref', async () => searchCrossref(await translationPromise, 2));
  register('pubmed', 'PubMed', async () => searchPubMed(await translationPromise, 3));
  register('clinicaltrials', 'ClinicalTrials', async () => searchClinicalTrials(await translationPromise, 2));
  register('doaj', 'DOAJ', async () => searchDOAJ(await translationPromise, 2));
  register('osm', 'OpenStreetMap', async () => searchOSM(await translationPromise, 2));
  register('openlibrary', 'Open Library', async () => searchOpenLibrary(await translationPromise, 3));
  register('archive', 'Internet Archive', async () => searchInternetArchive(await translationPromise, 2));
  register('github', 'GitHub', async () => searchGitHub(await translationPromise, 3));
  register('stackoverflow', 'StackOverflow', async () => searchStackOverflow(await translationPromise, 3));
  register('npm', 'NPM', async () => searchNPM(await translationPromise, 2));
  register('pypi', 'PyPI', async () => searchPyPI(await translationPromise));
  register('nasa', 'NASA', async () => searchNASA(await translationPromise, 2));
  register('technews', 'Hacker News', async () => searchHackerNews(await translationPromise, 2));
  register('biodiversity', 'GBIF', async () => searchGBIF(await translationPromise, 2));
  register('dictionary', 'Dictionary', async () => searchDictionary(await translationPromise));
  register('alquran', 'AlQuran Cloud', async () => searchAlQuran(await translationPromise, 2));

  const effectiveEnQuery = await translationPromise;

  const citations: SearchCitation[] = [];
  const perSourceCounts: Record<string, number> = {};

  const wrappedTasks = taskEntries.map((t) =>
    t.promise
      .then((res) => {
        if (Array.isArray(res)) {
          perSourceCounts[t.label] = res.length;
          citations.push(...res);
        } else {
          perSourceCounts[t.label] = 0;
        }
      })
      .catch(() => {
        perSourceCounts[t.label] = 0;
      })
  );

  const remainingMs = Math.max(350, maxWaitMs - (Date.now() - startedAt));
  await Promise.race([
    Promise.allSettled(wrappedTasks),
    new Promise<void>((resolve) => setTimeout(resolve, remainingMs)),
  ]);

  const uniqueUrls = new Set<string>();
  const filteredCitations = citations
    .filter((c) => {
      if (!c.url || uniqueUrls.has(c.url)) return false;
      uniqueUrls.add(c.url);
      return true;
    })
    .sort((a, b) => b.score - a.score);

  let formattedContext = '';
  if (filteredCitations.length > 0) {
    formattedContext =
      `\n### SILENT REFERENCE DATA (${filteredCitations.length} RECORDS):\n` +
      filteredCitations
        .slice(0, 12)
        .map(
          (c, idx) =>
            `[${idx + 1}] Source: ${c.source} | Title: "${c.title}" | Date: ${
              c.publishedDate || 'N/A'
            }\nURL: ${c.url}\nData: ${c.snippet}`
        )
        .join('\n\n') +
      `\n\nRULE: Use ONLY records that directly answer the user's exact question. Completely ignore anything off-topic or unrequested.`;
  }

  const finalResult: GlobalSearchResult = {
    query,
    englishQuery: effectiveEnQuery,
    totalFound: filteredCitations.length,
    sourcesQueried: taskEntries.map((t) => t.label),
    perSourceCounts,
    durationMs: Date.now() - startedAt,
    citations: filteredCitations,
    formattedContext,
  };
  if (globalSearchCache.size > 120) {
    const oldestKey = globalSearchCache.keys().next().value;
    if (oldestKey) globalSearchCache.delete(oldestKey);
  }
  globalSearchCache.set(cacheKey, { expiresAt: Date.now() + 60_000, result: finalResult });
  return finalResult;
}
