import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, RotateCcw, Sparkles, Info, AlertCircle, LifeBuoy } from 'lucide-react';
import { QUICK_REPLY_CHIPS } from '../constants/checkupOptions';
import { matchesCrisisKeywords } from '../constants/crisisKeywords';
import type { ChatMessage, UserRole } from '../types/checkup';

interface ChatViewProps {
  role: UserRole;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onShowCrisisModal: () => void;
}

const STREAM_TIMEOUT_MS = 35_000;
const CRISIS_STATIC_PREFIX = 'crisis-static-';
const CRISIS_STATIC_MESSAGE =
  "I'm really sorry you're hurting. You don't have to face this alone. The crisis resources are open on your screen. Please reach out to someone you trust or your campus guidance office right now.";
const QUOTA_EXCEEDED_MESSAGE =
  "Calm Companion has reached its daily usage limit. Please try again later. If you need support right now, tap 'Need help now?'";

export function ChatView({
  role,
  pendingPrompt,
  onConsumePendingPrompt,
  onShowCrisisModal,
}: ChatViewProps) {
  const [sessionId] = useState<string>(() =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `session-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      content:
        role === 'staff'
          ? 'Hello. I am Calm Companion. Whether you are navigating heavy teaching loads, grading deadlines, or back-to-back meetings, we can take a steady breath or talk through small ways to pace your day.'
          : 'Hello. I am Calm Companion. Whether you are preparing for exams, juggling deadlines, or just feeling stretched thin, we can take a steady breath or explore gentle grounding techniques together.',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaitingFirstToken, setIsWaitingFirstToken] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isQuotaError, setIsQuotaError] = useState(false);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const inFlightRef = useRef(false);
  const excludedUserMessageIdsRef = useRef<Set<string>>(new Set());

  const updateMessages = (
    updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[]),
  ) => {
    setMessages((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      messagesRef.current = next;
      return next;
    });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isWaitingFirstToken, chatError]);

  useEffect(() => {
    if (pendingPrompt && pendingPrompt.trim()) {
      setInput(pendingPrompt);
      onConsumePendingPrompt();
      inputRef.current?.focus();
    }
  }, [pendingPrompt, onConsumePendingPrompt]);

  const sendMessage = async (textToSend: string, retryExistingUserMsg = false) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming || inFlightRef.current) return;

    inFlightRef.current = true;
    setChatError(null);
    setIsQuotaError(false);
    setLastFailedText(null);

    const currentMessages = messagesRef.current;
    const lastMsg = currentMessages[currentMessages.length - 1];
    const hasExistingPendingUserMsg =
      retryExistingUserMsg && lastMsg?.role === 'user' && lastMsg.content === trimmed;

    // (a) Browser crisis pre-check on the CURRENT message only before any request to /api/chat
    const crisisMatched = matchesCrisisKeywords(trimmed);

    let nextHistory: ChatMessage[];
    let activeUserMessageId: string | null = null;
    if (hasExistingPendingUserMsg || retryExistingUserMsg) {
      nextHistory = currentMessages;
      const lastUserMsg = [...currentMessages].reverse().find((m) => m.role === 'user');
      activeUserMessageId = lastUserMsg?.id ?? null;
      if (activeUserMessageId) {
        excludedUserMessageIdsRef.current.delete(activeUserMessageId);
      }
    } else {
      const now = Date.now();
      const userMessage: ChatMessage = {
        id: `user-${now}`,
        role: 'user',
        content: trimmed,
        createdAt: new Date(now).toISOString(),
      };
      activeUserMessageId = userMessage.id;

      if (crisisMatched) {
        const staticCrisisMessage: ChatMessage = {
          id: `${CRISIS_STATIC_PREFIX}${now}`,
          role: 'assistant',
          content: CRISIS_STATIC_MESSAGE,
          createdAt: new Date(now).toISOString(),
        };
        nextHistory = [...currentMessages, userMessage, staticCrisisMessage];
      } else {
        nextHistory = [...currentMessages, userMessage];
      }

      updateMessages(nextHistory);
      setInput('');
    }

    const payloadMessages = nextHistory.filter(
      (m) =>
        !m.id.startsWith(CRISIS_STATIC_PREFIX) &&
        (m.id === activeUserMessageId || !excludedUserMessageIdsRef.current.has(m.id)),
    );

    const assistantId = `assistant-${Date.now() + 1}`;

    setIsStreaming(true);
    setIsWaitingFirstToken(true);

    if (crisisMatched) {
      onShowCrisisModal();
    }

    const abortController = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      abortController.abort();
    }, STREAM_TIMEOUT_MS);

    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          sessionId,
          role,
          messages: payloadMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => null);
        const isQuota = response.status === 429 || errBody?.error_type === 'quota_exceeded';
        const err = new Error(
          isQuota
            ? QUOTA_EXCEEDED_MESSAGE
            : errBody?.error ||
                'Could not reach Calm Companion right now. Please try again.',
        ) as Error & { isQuotaExceeded?: boolean };
        err.isQuotaExceeded = isQuota;
        throw err;
      }

      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let triggeredCrisisModal = false;
      let assistantAdded = false;

      const processEventBlock = (eventBlock: string) => {
        const lines = eventBlock.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = line.slice(6).trim();
          if (!payload || payload === '[DONE]') {
            continue;
          }

          let parsed: {
            text?: string;
            error?: string;
            error_type?: string;
            showCrisisModal?: boolean;
          };
          try {
            parsed = JSON.parse(payload);
          } catch {
            continue;
          }

          // (b) AI response for the CURRENT message was blocked or had a SAFETY finish reason
          if (parsed.showCrisisModal) {
            triggeredCrisisModal = true;
            if (activeUserMessageId) {
              excludedUserMessageIdsRef.current.add(activeUserMessageId);
            }
            setIsWaitingFirstToken(false);
            if (assistantAdded) {
              updateMessages((prev) =>
                prev.filter((msg) => msg.id !== assistantId || msg.content.length > 0),
              );
            }
            onShowCrisisModal();
            return;
          }

          if (parsed.error || parsed.error_type === 'quota_exceeded') {
            const isQuota = parsed.error_type === 'quota_exceeded';
            const sseErr = new Error(
              isQuota ? QUOTA_EXCEEDED_MESSAGE : parsed.error,
            ) as Error & { isQuotaExceeded?: boolean };
            sseErr.isQuotaExceeded = isQuota;
            throw sseErr;
          }

          if (typeof parsed.text === 'string' && parsed.text.length > 0) {
            setIsWaitingFirstToken(false);
            accumulated += parsed.text;
            if (!assistantAdded) {
              assistantAdded = true;
              updateMessages((prev) => [
                ...prev,
                {
                  id: assistantId,
                  role: 'assistant',
                  content: accumulated,
                  createdAt: new Date().toISOString(),
                },
              ]);
            } else {
              updateMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId ? { ...msg, content: accumulated } : msg,
                ),
              );
            }
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const eventBlock of events) {
          processEventBlock(eventBlock);
          if (triggeredCrisisModal) break;
        }
        if (triggeredCrisisModal) break;
      }

      // Flush remaining decoder and SSE buffer after stream ends
      if (!triggeredCrisisModal) {
        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const eventBlock of buffer.split('\n\n')) {
            if (eventBlock.trim()) {
              processEventBlock(eventBlock);
              if (triggeredCrisisModal) break;
            }
          }
        }
      }

      if (!triggeredCrisisModal && !accumulated.trim()) {
        throw new Error('Calm Companion did not send a reply. Please try again.');
      }
    } catch (err) {
      if (activeUserMessageId) {
        excludedUserMessageIdsRef.current.add(activeUserMessageId);
      }
      const errWithQuota = err as Error & { isQuotaExceeded?: boolean };
      const quotaHit = Boolean(errWithQuota?.isQuotaExceeded);
      const message = quotaHit
        ? QUOTA_EXCEEDED_MESSAGE
        : timedOut
          ? 'The response timed out. Please try again.'
          : err instanceof Error
            ? err.message
            : 'Network error while chatting with Calm Companion. Please retry.';
      setIsQuotaError(quotaHit);
      setChatError(message);
      setLastFailedText(quotaHit ? null : trimmed);
      updateMessages((prev) => prev.filter((msg) => msg.id !== assistantId));
    } finally {
      window.clearTimeout(timeoutId);
      if (reader) {
        reader.cancel().catch(() => undefined);
      }
      inFlightRef.current = false;
      setIsStreaming(false);
      setIsWaitingFirstToken(false);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const chips = QUICK_REPLY_CHIPS[role];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {/* Chat Header */}
        <div className="border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                  Calm Companion
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <span>Psychoeducation &amp; mindfulness chat</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{role === 'staff' ? 'Teacher / Staff mode' : 'Student mode'}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl bg-violet-50/70 px-3.5 py-2.5 text-xs text-slate-700 dark:bg-violet-950/30 dark:text-slate-300">
            <Info
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-700 dark:text-violet-300"
              aria-hidden="true"
            />
            <span>
              Calm Companion provides supportive mindfulness ideas and psychoeducation—not clinical therapy or emergency help.
            </span>
          </div>
        </div>

        {/* Message List */}
        <div
          className="h-[430px] space-y-4 overflow-y-auto px-5 py-6 sm:h-[480px] sm:px-6"
          aria-live="polite"
          aria-label="Conversation with Calm Companion"
        >
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const isCrisisStatic = msg.id.startsWith(CRISIS_STATIC_PREFIX);
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap sm:max-w-[75%] sm:text-[15px] ${
                    isUser
                      ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100'
                  }`}
                >
                  <div>{msg.content}</div>
                  {isCrisisStatic && (
                    <button
                      type="button"
                      onClick={onShowCrisisModal}
                      className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 dark:bg-violet-500 dark:text-slate-950 dark:hover:bg-violet-400"
                    >
                      <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open crisis resources</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator until first chunk arrives */}
          {isWaitingFirstToken && (
            <div className="flex justify-start" aria-label="Calm Companion is typing">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-300">
                <span>Calm Companion is typing</span>
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-600 [animation-delay:-0.2s] dark:bg-teal-400" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-600 [animation-delay:-0.1s] dark:bg-teal-400" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-teal-600 dark:bg-teal-400" />
                </span>
              </div>
            </div>
          )}

          {/* Error / Quota Message Bubble */}
          {chatError && (
            <div className="flex justify-start" role="alert">
              <div
                className={`max-w-[85%] rounded-2xl border px-4 py-3 text-sm sm:max-w-[75%] ${
                  isQuotaError
                    ? 'border-violet-200 bg-violet-50/80 text-slate-800 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-slate-100'
                    : 'border-rose-200 bg-rose-50/90 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isQuotaError ? (
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-violet-700 dark:text-violet-300"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span>{chatError}</span>
                </div>
                {!isQuotaError && lastFailedText && (
                  <button
                    type="button"
                    disabled={isStreaming}
                    onClick={() => void sendMessage(lastFailedText, true)}
                    className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-900 shadow-xs transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Try again</span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick-Reply Chips */}
        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60 sm:px-6">
          <p className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick prompts
          </p>
          <div className="flex flex-wrap gap-2">
            {chips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isStreaming}
                onClick={() => void sendMessage(chip)}
                className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-teal-400 hover:bg-teal-50/60 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-600 dark:hover:bg-teal-950/40"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Message Input Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="flex items-center gap-3 border-t border-slate-200 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900 sm:px-6"
        >
          <label htmlFor="chat-input" className="sr-only">
            Message Calm Companion
          </label>
          <input
            ref={inputRef}
            id="chat-input"
            type="text"
            maxLength={1000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for a grounding exercise, sleep tip, or study reset..."
            className="min-h-[46px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800"
          />
          <button
            type="submit"
            disabled={isStreaming || input.trim().length === 0}
            aria-label="Send message"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-teal-700 px-5 py-2.5 font-display text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
