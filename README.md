# RuTracker Hybrid EN

A userscript that translates [RuTracker](https://rutracker.org) (`rutracker.org`, `rutracker.net`, `rutracker.nl`) from Russian to English: the homepage category tree, forum pages, torrent pages, tracker search, user profiles, groups, private messages, torrent descriptions, forum posts, and dynamically loaded spoilers.

Forked from [L-at-nnes/rutracker-traduction](https://github.com/L-at-nnes/rutracker-traduction). Unlike the upstream static-dictionary approach, this fork pairs a curated offline UI dictionary with a cached real-time fallback so new categories, posts, and dynamic elements are never left in Russian. Usernames and pure-English titles are left alone.

## What it translates

- **Homepage (`index.php`)** — the full forum category tree (including seasonal sections), sidebar boxes, news, footer
- **Tracker (`tracker.php`)** — the "Go to category" tree, sort/filter options, results table
- **Torrent pages (`viewtopic.php`)** — stats banner, download/magnet buttons, release template fields (`Release year`, `Genre`, `System requirements`, `Crack`, etc.), descriptions, comments, spoilers, and AJAX file lists
- **Forum pages (`viewforum.php`)** — subforum names and descriptions, table headers, topic titles
- **Profiles (`profile.php`)** — role, rank, stats, contacts, profile edit form, country list
- **Forum search and wishlist (`search.php`)** — search form, "Future downloads" list
- **Private messages (`privmsg.php`) and editor (`posting.php`)** — folders, compose form, formatting toolbar
- **Groups (`groupcp.php`)** — group names
- Dates (`23-Сен` → `23-Sep`) and relative durations (`1 год 2 месяца` → `1 year 2 months`)

## Install

1. Install a userscript manager — [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/) both work.
2. Click **[rutracker-en.user.js](https://raw.githubusercontent.com/shvkri/rutracker_translation/main/rutracker-en.user.js)** — your userscript manager should pick it up and prompt you to install it.
3. Disable your browser's built-in translator on RuTracker (e.g., in Firefox: click the translate icon in the address bar → **Never translate this site**) so it doesn't conflict with the script.

The script auto-updates from this same URL, so once installed you'll get new translations and fixes without reinstalling.

## How it works

The script runs at `document-start` and translates text nodes as the page streams in, using two stages:

1. **Offline dictionary & rules (0 ms)** — `UI_DICT` handles core navigation, tracker controls, torrent jargon, and common release template headers with consistent capitalization. Extra regex rules cover Russian month abbreviations, relative durations, and count prefixes like `Search results: 500`.
2. **Prioritized real-time fallback with caching** — anything still containing Cyrillic is batch-translated via Google Translate's `gtx` endpoint (no API key required). Visible UI and search results translate first; off-screen category dropdowns run in the background, and long forum posts translate lazily as you scroll (`IntersectionObserver`).

Strings up to 400 characters (categories, subforums, labels) are saved in `localStorage` (capped at 8,000 entries, ~1–2 MB max) so repeat page loads and browser restarts render in English immediately without extra requests. Longer posts stay in memory for the current tab only.

A small floating control in the bottom-right corner lets you toggle between English and original Russian (UK / Russia flags) without reloading, or clear the saved cache (hover the trash icon to see the current entry count).

## Configuration

Toggle behavior in the `CONFIG` block near the top of `rutracker-en.user.js`:

- `translatePosts` (`true`) — translate torrent descriptions, comments, and spoilers
- `translateTitles` (`true`) — translate Russian parts of topic/torrent titles (pure English titles stay untouched)
- `translateUsernames` (`false`) — leave Russian usernames untranslated

## Found something wrong or missing?

Curated UI labels live in `UI_DICT` at the top of the script, while everything else falls back to machine translation.

- Open an issue if a UI label reads awkwardly, breaks capitalization, or gets mistranslated by the fallback.
- Better yet, open a pull request — `UI_DICT` is a plain JS object, so adding or fixing an entry overrides the fallback everywhere immediately.

If this is useful to you, a star helps other people find it.
