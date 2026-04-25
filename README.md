# LeetCode DSA Mentor

LeetCode DSA Mentor is a Chrome Manifest V3 extension that helps you use ChatGPT as a guided DSA mentor instead of a direct solution generator.

When you open a LeetCode problem page, the extension extracts the visible problem details, combines them with a strict mentor prompt, copies the final prompt to your clipboard, and opens ChatGPT.

## What it does

- Detects LeetCode problem pages at `https://leetcode.com/problems/*`.
- Extracts the problem title, difficulty, statement, examples, and constraints when available.
- Copies a guided mentor prompt to your clipboard.
- Opens `https://chatgpt.com/` in a new tab.
- Falls back to showing the generated prompt in a textarea if clipboard access fails.

## What it does not do

- It does not use the OpenAI API.
- It does not create or use any backend.
- It does not ask for or store an API key.
- It does not auto-submit anything into ChatGPT.
- It does not manipulate ChatGPT pages.
- It does not scrape or send problem data to any third-party server.
- It does not collect analytics.
- It does not store problem text permanently.

## Installation

1. Open Chrome and go to `chrome://extensions`.
2. Enable Developer Mode.
3. Click **Load unpacked**.
4. Select this extension folder.

## Usage

1. Open any LeetCode problem page.
2. Click the LeetCode DSA Mentor extension icon.
3. Confirm the detected title and difficulty.
4. Click **Copy Prompt & Open ChatGPT**.
5. Paste the copied prompt into ChatGPT to begin.

You can also click **Copy Prompt Only** if you do not want the extension to open ChatGPT.

## Troubleshooting

- Refresh the LeetCode problem page and try again.
- Make sure the URL matches `https://leetcode.com/problems/*`.
- If the title, difficulty, or statement is missing, LeetCode may have changed its DOM and the selectors in `content.js` may need updates.
- If clipboard copying fails, use the textarea fallback shown in the popup.

## Privacy

All extraction happens locally in your browser. The extension only copies text to your clipboard and opens ChatGPT. It does not send the problem text anywhere.

## Known limitations

LeetCode changes its page markup over time. The extension uses several fallback selectors and visible-text heuristics, but selector updates may be needed if LeetCode changes the problem page structure significantly.
