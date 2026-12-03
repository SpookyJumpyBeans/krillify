# Krillify privacy policy

Last updated: December 2, 2026

Krillify is an unofficial browser extension for Krillion's games (Puffer Party, the Daily Dive, Unlimited and the themed packs). It is not affiliated with or endorsed by Krillion. This policy covers the version published on the Chrome Web Store.

## What Krillify stores

Everything Krillify keeps stays in your browser's extension storage on your device. It is not synced and is not sent to the developer.

- Your settings: whether suggestions are on, how many cards to show, typing options, which AI to use, its model name, and your OpenAI or Claude API key or local server address if you add one.
- The Daily Dive answer history, and the in-browser AI model's files if you download one.
- An answer cache: answer lists for prompts you have seen, so they load instantly next time.
- Used answers: the answers already played in each recent game, so they aren't suggested again in that game.
- Game results: answers the game accepted or rejected for each prompt, with the rarity tier the game showed. These rank future suggestions.

You can clear used answers in Settings. Removing the extension deletes all of it.

## What Krillify reads on Krillion

On krillion.io, Krillify reads the current category, the answers the game accepts or rejects, their rarity tiers, the text in your own answer box, and, in solo modes, the answer sheet the game shows after you play. It reads the game's own updates without changing them and never sends game actions. To tell which accepted answers are yours, it compares players' typing previews with your answer box inside the page; player identifiers are never stored or sent anywhere. Krillify does not read or store chat, player names, cookies, or account details.

## What Krillify sends, and to whom

- The AI you choose, and only for categories the built-in banks don't cover. Krillify sends it the category text, answers to avoid, and answers the game accepted or rejected for that category, plus your API key for OpenAI or Claude. It never sends chat, player names, or anything about you beyond your key. OpenAI requests set `store: false`. OpenAI's and Anthropic's handling of that data is covered by their own policies. A local server you choose (such as Ollama) and the in-browser model run on your own computer, so nothing leaves it.
- Hugging Face, only if you download the in-browser model: Chrome fetches the model files from huggingface.co like any download. Nothing about you or your games is sent.
- GitHub, only if you turn on Daily Dive updates: once a day Krillify downloads the public Daily Dive dataset from raw.githubusercontent.com. Nothing about you or your games is sent.
- Nobody else. Krillify has no analytics, tracking, ads or developer server.

## What Krillify does not do

Krillify does not sell or transfer your data, does not use it for anything other than suggesting answers in Krillion's games, and does not use it to determine creditworthiness or for lending.

## Contact

Questions or concerns: open an issue at https://github.com/SpookyJumpyBeans/krillify/issues.
