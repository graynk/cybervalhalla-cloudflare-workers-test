export interface Embed {
	type: 'youtube';
	link: string;
}

export interface Post {
	id: string;
	text: string;
	image: string | null;
	embed: Embed | null;
	date: number;
}
