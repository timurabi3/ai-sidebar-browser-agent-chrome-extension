<p align="center">
  <img src="assets/banner.svg" alt="AI Sidebar — a browser agent that acts on the page you're looking at" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-6366f1.svg?style=flat-square"></a>
  <img alt="Chrome extension" src="https://img.shields.io/badge/Chrome-extension-d946ef.svg?style=flat-square&logo=googlechrome&logoColor=white">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Manifest-V3-fb923c.svg?style=flat-square">
  <img alt="Vite + React + TypeScript" src="https://img.shields.io/badge/Vite%20%C2%B7%20React%20%C2%B7%20TS-informational.svg?style=flat-square&logo=vite&logoColor=white">
  <img alt="8 providers" src="https://img.shields.io/badge/providers-8%2B-a78bfa.svg?style=flat-square">
</p>

<h1 align="center">AI Sidebar — Browser Agent Chrome Extension</h1>
<p align="center"><b>An open-source AI browser agent for Chrome: a side panel that works on the page you're actually looking at.</b><br>
It reads what's on screen, and it can click, type, scroll and navigate for you. Same job as the big-name browser agents — but <i>you</i> pick the model.</p>

<p align="center">
  <img src="assets/showcase/hero-chrome-side-panel.jpg" width="100%" alt="AI Sidebar Chrome extension docked in Chrome's side panel next to Hacker News, with the model picker listing OpenRouter, OpenAI and Anthropic models" />
</p>

<p align="center">
  <img src="screenshots/empty-state.png" width="30%" alt="AI Sidebar empty state" />
  <img src="screenshots/model-picker.png" width="30%" alt="Model picker with providers" />
  <img src="screenshots/settings.png" width="30%" alt="Settings and API connectors" />
</p>

If you've used an AI browser extension before, the idea is familiar: ask about the page, or tell it to do something on it. The difference here is the provider list — **no account lock-in, no forced subscription**. Bring your own API key from any of eight providers, or point it at any OpenAI-compatible endpoint you run yourself.

## What it can do on a page

- **Read** the page content and metadata
- **Query** the DOM for elements
- **Click, type and scroll**
- **Wait** for elements, then **navigate**

Every action the model takes shows up as a **tool card** in the chat, so you see exactly what it did before it does the next thing. System prompt, temperature and max tool calls per turn are all yours to set.

## Bring your own model

| Provider | Notes |
|---|---|
| **OpenRouter** | one key, dozens of models |
| **OpenAI** | GPT-5.x, GPT-4.1 |
| **Anthropic** | Claude models |
| **Google Gemini** | 2.5 Pro, Flash |
| **Kimi (Moonshot)** | K2.6 |
| **MiniMax** | M-series |
| **Zhipu GLM (Z.ai)** | GLM 5.x |
| **DeepSeek** | V4 Pro, Flash |

Plus any **OpenAI-compatible** server: Ollama, LM Studio, vLLM — anything you run locally.

> Chrome stores chats and credentials locally. Sending a message shares the conversation context with the configured provider, including page text or tool results added to the chat. Start a new chat before changing providers if you want to keep earlier context separate. Read the [privacy details](PRIVACY.md).

Unsent drafts and page attachments stay with each chat while the panel is open. Closing the panel discards drafts. If a key fails to save, the field keeps your entry for a retry.

## Install (one-liner)

Download and unpack the prebuilt Chrome extension (no Node.js or build step required):

```bash
curl -fsSL https://raw.githubusercontent.com/timurabi3/ai-sidebar-browser-agent-chrome-extension/main/install.sh | bash
```

Or download [`ai-sidebar-chrome-extension.zip`](https://github.com/timurabi3/ai-sidebar-browser-agent-chrome-extension/releases/latest/download/ai-sidebar-chrome-extension.zip) from Releases.

Then open `chrome://extensions`, flip on **Developer mode**, hit **Load unpacked**, and select `~/Downloads/ai-sidebar`. Click the toolbar icon to open the side panel.

<details>
<summary><b>Build from source (Node 22+)</b></summary>

```bash
npm install
npm run build
```

Then load the `dist/` folder via **Load unpacked**.

</details>

## Stack

**Vite · React · TypeScript · Tailwind.** Manifest V3 with `chrome.sidePanel`. The panel, the service worker and the content script talk over a typed message protocol — and the model never sees your keys.

## License

MIT. Built by [Timur Oral](https://github.com/timurabi3).
