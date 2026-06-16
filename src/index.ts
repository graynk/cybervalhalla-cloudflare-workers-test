import type { Post } from './types';
import { fetchTelegramWeb } from './telegram';
import { fetchRss } from './rss';

const POSTS_LIMIT = 5;

function parseNumber(value: string | null, fallback: number): number {
	const number = Number(value);

	return Number.isFinite(number) ? number : fallback;
}

async function getPosts(channel: string): Promise<Post[]> {
	const errors: Record<string, string> = {};

	for (const source of [
		['telegram', fetchTelegramWeb],
		['rss', fetchRss],
	] as const) {
		const [name, fetcher] = source;

		try {
			const posts = await fetcher(channel);

			if (posts.length) {
				return posts;
			}

			errors[name] = 'No posts';
		} catch (error) {
			errors[name] = error instanceof Error ? error.message : 'Unknown error';
		}
	}

	throw new Error(JSON.stringify(errors));
}

async function withCache(request: Request, ctx: ExecutionContext, handler: () => Promise<Response>) {
	const key = new Request(request.url);
	const cache = caches.default;

	const hit = await cache.match(key);

	if (hit) {
		return hit;
	}

	const response = await handler();

	ctx.waitUntil(cache.put(key, response.clone()));

	return response;
}

export default {
	async fetch(req, env, ctx) {
		const url = new URL(req.url);

		if (url.pathname !== '/api') {
			return Response.json({ error: 'Not Found' }, { status: 404 });
		}

		const { searchParams } = url;

		const channel = searchParams.get('channel') ?? 'cybervalhalla';

		const limit = parseNumber(searchParams.get('limit'), POSTS_LIMIT);

		const offset = parseNumber(searchParams.get('offset'), 0);

		return withCache(req, ctx, async () => {
			const posts = await getPosts(channel);

			return Response.json(posts.slice(offset, offset + limit), {
				headers: {
					'Cache-Control': 's-maxage=600, stale-while-revalidate',
				},
			});
		});
	},
} satisfies ExportedHandler<Env>;
