import musicFiles from '../../../assets/audio/music/playlist.js';

export const MUSIC_TRACKS = musicFiles.map(file => new URL(`../../../assets/audio/music/${encodeURIComponent(file)}`, import.meta.url).href);
export const effectUrl = path => new URL(`../../../assets/audio/sfx/${path}`, import.meta.url);
