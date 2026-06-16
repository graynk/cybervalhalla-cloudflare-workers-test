import * as cheerio from 'cheerio';
import type { Post } from './types';
import { defaultHeaders, extractYoutubeEmbed, fetchWithTimeout, parseUnixDate, sanitizeContent } from './utils';

function extractImage(style?: string): string | null {
	if (!style) return null;

	return style.match(/url\(['"]?(.+?)['"]?\)/)?.[1] ?? null;
}

export async function fetchTelegramWeb(channel: string): Promise<Post[]> {
	const response = await fetchWithTimeout(`https://t.me/s/${channel}`, {
		headers: defaultHeaders,
	});

	if (!response.ok) {
		throw new Error(`Telegram status ${response.status}`);
	}

	const $ = cheerio.load(await response.text());

	const posts: Post[] = [];

	$('.tgme_widget_message').each((index, element) => {
		const node = $(element);

		const html = node.find('.tgme_widget_message_text').html();

		const image = extractImage(node.find('.tgme_widget_message_photo_wrap').attr('style'));

		if (!html && !image) {
			return;
		}

		posts.push({
			id: node.attr('data-post')?.split('/').pop() ?? String(index),

			text: sanitizeContent(html),

			image,

			embed: extractYoutubeEmbed(html),

			date: parseUnixDate(node.find('time').attr('datetime')),
		});
	});

	return posts.sort((a, b) => b.date - a.date);
}
