# AI Sidebar privacy

Updated 28 December 2026 for version 1.0.3.

AI Sidebar is a Chrome extension. You choose the AI service or local model
that receives your requests. The extension has no intermediary server,
analytics, advertising or account system of its own.

## What stays in Chrome

Chrome's local extension storage (`chrome.storage.local`) holds these records.

- Saved chats, including the active conversation, messages, attached page
  content and tool results, so you can reopen conversations.
- Your provider and model selections, server addresses, system prompt and
  other settings.
- API keys and provider sign-in credentials you add. Local storage is part
  of your browser profile. Treat copies of that profile as sensitive.

Each chat keeps its unsent draft and pending page attachment in panel memory
while the panel is open. Closing the panel discards those drafts. The settings
interface shows whether a provider is connected. It does not need a copy of
your saved key, tokens or custom authorization headers.

## When information leaves your browser

Sending a message passes the selected conversation context and system
instructions to the configured endpoint. Your provider receives the
credentials needed for its requests. A custom base URL can change where
information goes, so check the address before adding credentials. Switching
providers within an existing conversation can send earlier messages and
tool results to the new provider. Start a new chat for separate context.

Attaching a page adds its title, URL and available visible text to your
message. A restricted page may supply only a title and URL. With **Browser
tools** enabled, the model can request actions such as reading a tab,
following a link or entering text. Results can be included in subsequent
model requests. Sites you interact with can receive visits or submitted
content. Turn off Browser tools in Settings for a chat without those actions.
You can still attach a page yourself.

Optional sign-in uses Chrome's identity flow and the selected provider's
authentication service, such as Google or OpenRouter. Each provider and
site handles information under its own policies.

## Permissions and controls

The extension uses Chrome's side panel, local storage and identity features.
Tab, active tab, scripting and broad site access (`<all_urls>`) allow the
extension to inspect pages and carry out browser actions. A content script
loads on eligible pages. Chrome limits access to some protected pages.

Use chat history to delete a conversation. In Settings, remove a saved key
or disconnect a provider. Uninstalling the extension removes its local
extension data. Local deletion does not retract data already sent to a
service. Use the provider's controls to revoke credentials or manage
its retained data.

## Contact

[Open an issue](https://github.com/timurabi3/ai-sidebar-browser-agent-chrome-extension/issues).
Issues are public. Leave out keys, tokens, private URLs, screenshots with
personal information and chat contents.
