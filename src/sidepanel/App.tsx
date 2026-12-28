import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { sendSettingsRpc } from '../lib/messaging';
import { ChatView } from './components/ChatView';
import { SettingsPanel } from './components/SettingsPanel';
import { emptyDraft, reduceDrafts } from './state/drafts';
import { usePanelPort } from './state/usePanelPort';

// Top-level shell. Owns only view routing (chat vs settings) and wiring the port
// state to the ChatView. All streaming/message logic lives in usePanelPort.
export default function App() {
  const [state, actions] = usePanelPort();
  const [drafts, dispatchDraft] = useReducer(reduceDrafts, new Map());
  useEffect(() => {
    dispatchDraft({ retain: state.conversations.map((chat) => chat.id) });
  }, [state.conversations]);

  // Initial view: chat, unless a ?view=settings deep-link is present (used by the
  // dev preview and future "open settings" links). No effect in the extension.
  const [view, setView] = useState<'chat' | 'settings'>(() =>
    typeof location !== 'undefined' && location.search.includes('view=settings')
      ? 'settings'
      : 'chat',
  );

  // Model selection writes through the settings RPC, then refreshes port state so
  // the redacted snapshot (active model + configured providers) updates.
  const lastSelection = useRef(0);
  const [modelError, setModelError] = useState(false);
  const onSelectModel = useCallback(
    async (providerId: string, modelId: string) => {
      const id = ++lastSelection.current;
      try {
        const response = await sendSettingsRpc({
          type: 'settings:update',
          patch: { activeProviderId: providerId, activeModelId: modelId },
        });
        if (id !== lastSelection.current) return;
        if (response.ok) actions.refresh();
        setModelError(!response.ok);
      } catch {
        if (id === lastSelection.current) setModelError(true);
      }
    },
    [actions],
  );

  const closeSettings = useCallback(() => {
    setView('chat');
    actions.refresh(); // pick up any key/model changes made in settings
  }, [actions]);

  if (view === 'settings') {
    return <SettingsPanel onClose={closeSettings} />;
  }

  // Until the first state snapshot arrives, show a minimal placeholder.
  if (!state.conversation || !state.settings) {
    return (
      <div className="flex h-full items-center justify-center bg-bg text-sm text-fg-subtle">
        Connecting…
      </div>
    );
  }

  const id = state.conversation.id;
  return (
    <ChatView
      draft={drafts.get(id) ?? emptyDraft}
      onDraft={(event) => dispatchDraft({ id, event })}
      conversation={state.conversation}
      conversations={state.conversations}
      activeProviderId={state.settings.activeProviderId}
      activeModelId={state.settings.activeModelId}
      configured={state.configured}
      busy={state.busy}
      error={modelError ? 'Could not confirm the model change. Choose a model again to retry.' : state.error}
      onSend={actions.send}
      onStop={actions.stop}
      onNewConversation={actions.newConversation}
      onSwitchConversation={actions.switchConversation}
      onDeleteConversation={actions.deleteConversation}
      onAttach={actions.attachPage}
      onSelectModel={onSelectModel}
      onOpenSettings={() => setView('settings')}
      onDismissError={modelError ? () => setModelError(false) : actions.dismissError}
    />
  );
}
