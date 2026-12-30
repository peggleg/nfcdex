// WebMCP tools for in-browser AI agents. Read-only and fully static: data comes
// from the same public JSON API the mobile app will use. Nothing runs unless a
// WebMCP-capable browser exposes a tool registry.

interface ApiDino {
  slug: string;
  section: string;
  name: string;
  scientificName: string;
  group: string;
  isDinosaur: boolean;
  period: string;
  era: string;
  lived: string;
  diet: string;
  dietNote: string | null;
  length: string;
  weight: string;
  where: string;
  intro: string;
  wowFacts: { emoji: string; title: string; text: string }[];
  sizeCompare: string;
  url: string;
  sources: { label: string; url: string }[];
}

interface AgentTool {
  name: string;
  naturalLanguageProperties: {
    title: string;
    description: string;
    inputSchema: Record<string, unknown>;
    outputSchema: Record<string, unknown>;
    annotations?: { effectHint?: 'none' | 'consequential'; outputTrustHint?: 'trusted' | 'untrusted' };
  };
  execute: (input: Record<string, unknown>, options?: { signal?: AbortSignal }) => unknown | Promise<unknown>;
}

const origin = 'https://nfcdex.com';
let dinosPromise: Promise<ApiDino[]> | null = null;

function loadDinos(): Promise<ApiDino[]> {
  if (!dinosPromise) {
    dinosPromise = fetch('/api/dinos.json')
      .then((res) => {
        if (!res.ok) throw new Error(`NFCdex API returned ${res.status}`);
        return res.json() as Promise<{ dinos: ApiDino[] }>;
      })
      .then((data) => data.dinos)
      .catch((err) => {
        dinosPromise = null;
        throw err;
      });
  }
  return dinosPromise;
}

function trialAnnotations(annotations: AgentTool['naturalLanguageProperties']['annotations']) {
  if (!annotations) return undefined;
  return {
    readOnlyHint: annotations.effectHint === 'none',
    consequentialHint: annotations.effectHint === 'consequential',
    ...(annotations.outputTrustHint === 'untrusted' ? { untrustedContentHint: true } : {}),
  };
}

async function registerAgentTool(tool: AgentTool): Promise<boolean> {
  const w = window as unknown as { toolManager?: { registerTool?: (t: AgentTool) => Promise<unknown> } };
  const d = document as unknown as { modelContext?: { registerTool?: (t: unknown, options?: unknown) => Promise<unknown> } };
  const n = navigator as unknown as { modelContext?: { registerTool?: (t: unknown, options?: unknown) => Promise<unknown> } };

  if (w.toolManager?.registerTool) {
    try {
      await w.toolManager.registerTool(tool);
      return true;
    } catch {
      // Fall through to the trial API if a browser exposes both.
    }
  }

  const registry = d.modelContext ?? n.modelContext;
  if (registry?.registerTool) {
    const nl = tool.naturalLanguageProperties;
    try {
      await registry.registerTool(
        {
          name: tool.name,
          title: nl.title,
          description: nl.description,
          inputSchema: nl.inputSchema,
          outputSchema: nl.outputSchema,
          annotations: trialAnnotations(nl.annotations),
          execute: tool.execute,
        },
        {},
      );
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

const searchTool: AgentTool = {
  name: 'search_dinosaurs',
  naturalLanguageProperties: {
    title: 'Search NFCdex dinosaurs',
    description:
      'Search the NFCdex collection of 35 prehistoric animals by name, diet or time period. Returns matching entries with core facts and links to their full pages.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Part of a common or scientific name, such as "rex", "raptor" or "ceratops".' },
        diet: { type: 'string', enum: ['Meat-eater', 'Plant-eater', 'Omnivore'], description: 'Only return animals with this diet.' },
        era: {
          type: 'string',
          enum: ['triassic', 'jurassic', 'cretaceous', 'other'],
          description: 'Only return animals from this time group. Use "other" for animals from before the Triassic or after the Cretaceous.',
        },
      },
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: {
        count: { type: 'integer' },
        results: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              slug: { type: 'string' },
              name: { type: 'string' },
              scientificName: { type: 'string' },
              period: { type: 'string' },
              diet: { type: 'string' },
              length: { type: 'string' },
              weight: { type: 'string' },
              url: { type: 'string' },
              markdownUrl: { type: 'string' },
            },
            required: ['slug', 'name', 'scientificName', 'period', 'diet', 'length', 'weight', 'url', 'markdownUrl'],
          },
        },
      },
      required: ['count', 'results'],
    },
    annotations: { effectHint: 'none' },
  },
  async execute(input = {}) {
    const query = String(input.query ?? '').trim().toLowerCase();
    const diet = typeof input.diet === 'string' ? input.diet : '';
    const era = typeof input.era === 'string' ? input.era : '';
    const dinos = await loadDinos();
    const results = dinos
      .filter((d) => {
        if (query) {
          const haystack = `${d.name} ${d.scientificName} ${d.slug}`.toLowerCase();
          if (!haystack.includes(query)) return false;
        }
        if (diet && d.diet !== diet) return false;
        if (era) {
          const group = ['triassic', 'jurassic', 'cretaceous'].includes(d.era) ? d.era : 'other';
          if (group !== era) return false;
        }
        return true;
      })
      .map((d) => ({
        slug: d.slug,
        name: d.name,
        scientificName: d.scientificName,
        period: d.period,
        diet: d.diet,
        length: d.length,
        weight: d.weight,
        url: d.url,
        markdownUrl: `${origin}/${d.section}/${d.slug}.md`,
      }));
    return { count: results.length, results };
  },
};

const getTool: AgentTool = {
  name: 'get_dinosaur',
  naturalLanguageProperties: {
    title: 'Get an NFCdex dinosaur',
    description:
      'Get the full kid-friendly facts for one NFCdex prehistoric animal from its slug: quick facts, wow facts, size comparison, sources and links to the human and Markdown pages.',
    inputSchema: {
      type: 'object',
      properties: {
        slug: {
          type: 'string',
          description: 'Kebab-case identifier from the NFCdex collection, such as "t-rex" or "velociraptor".',
        },
      },
      required: ['slug'],
      additionalProperties: false,
    },
    outputSchema: {
      type: 'object',
      properties: {
        slug: { type: 'string' },
        name: { type: 'string' },
        scientificName: { type: 'string' },
        group: { type: 'string' },
        isDinosaur: { type: 'boolean' },
        period: { type: 'string' },
        lived: { type: 'string' },
        diet: { type: 'string' },
        dietNote: { type: ['string', 'null'] },
        length: { type: 'string' },
        weight: { type: 'string' },
        where: { type: 'string' },
        intro: { type: 'string' },
        wowFacts: {
          type: 'array',
          items: {
            type: 'object',
            properties: { emoji: { type: 'string' }, title: { type: 'string' }, text: { type: 'string' } },
            required: ['emoji', 'title', 'text'],
          },
        },
        sizeCompare: { type: 'string' },
        url: { type: 'string' },
        markdownUrl: { type: 'string' },
        sources: {
          type: 'array',
          items: {
            type: 'object',
            properties: { label: { type: 'string' }, url: { type: 'string' } },
            required: ['label', 'url'],
          },
        },
      },
      required: ['slug', 'name', 'scientificName', 'intro', 'wowFacts', 'url', 'markdownUrl', 'sources'],
    },
    annotations: { effectHint: 'none' },
  },
  async execute(input = {}) {
    const slug = String(input.slug ?? '').trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error('slug must be lowercase kebab-case, for example "t-rex".');
    }
    const res = await fetch(`/api/dinos/${slug}.json`);
    if (res.status === 404) throw new Error(`No NFCdex entry found for "${slug}".`);
    if (!res.ok) throw new Error(`NFCdex API returned ${res.status}.`);
    const d = (await res.json()) as ApiDino & { markdownUrl?: string };
    return {
      slug: d.slug,
      name: d.name,
      scientificName: d.scientificName,
      group: d.group,
      isDinosaur: d.isDinosaur,
      period: d.period,
      lived: d.lived,
      diet: d.diet,
      dietNote: d.dietNote,
      length: d.length,
      weight: d.weight,
      where: d.where,
      intro: d.intro,
      wowFacts: d.wowFacts,
      sizeCompare: d.sizeCompare,
      url: d.url,
      markdownUrl: `${origin}/${d.section}/${d.slug}.md`,
      sources: d.sources,
    };
  },
};

const hasWebMcp =
  typeof window !== 'undefined' &&
  typeof document !== 'undefined' &&
  (('toolManager' in window) || ('modelContext' in document) || ('modelContext' in navigator));

if (hasWebMcp) {
  void registerAgentTool(searchTool);
  void registerAgentTool(getTool);
}

export { registerAgentTool, searchTool, getTool };
