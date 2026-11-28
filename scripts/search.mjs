import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { DEFAULT_STATE, filterResources, prepareCatalog } from '../site/catalog.js';

const help = [
  'Search the bundled Dev Resource Explorer catalog without network access.',
  'Usage: node scripts/search.mjs [query] [options]',
  '  --category, --platform, --language, --collection   Exact catalog labels',
  '  --sort featured|name|recent                       Default: featured',
  '  --limit <1-100>                                   Default: 20',
  '  --offset <non-negative integer>                   Default: 0',
  '  --help, -h                                       Show this help',
].join('\n');

function options(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, strict: true,
    options: {
      category: { type: 'string' }, platform: { type: 'string' },
      language: { type: 'string' }, collection: { type: 'string' },
      sort: { type: 'string' }, limit: { type: 'string' }, offset: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  const { help, limit = '20', offset = '0', sort = DEFAULT_STATE.sort, ...filters } = values;
  if (!['featured', 'name', 'recent'].includes(sort)) throw new Error('Choose featured, name, or recent for --sort.');
  if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100) throw new Error('--limit must be an integer from 1 to 100.');
  if (!/^\d+$/.test(offset) || !Number.isSafeInteger(Number(offset))) throw new Error('--offset must be a non-negative safe integer.');
  return { help, limit: Number(limit), offset: Number(offset), state: { ...DEFAULT_STATE, ...filters, sort, q: positionals.join(' ') } };
}

async function main() {
  let request;
  try {
    request = options(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${error.message} Run with --help for options.`);
    return 2;
  }
  if (request.help) {
    console.log(help);
    return 0;
  }
  try {
    const load = async name => JSON.parse(await readFile(new URL(`../site/data/${name}.json`, import.meta.url), 'utf8'));
    const [raw, catalog] = await Promise.all([load('resources'), load('meta')]);
    const { limit, offset, state } = request;
    const matches = filterResources(prepareCatalog(raw), state);
    const results = matches.slice(offset, offset + limit).map(({ searchText: _searchText, ...item }) => item);
    console.log(JSON.stringify({
      version: 1, catalog, query: state.q, total: matches.length, offset, limit,
      nextOffset: offset + results.length < matches.length ? offset + results.length : null,
      results,
    }));
    return 0;
  } catch (error) {
    console.error(`Catalog unavailable: ${error.message}`);
    return 1;
  }
}

process.exitCode = await main();
