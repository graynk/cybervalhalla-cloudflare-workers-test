import * as cheerio from 'cheerio';
import type { Post } from './types';

import { defaultHeaders, extractYoutubeEmbed, fetchWithTimeout, parseUnixDate, sanitizeContent } from './utils';

export async function fetchRss(channel: string): Promise<Post[]> {
	const url = `https://rsshub.rssforever.com/telegram/channel/${channel}?fulltext=1`;

	const response = await fetchWithTimeout(url, {
		headers: defaultHeaders,
	});

	if (!response.ok) {
		throw new Error(`RSS status ${response.status}`);
	}

	const $ = cheerio.load(await response.text(), { xmlMode: true });

	const posts: Post[] = [];

	$('item').each((index, element) => {
		const item = $(element);

		const description = item.find('description').text();

		const content = cheerio.load(description, undefined, false);

		const image = content('img').first().attr('src') ?? null;

		content('img').remove();

		posts.push({
			id: item.find('link').text().split('/').pop() ?? String(index),

			text: sanitizeContent(content.html()),

			image,

			embed: extractYoutubeEmbed(description),

			date: parseUnixDate(item.find('pubDate').text()),
		});
	});

	if (posts.length === 0) {
		throw new Error('RSS returned no items');
	}

	return posts.sort((a, b) => b.date - a.date);
}
