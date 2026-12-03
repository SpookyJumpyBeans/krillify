# Chrome Web Store submission

Everything the developer dashboard asks for, ready to paste. Build the upload with:

```sh
node tools/build-store.mjs        # dist/krillify-<version>-store.zip
python tools/store-art/capture.py # dist/store-art/*.png
```

## Store listing

**Name** (from the manifest): Krillify: Answer Helper for Krillion Puffer Party

**Summary** (from the manifest, 121 of 132 characters): Unofficial Krillion helper: rare answer suggestions for Puffer Party, Daily Dive and Unlimited, typed in beside the game.

**Category:** the closest games or entertainment category the dashboard offers.

**Language:** English

**Description** (plain text; copy everything inside the block):

```text
Krillify puts rare answer suggestions next to Krillion: Puffer Party, the Daily Dive, Unlimited and the themed packs. Read the category, click a suggestion (or press Alt+1, Alt+2…) and Krillify types it into the answer box. In Puffer Party it sends it on your turn. In solo games you press Enter.

Works without a key
• Over 1,100 categories work out of the box: a shared bank built from real Puffer Party games, plus every Daily Dive question with the answers players got accepted and the rarity tier the game gave them.
• Daily Dive answers can update themselves once a day.
• For any other category, pick an AI: a free model that runs inside Chrome on your graphics card (no account, nothing leaves your computer), a local server like Ollama or LM Studio, or your own OpenAI or Claude key.

What it does
• Shows 3 to 8 unused answers, rarest first, each with its rarity tier, picked at random from the best few so players don't all give the same ones.
• Types the answer a letter at a time like you would, or instantly. Optionally types the top card when it's your turn.
• Learns from the game: answers it accepted rank by their real tier, answers it rejected are never suggested again, and answer sheets the game shows after you play are saved for next time.
• Tracks every answer played in your game, including the short or alternate names Krillion accepts, so the panel doesn't offer answers that have already been said. When a card is used, only that card is replaced.

Things to know
• In Puffer Party, a click types and sends your answer on your turn. Auto-submit, off by default, can play the top card for you. In solo games Krillify only types; you press Enter.
• Rarity is estimated and acceptance isn't guaranteed. The game's own answer list decides.
• Your settings, cache and API keys stay in your browser. There are no analytics, ads or developer servers.

Daily Dive answers come from krillion-dataset by KrillionHQ / StruggleYang (CC BY 4.0).
Krillify is an independent, unofficial project. It is not affiliated with or endorsed by Krillion.
Source code: https://github.com/SpookyJumpyBeans/krillify
```

**Images** (in `dist/store-art/`):
- Store icon: `extension/icons/icon-128.png`
- Screenshots (1280x800): `screenshot-1-suggestions.png`, `screenshot-2-settings.png`
- Small promo tile (440x280): `promo-tile-440x280.png`

**Homepage URL:** https://github.com/SpookyJumpyBeans/krillify

**Support URL:** https://github.com/SpookyJumpyBeans/krillify/issues

## Privacy practices tab

**Single purpose:** Suggest answers for the current category in Krillion's games, shown in a panel beside the game.

**Permission justifications:**

- **storage:** Keeps the user's settings (including their optional API keys), cached answer lists, the Daily Dive answer history, the answers already played in each game, and answers the game accepted or rejected, all locally.
- **offscreen:** Runs the optional in-browser AI model in a hidden extension page, so the model stays loaded between suggestions. Only used when the user chooses the in-browser model and downloads it.
- **Host permission https://api.openai.com/\*:** Only used when the user adds their own OpenAI API key: sends the category and answer names to OpenAI to generate suggestions for prompts the built-in banks don't cover.
- **Optional host permissions** (requested only when the user turns the matching feature on): `api.anthropic.com` for the user's own Claude key; `localhost`, `127.0.0.1` or another https address for the user's own AI server (Ollama, LM Studio); `raw.githubusercontent.com` to download new Daily Dive answers from the public dataset once a day.
- **Content scripts on krillion.io and www.krillion.io:** Show the suggestion panel beside the game and read the current category and the answers the game accepts or rejects, so used answers aren't suggested again. A script in the page reads copies of the game's own updates and responses without changing them, and never makes requests or sends game actions.

**Remote code:** No, I am not using remote code. All JavaScript and WebAssembly is packaged in the extension. The optional in-browser model downloads model weights (data, not code) from Hugging Face.

**Data usage** (tick these):
- **Authentication information:** the user's own OpenAI or Claude API key, stored locally and sent only to that provider.
- **Website content:** the game's category and answers on krillion.io, used locally to pick suggestions; category and answer names go to the AI the user chose, and only to a cloud service if the user picked one.

Then certify all three: not sold to third parties, not used or transferred for purposes unrelated to the single purpose, not used to determine creditworthiness or for lending.

**Privacy policy URL:** https://github.com/SpookyJumpyBeans/krillify/blob/main/docs/PRIVACY.md

## Distribution

Public, all regions. Free.
