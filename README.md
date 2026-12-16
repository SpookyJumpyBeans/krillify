![Krillify: deep cuts, quick picks. A glowing pufferfish in a pixel-art ocean.](assets/krillify-banner.png)

<p align="center">
  <a href="https://chromewebstore.google.com/detail/kbebohcmldfemnechehdamgcodiacikc"><img alt="Chrome Web Store version" src="https://img.shields.io/chrome-web-store/v/kbebohcmldfemnechehdamgcodiacikc?style=for-the-badge&label=chrome%20web%20store&color=4de3ff&labelColor=0b1a2b&logo=googlechrome&logoColor=4de3ff"></a>
  <a href="https://chromewebstore.google.com/detail/kbebohcmldfemnechehdamgcodiacikc"><img alt="Chrome Web Store last updated" src="https://img.shields.io/chrome-web-store/last-updated/kbebohcmldfemnechehdamgcodiacikc?style=for-the-badge&color=ffd166&labelColor=0b1a2b"></a>
  <a href="https://chromewebstore.google.com/detail/kbebohcmldfemnechehdamgcodiacikc"><img alt="Chrome Web Store rating" src="https://img.shields.io/chrome-web-store/rating/kbebohcmldfemnechehdamgcodiacikc?style=for-the-badge&color=9ce8cb&labelColor=0b1a2b"></a>
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-9ce8cb?style=for-the-badge&logo=opensourceinitiative&logoColor=9ce8cb&labelColor=0b1a2b">
</p>

# Krillify

Krillify is an unofficial Chrome/Edge companion for [Krillion](https://krillion.io): Puffer Party, the Daily Dive, Unlimited and the themed packs. It reads the category on the page and puts rare answer suggestions beside the game, so you can stay focused on your turn.

Click a suggestion (or press Alt+1, Alt+2…) and Krillify types it into the answer box. In Puffer Party it then sends it on your turn; in solo modes you submit it yourself. Krillify tracks your submitted answers for the current game and makes them available again in the next one.

> **v1.7.2** removes a remote-code reference from the bundled transformers.js (its default jsDelivr runtime location), which got v1.7.1 taken down from the Chrome Web Store. Nothing changes for users.
>
> **v1.7.1** sends your answer in Puffer Party: clicking a card types it and presses Send on your turn, with a short pause before and after typing. A new auto-submit setting lets auto-type play the top card once per turn. Rarity chips now use the game's colours: one in a krillion yellow, deep cut purple, rare red, schooler blue.
>
> **v1.7.0** works without a key on 1,126 categories: it adds the Daily Dive history (965 prompts and about 30,000 accepted answers with their tiers, from the public [krillion-dataset](https://github.com/StruggleYang/krillion-dataset)), with optional daily updates. Krillify now also runs in the Daily Dive, Unlimited and themed packs, learns from your verdicts there, and saves the answer sheet the game shows after you've played. Suggestions are typed into the box like you'd type them, with optional auto-typing of the top card on your turn and Alt+number shortcuts. You can show 3 to 8 cards. For categories no bank covers, pick a free in-browser model (Llama 3.2 1B on WebGPU), a local server (Ollama, LM Studio), OpenAI or Claude. A prompt worded the same apart from filler words borrows its answers until an AI answers.
>
> **v1.6.3** ships the latest shared bank: 319 prompts and 5,858 answers, 1,201 of them verified in games.
>
> **v1.6.2** fixes a misleading "timed out" message: a slow settings check no longer replaces what the panel is showing, suggestions retry once before reporting a timeout, and the lobby says it's ready.
>
> **v1.6.1** turns suggestions on at install and opens Settings with a short welcome, so new users can play straight away.
>
> **v1.6.0** prepares the Chrome Web Store release: verified answers now rank above every unverified guess, the shared bank covered 301 prompts, and the extension has its own icon.
>
> **v1.5.0** grounds the AI in game results: for each prompt it sees the answers the game accepted (with their tiers) and rejected, and is asked for real, standard names at that level of detail, facts it is sure of, and less common choices only within that list.
>
> **v1.4.0** learns from rejected answers: an answer the game says isn't on its list is never suggested again for that prompt, in later games or through the shared bank. Each accepted or rejected answer is now matched to its category exactly, and with the game feed connected your own submissions count only once the game accepts or rejects them.
>
> **v1.3.0** shipped a shared answer bank to every install, ranks answers by the rarity tiers seen in real games, and picks at random from the rarest few so players sharing the bank don't all give the same answers. The bank keeps three answers on screen and refills only the slot you used.
>
> **v1.2.0** added structured game-state detection with a DOM fallback, historical accepted-answer tracking, five original starter banks, and one bounded retry for a fast server failure. Rarity and acceptance remain estimates; this release has not been benchmarked against other extensions in live matches.

## What it does

| Feature | Behavior |
| --- | --- |
| Automatic prompt detection | Reads game snapshots/patches; falls back to the visible category |
| Suggestions | Shows 3 to 8 unused answers (your choice) rarest tier first (every one in a krillion before any deep cut, and so on), random only within a tier, each with its rarity tier |
| Typed answers | Clicking a card or pressing Alt+1–8 types the answer into the game box a letter at a time (or instantly). In Puffer Party it then sends it on your turn; in solo modes you press Enter |
| Auto-type | Optional: types the top card when your answer box opens, waiting for your turn in Puffer Party |
| Auto-submit | Optional, Puffer Party only: auto-type also sends the answer, with no click |
| Solo modes | Daily Dive, Unlimited and themed packs: reads the questions from the game's own data, and learns from each verdict |
| Daily Dive history | 965 Daily Dive prompts with accepted answers and tiers, built in, with optional daily updates |
| Game-scoped memory | Excludes submitted answers and known aliases during the current game |
| Opponent tracking | Reads accepted game events and bubbles, removes used suggestions, and fills the gaps |
| Local cache | Keeps answer lists across games and browser restarts |
| Shared bank | Prompts in `extension/banks.json` work for everyone, no key needed |
| AI choice | Free in-browser model, a local server (Ollama, LM Studio), OpenAI or Claude, for categories no bank covers |
| Verified rarity | Answers other players get accepted are saved with their tier and ranked by it |
| Starter banks | Five exact prompts work without a key; acceptance unverified |
| Answer bank imports | Supports your own JSON lists without an API key |
| On-page panel | Drag it, minimize it, or pick the prompt manually |

## Install

**[Add Krillify from the Chrome Web Store](https://chromewebstore.google.com/detail/kbebohcmldfemnechehdamgcodiacikc)**. It works in Chrome, and in Microsoft Edge from the same page once you allow extensions from other stores.

Settings opens after you install, with suggestions already on. Open a room at [krillion.io/party](https://krillion.io/party), or play the Daily Dive, and the panel appears beside the game. The 1,126 categories in the shared bank and the Daily Dive history need no API key.

For every other category, pick an AI under **AI for new categories** in Settings:

- **In-browser model** (free, no account): Llama 3.2 1B (or the smaller Qwen3 0.6B) runs on your graphics card through WebGPU. Click **Download and load** once; the model (about 1.1 GB, or 0.6 GB) downloads from Hugging Face and stays in the browser. Prompts never leave your computer. Small models guess more, so their answers rank below anything seen in a real game.
- **Local server** (free): any OpenAI-compatible server, such as [Ollama](https://ollama.com) (`http://localhost:11434/v1`) or LM Studio (`http://localhost:1234/v1`). Chrome asks once to let Krillify reach that address.
- **OpenAI** or **Claude** with your own API key. Requests use your account and may cost money. There are no shared keys or credits bundled in the extension.

### Run from source

No build step, package install, or server is needed.

1. Clone the repository, or download it with **Code → Download ZIP** and extract it:

   ```sh
   git clone https://github.com/SpookyJumpyBeans/krillify.git
   ```

2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable **Developer mode** and click **Load unpacked**.
4. Select the **`extension` folder inside this repository**. That is the folder containing `manifest.json`.
5. Refresh Krillion and enter a Puffer Party room.

A source build has the maintainer section in Settings; the store build doesn't. Don't run both at once, or Krillion shows two panels.

Without an AI, the shared bank, the Daily Dive history, five starter prompts, and your imported banks work locally. Starter prompts: "Name an insect", "Name an egg dish", "Name a country in East Africa", "Name something that uses steam", and "Name a building material". These original lists contain 57 candidates, ordered by estimated obscurity; they are not verified against the game's answer database.

## During a game

- **Click an answer** to fill the input. Filling or viewing a suggestion does not mark it used.
- **Submit in the game.** With the game feed connected, an answer counts as used once the game accepts it or rejects it. The game ignores Enter when it isn't your turn, so those presses don't count. Without the feed, Krillify falls back to counting every Enter in the answer box, accepted or not.
- **Next 3** temporarily skips the current suggestions and offers another batch. It does not permanently exclude answers you only viewed.
- **New game, fresh used list.** The helper uses the server game identity when available, with lobby, countdown, game-over and category-counter transitions as a fallback. Ordinary category changes keep the same game's list.
- **Refreshes in the same tab** retain the game identity. Tabs observing the same server game share its used list; the DOM fallback uses a per-tab identity.
- **Pick prompt** lets you click the category text if automatic detection misses it.

**Opponents' accepted answers are tracked automatically.** Krillify reads accepted answers from game snapshots/patches and watches accepted-answer bubbles, adds them to the same game-scoped exclusion list, removes only the matching visible suggestions (including known aliases), and fills each freed slot so three answers stay on screen. It also checks answers that arrive while a suggestion request is running. Typing previews, rejected guesses and chat do not count as opponent answers.

Structured tracking can recover earlier accepted answers included in the server event history when you join. If structured tracking is unavailable, tracking covers accepted bubbles rendered while the helper runs. A server history that has already been truncated cannot be recovered. Known aliases are matched; unknown alternate names can still slip through.

## Solo modes

On the Daily Dive (`krillion.io/`), Unlimited and the themed packs, Krillify reads the puzzle's questions from the data the game itself loads, and shows suggestions for the one on screen. If it loaded after the page, it falls back to the most prominent text that reads like a question; **Pick** fixes a wrong guess. When the game accepts or rejects your answer, Krillify records the verdict and tier, removes that card and fills the slot. When the results screen loads the full answer sheet after you've played, Krillify saves it too, so the same question in a later Puffer Party or dive starts with real answers. It never asks the server for answers on its own.

## Daily Dive history

`extension/dives.json` holds every Daily Dive's prompts with the answers players got accepted, grouped by the tier the game gave them. It comes from [krillion-dataset](https://github.com/StruggleYang/krillion-dataset) by KrillionHQ / StruggleYang, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Many Puffer Party categories are Daily Dive questions: 158 of the shared bank's 319 prompts appear there word for word. Puffer Party tiers override Daily Dive tiers for the same answer. Turn on **Download new dives each day** in Settings to fetch the latest dataset from `raw.githubusercontent.com` once a day; it's off by default. To rebuild the bundled file: `node tools/import-dives.mjs`.

## The shared bank

`extension/banks.json` ships with the extension, so every install can answer the prompts in it without an API key. It uses the same format as an imported bank, with an optional `tier` on each answer.

**Verified answers.** Every accepted answer in the game feed is saved with the rarity tier the game gave it (`krillion`, `deepcut`, `rare`, `schooler`, `plankton`, and so on). The feed marks each category change, so each answer is matched to its exact category. Answers from a category that ended before you joined are skipped, because their text was never on screen. Saved tiers rank your suggestions straight away: verified rare answers move to the top, verified common ones to the bottom, and unverified answers keep their order.

**Rejected answers.** When the game rejects an answer as not on its list ("no echo"), Krillify marks it `miss` for that prompt and never suggests it again, and the AI is told to avoid it too. Answers rejected only because someone already said them are just skipped for that game. A rejection only applies to an answer already in your cache or the bank, so other players' typos never become entries, and a later acceptance always overrides it. Matching ignores case, spaces, punctuation and accents, but not typos. Krillion often accepts a short form of a longer answer and reports that, so two answers also match when one equals the first whole words of the other: "Hiball" clears a "Hiball Energy" card, and the two are never offered together. "Cat" matches "Cat shark" but never "Catfish".

**Other names.** Krillion can accept an answer under a completely different name ("Korean steamed eggs" for "Gyeran-jjim"). The game broadcasts each player's typing preview, so Krillify can tell which accepted answers are yours. When your accepted answer arrives under another name, the card you submitted is cleared too, and if it was a suggestion the game's name is saved as its alias, so the bank learns the two are the same answer. Tiers and verified names always come from what the game reports, never from what you typed. Answers you type yourself are cleared but never saved as aliases, so typos stay out of the bank.

**Random picks.** Suggestions are drawn at random from the rarest few unused answers (twice the card count, at least six) rather than always the top ones, so players sharing the bank spread across more answers.

**Similar prompts.** When no bank has the exact prompt, Krillify looks for one worded the same apart from filler words, punctuation and plurals ("Name breakfast cereal brands" and "Name a breakfast cereal brand"). A prompt with any other difference, like "Africa" against "East Africa" or a different letter count, is never used. Borrowed answers are labelled with the prompt they came from, aren't cached, and are replaced as soon as an AI answers the real prompt.

**Maintainer mode** is for whoever runs the repository. In Settings, turn on **Commit bank updates after each game** and give it the repository, a branch (default `bank-updates`), and a [fine-grained token](https://github.com/settings/personal-access-tokens/new) limited to that one repository with only **Contents: read and write**. Chrome asks for access to `api.github.com` at that point; other users never grant it. When a game ends, Krillify merges your new AI answers and verified answers into `banks.json` on that branch and commits it, creating the branch from the default branch if needed. It commits only when something changed, at most once a minute, and **Sync now** runs it on demand. Merge the branch into the default branch to ship the bank to users.

## Bring your own answers

In Settings, choose a JSON file under **Instant answer banks**. Map prompt text to lists ordered from most obscure to less obscure:

```json
{
  "Name an egg dish": [
    {
      "answer": "Oeufs en meurette",
      "aliases": ["Eggs in meurette"],
      "note": "Poached eggs in a Burgundian red wine sauce"
    },
    "Chawanmushi",
    "Gyeran-jjim"
  ]
}
```

These are format examples, not verified entries from Krillion's accepted-answer database. Prompt matching ignores case and punctuation. Imports merge into the local cache without clearing used answers.

## Speed and limits

The page checks for a prompt every **200 ms**. Cached answers avoid the API round trip. A new or exhausted prompt asks the model for up to **18 candidates**, then keeps the extras for later choices. The cache holds up to **300 prompts**, with up to **60 candidates each**.

Cold prompts can take several seconds. Cloud AI requests have a **14-second deadline**, local and in-browser models **45 seconds**, and extension messaging a **50-second deadline** for suggestions (retried once). Requests for superseded prompts are cancelled; cancellation does not guarantee that an already-processed request is unbilled. A partial cached batch appears immediately, and any empty slot is topped up in the background while the shown answers stay put.

Fast HTTP 5xx failures get one retry after 750 ms, within the messaging deadline. Billing, authentication, rate limits and slow timeouts are not retried automatically. If recommendations stall, try **Retry**, reload the extension, and refresh the game. See [troubleshooting](docs/TROUBLESHOOTING.md).

## Privacy

The API key, cache, verified answers, and used-answer records stay in this browser profile's extension storage. They are not synced. The key is not encrypted locally, but storage access is restricted to extension pages and the background worker.

AI requests contain the category, excluded/cached answer names, answers the game accepted or rejected for it, and your API authentication. They do not include room chat, player identities, cookies, or room credentials. OpenAI requests set `store: false`. The in-browser model runs entirely on your computer; only its weights are downloaded, from Hugging Face. No analytics or developer-operated backend is included.

A read-only page-world adapter observes Puffer Party WebSocket/SSE messages locally and forwards only game identity, phase, category, and accepted answer names/tiers to the overlay. In solo modes it reads copies of the game's own puzzle, verdict and results responses and forwards question texts, your answer and its verdict, and answer sheets. It never makes a request, sends game actions, or forwards chat, player identities, cookies or credentials.

Maintainer mode sends only `banks.json` (prompts, answers, aliases, notes and tiers) to GitHub, using your token. It never includes player names, chat, room codes or keys.

The extension runs on `krillion.io` and `www.krillion.io`; its declared remote API host is `api.openai.com`. Everything else is an optional permission Chrome asks for when you turn it on: `api.anthropic.com` for Claude, your local server's address, `raw.githubusercontent.com` for Daily Dive updates, and `api.github.com` for maintainer mode. Read the [manifest](extension/manifest.json) and [implementation write-up](docs/WRITEUP.md) for details.

## Inside the repository

```text
extension/      Load this folder into Chrome or Edge
assets/         Original README banner
docs/           Design write-up, troubleshooting, and artwork notes
```

The extension is plain JavaScript, HTML, and CSS using Manifest V3. The only bundled libraries are for the optional in-browser model, in `extension/vendor/` (see its NOTICE). To run the checks with Node.js installed:

```sh
node --check extension/background.js
node --check extension/content.js
node --check extension/game-events.js
node --check extension/core.js
node --check extension/bank.js
node --check extension/options.js
node tests/game-events.cjs
node tests/matching.cjs
node tests/worker-v120.cjs
node tests/worker-refill.cjs
node tests/worker-bank.cjs
node tests/worker-prompt.cjs
node tests/worker-install.cjs
node tests/no-remote-code.cjs
node tests/dives.cjs
node tests/ai-providers.cjs
node tests/solo-events.cjs
node tests/fetch-party.cjs
node tests/rarest.cjs
```

## Comparing models

`tools/model-eval.mjs` measures answer-generating models against the game's own results in a bank file: for each prompt with enough results, half are shown to the model as examples and half are held back to grade its answers (known accept, known reject, or unknown). Keys come from `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` in your shell, never from the extension.

```sh
cd tools && npm install
node model-eval.mjs ../extension/banks.json          # dry run: prompts, calls, estimated cost
node model-eval.mjs ../extension/banks.json --run    # calls the APIs
```

## Chrome Web Store build

`node tools/build-store.mjs` writes `dist/krillify-<version>-store.zip` and an unpacked copy in `dist/store/`. The store build uses the listing name and leaves out the GitHub permission, so maintainer mode isn't available there. `python tools/store-art/capture.py` renders the store screenshots and promo tile into `dist/store-art/`, and `python tools/make-icons.py` makes the icons from the banner's pufferfish. Listing text, permission justifications and privacy answers are in [docs/STORE.md](docs/STORE.md); the privacy policy is [docs/PRIVACY.md](docs/PRIVACY.md).

## Contributing

Useful contributions include verified answer banks, prompt-detection examples, and reproducible bug reports. Include your browser version, extension version, prompt text, and exact error message. Keep API keys and private room details out of reports.

Daily Dive answers come from [krillion-dataset](https://github.com/StruggleYang/krillion-dataset), © KrillionHQ / StruggleYang, under CC BY 4.0; Krillify converts them to its bank format and keeps prompt, answer and tier. The in-browser model uses [transformers.js](https://github.com/huggingface/transformers.js) (Apache 2.0) and [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT).

The settings page bundles the [VT323](https://fonts.google.com/specimen/VT323) font, © The VT323 Project Authors, under the SIL Open Font License 1.1 ([extension/fonts/OFL.txt](extension/fonts/OFL.txt)).

Krillify is an independent project, not affiliated with or endorsed by Krillion. The banner is original AI-generated artwork, not an official game asset. Code is available under the [MIT license](LICENSE).
