import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  FinishReason,
  GoogleGenAI,
  ThinkingLevel,
  type Content,
  type GenerateContentConfig,
  type GenerateContentResponse,
} from '@google/genai';
import { createServer as createViteServer } from 'vite';
import {
  GENERATION_PARAMS,
  ROUTINE_RESPONSE_SCHEMA,
  SAFETY_SETTINGS,
  SYSTEM_INSTRUCTION,
  getGeminiModel,
} from './server/geminiConfig.ts';
import { findMatchedCrisisKeyword } from './src/constants/crisisKeywords.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const VALID_ROLES = new Set(['student', 'staff']);
const VALID_RESPONSE_TYPES = new Set([
  'routine',
  'crisis_escalation',
  'clarification_needed',
  'out_of_scope',
]);

const BLOCKED_FINISH_REASONS = new Set<string>([
  FinishReason.SAFETY,
  FinishReason.PROHIBITED_CONTENT,
  FinishReason.BLOCKLIST,
  FinishReason.SPII,
]);

// In-memory conversation history per chat session (only completed, non-blocked turns are committed)
const MAX_SESSIONS = 100;
const MAX_SESSION_MESSAGES = 40;
const sessionHistories = new Map<string, Content[]>();

function buildHistoryForCurrentRequest(
  sessionId: string | null,
  clientMessages: Content[],
): Content[] {
  if (!sessionId) {
    return clientMessages;
  }

  const stored = sessionHistories.get(sessionId);
  if (!stored || clientMessages.length >= stored.length) {
    return clientMessages.slice(-MAX_SESSION_MESSAGES);
  }

  // Only append the latest single user turn when a caller omits prior history
  const latestUser = clientMessages[clientMessages.length - 1];
  return latestUser
    ? normalizeConversationTurns([...stored, latestUser]).slice(-MAX_SESSION_MESSAGES)
    : stored;
}

function commitCompletedChatTurn(
  sessionId: string | null,
  requestHistory: Content[],
  assistantText: string,
) {
  if (!sessionId || !assistantText.trim()) return;
  if (!sessionHistories.has(sessionId) && sessionHistories.size >= MAX_SESSIONS) {
    const oldestKey = sessionHistories.keys().next().value;
    if (oldestKey) sessionHistories.delete(oldestKey);
  }
  const updated = [
    ...requestHistory,
    { role: 'model' as const, parts: [{ text: assistantText }] },
  ].slice(-MAX_SESSION_MESSAGES);
  sessionHistories.set(sessionId, updated);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
      // Prevent SDK internal retries on 429 or transient statuses so we enforce strict request caps
      retryOptions: {
        attempts: 1,
      },
    },
  });
}

function isSafetyOrBlockedResponse(response: GenerateContentResponse): boolean {
  if (response.promptFeedback?.blockReason) {
    return true;
  }
  const candidate = response.candidates?.[0];
  if (candidate?.finishReason && BLOCKED_FINISH_REASONS.has(candidate.finishReason)) {
    return true;
  }
  return false;
}

function isSamplingParamError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('topk') ||
    msg.includes('top_k') ||
    msg.includes('topp') ||
    msg.includes('top_p') ||
    msg.includes('temperature')
  );
}

function isSchemaValidationError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes('schema') &&
    (msg.includes('minimum') ||
      msg.includes('maximum') ||
      msg.includes('minitems') ||
      msg.includes('maxitems'))
  );
}

function stripSchemaBoundsKeepingNullable(schema: Record<string, unknown>): Record<string, unknown> {
  const clone: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === 'minimum' || key === 'maximum' || key === 'minItems' || key === 'maxItems') {
      continue;
    }
    if (key === 'properties' && value && typeof value === 'object') {
      const nextProps: Record<string, unknown> = {};
      for (const [propKey, propVal] of Object.entries(value as Record<string, unknown>)) {
        nextProps[propKey] =
          propVal && typeof propVal === 'object'
            ? stripSchemaBoundsKeepingNullable(propVal as Record<string, unknown>)
            : propVal;
      }
      clone[key] = nextProps;
    } else if (key === 'items' && value && typeof value === 'object') {
      clone[key] = stripSchemaBoundsKeepingNullable(value as Record<string, unknown>);
    } else {
      clone[key] = value;
    }
  }
  return clone;
}

function normalizeConversationTurns(messages: Content[]): Content[] {
  const firstUserIndex = messages.findIndex((m) => m.role === 'user');
  if (firstUserIndex === -1) return [];

  const sliced = messages.slice(firstUserIndex);
  const normalized: Content[] = [];
  for (const msg of sliced) {
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === msg.role) {
      prev.parts = [...(prev.parts ?? []), ...(msg.parts ?? [])];
    } else {
      normalized.push({ role: msg.role, parts: [...(msg.parts ?? [])] });
    }
  }
  return normalized;
}

const QUOTA_EXCEEDED_MESSAGE =
  "Calm Companion has reached its daily usage limit. Please try again later. If you need support right now, tap 'Need help now?'";

function isQuotaExceededError(error: unknown): boolean {
  const info = extractSanitizedErrorInfo(error, null);
  if (info.httpStatus === 429) {
    return true;
  }
  const msg = info.message.toLowerCase();
  return (
    msg.includes('resource_exhausted') ||
    msg.includes('quota_exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes('exceeded your current quota') ||
    msg.includes('too many requests') ||
    msg.includes('rate_limit') ||
    msg.includes('rate limit')
  );
}

interface SanitizedErrorInfo {
  httpStatus: number | null;
  errorName: string;
  message: string;
}

function sanitizeErrorText(raw: string): string {
  let clean = raw;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (apiKey) {
    clean = clean.split(apiKey).join('[REDACTED]');
  }
  clean = clean
    .replace(/AIza[0-9A-Za-z_-]{16,}/g, '[REDACTED_KEY]')
    .replace(/([?&]key=)[^&\s"']+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1[REDACTED]');
  if (clean.includes('Calm Companion') && clean.includes('SAFETY BOUNDARIES')) {
    clean = clean.replace(/ROLE[\s\S]*$/m, '[SYSTEM_INSTRUCTION_OMITTED]');
  }
  return clean.slice(0, 700);
}

function extractSanitizedErrorInfo(
  err: unknown,
  defaultStatus: number | null = null,
): SanitizedErrorInfo {
  const errObj = err as {
    name?: unknown;
    message?: unknown;
    status?: unknown;
    statusCode?: unknown;
    code?: unknown;
    cause?: unknown;
  };
  const errorName = err instanceof Error && err.name ? err.name : 'Error';
  const rawMessage = err instanceof Error ? err.message : String(err);

  let parsedStatus: number | null = null;
  let parsedMessage: string | null = null;
  let parsedStatusLabel: string | null = null;

  if (typeof rawMessage === 'string' && rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage);
      const inner = parsed?.error ?? parsed;
      if (typeof inner?.code === 'number') {
        parsedStatus = inner.code;
      }
      if (typeof inner?.status === 'string') {
        parsedStatusLabel = inner.status;
      }
      if (typeof inner?.message === 'string') {
        parsedMessage = inner.message;
      }
    } catch {
      // Not valid JSON; keep rawMessage
    }
  }

  const numericCandidate = Number(
    parsedStatus ?? errObj?.status ?? errObj?.statusCode ?? errObj?.code,
  );
  const httpStatus =
    Number.isFinite(numericCandidate) && numericCandidate >= 100 && numericCandidate <= 599
      ? numericCandidate
      : defaultStatus;

  const causeMsg =
    errObj?.cause instanceof Error
      ? ` (cause: ${errObj.cause.name}: ${errObj.cause.message})`
      : '';
  const combinedMessage = parsedMessage
    ? `${parsedStatusLabel ? `${parsedStatusLabel}: ` : ''}${parsedMessage}${causeMsg}`
    : `${rawMessage}${causeMsg}`;

  return {
    httpStatus,
    errorName,
    message: sanitizeErrorText(combinedMessage),
  };
}

function buildGeminiRequest(params: {
  contents: string | Content[];
  structuredRoutine: boolean;
}): {
  model: string;
  contents: string | Content[];
  config: GenerateContentConfig;
} {
  const config: GenerateContentConfig = {
    systemInstruction: SYSTEM_INSTRUCTION,
    temperature: GENERATION_PARAMS.temperature,
    topP: GENERATION_PARAMS.topP,
    topK: GENERATION_PARAMS.topK,
    maxOutputTokens: GENERATION_PARAMS.maxOutputTokens,
    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    safetySettings: SAFETY_SETTINGS,
  };

  if (params.structuredRoutine) {
    config.responseMimeType = 'application/json';
    config.responseSchema = ROUTINE_RESPONSE_SCHEMA;
  }

  return {
    model: getGeminiModel(),
    contents: params.contents,
    config,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // POST /api/routine — Structured daily check-in guidance
  app.post('/api/routine', async (req, res) => {
    const SERVER_ROUTINE_TIMEOUT_MS = 30_000;
    const routineAbortController = new AbortController();
    let clientDisconnected = false;
    let serverTimedOut = false;
    let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

    const clearRoutineTimeout = () => {
      if (timeoutTimer) {
        clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
    };

    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        routineAbortController.abort();
      }
    });

    try {
      const body = req.body ?? {};
      const role = typeof body.role === 'string' ? body.role : '';
      const stressLevel = Number(body.stressLevel);
      const sleepHours = Number(body.sleepHours);
      const mood = typeof body.mood === 'string' ? body.mood.trim() : '';
      const stressors = Array.isArray(body.stressors)
        ? body.stressors
            .filter((item: unknown): item is string => typeof item === 'string')
            .slice(0, 12)
        : [];
      const note = typeof body.note === 'string' ? body.note : '';

      if (!VALID_ROLES.has(role)) {
        return res.status(400).json({ error: 'Please select either Student or Teacher / Staff.' });
      }
      if (Number.isNaN(stressLevel) || stressLevel < 1 || stressLevel > 10) {
        return res.status(400).json({ error: 'Stress level must be between 1 and 10.' });
      }
      if (Number.isNaN(sleepHours) || sleepHours < 0 || sleepHours > 24) {
        return res.status(400).json({ error: 'Hours of sleep must be between 0 and 24.' });
      }
      if (!mood || mood.length > 40) {
        return res.status(400).json({ error: 'Please choose a valid mood.' });
      }
      if (note.length > 500) {
        return res.status(400).json({ error: 'Reflection note must be 500 characters or fewer.' });
      }

      const matchedCrisisKeyword = findMatchedCrisisKeyword(note);
      if (matchedCrisisKeyword) {
        console.warn(
          `[POST /api/routine] Crisis pre-check matched before Gemini call: "${matchedCrisisKeyword}"`,
        );
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Calm Companion is not connected to an AI key yet. Please configure GEMINI_API_KEY in Settings > Secrets and try again.',
        });
      }

      const roleLabel =
        role === 'staff' ? 'Teacher / Staff (university personnel)' : 'College Student';
      const userPrompt = [
        'Daily Stress Log',
        `Role: ${roleLabel}`,
        `Stress level (1-10): ${stressLevel}`,
        `Mood: ${mood}`,
        `Sleep hours: ${sleepHours}`,
        `Main stressors: ${stressors.length > 0 ? stressors.join(', ') : 'None specified'}`,
        `Optional note: ${note.trim() ? note.trim() : 'None provided'}`,
      ].join('\n');

      const routineRequest = buildGeminiRequest({
        contents: userPrompt,
        structuredRoutine: true,
      });

      const callRoutineWithTimeout = (config: GenerateContentConfig) => {
        clearRoutineTimeout();
        const apiPromise = ai.models.generateContent({
          model: routineRequest.model,
          contents: routineRequest.contents,
          config: {
            ...config,
            abortSignal: routineAbortController.signal,
          },
        });
        apiPromise.catch(() => undefined);

        const timeoutPromise = new Promise<never>((_, reject) => {
          timeoutTimer = setTimeout(() => {
            serverTimedOut = true;
            routineAbortController.abort();
            reject(new Error('Routine generation timed out'));
          }, SERVER_ROUTINE_TIMEOUT_MS);
        });

        return Promise.race([apiPromise, timeoutPromise]).finally(() => {
          clearRoutineTimeout();
        });
      };

      let response: GenerateContentResponse;
      try {
        // Attempt 1 (no automatic retry loop)
        response = await callRoutineWithTimeout(routineRequest.config);
      } catch (err) {
        if (serverTimedOut) {
          console.error('[POST /api/routine] Server timeout after 30000ms');
          if (!clientDisconnected && !res.writableEnded) {
            return res.status(504).json({
              error: 'Calm Companion took too long to respond. Please try again.',
            });
          }
          return;
        }
        if (isQuotaExceededError(err)) {
          console.error('[POST /api/routine] Quota exceeded (429):', extractSanitizedErrorInfo(err, 429));
          return res.status(429).json({
            error_type: 'quota_exceeded',
            error: QUOTA_EXCEEDED_MESSAGE,
          });
        }

        // Allow at most 1 fallback attempt for sampling/schema errors (max 2 requests total)
        if (!clientDisconnected && (isSamplingParamError(err) || isSchemaValidationError(err))) {
          const fallbackConfig: GenerateContentConfig = {
            ...routineRequest.config,
            ...(isSamplingParamError(err)
              ? { temperature: undefined, topP: undefined, topK: undefined }
              : {}),
            ...(isSchemaValidationError(err)
              ? {
                  responseSchema: stripSchemaBoundsKeepingNullable(
                    ROUTINE_RESPONSE_SCHEMA as unknown as Record<string, unknown>,
                  ),
                }
              : {}),
          };
          response = await callRoutineWithTimeout(fallbackConfig);
        } else {
          throw err;
        }
      }

      if (clientDisconnected || res.writableEnded) {
        return;
      }

      if (isSafetyOrBlockedResponse(response)) {
        return res.status(200).json({
          showCrisisModal: true,
          reason: 'SAFETY',
        });
      }

      const rawText = response.text?.trim();
      if (!rawText) {
        return res.status(200).json({
          showCrisisModal: true,
          reason: 'EMPTY',
        });
      }

      const parsed = JSON.parse(rawText);
      if (!parsed || !VALID_RESPONSE_TYPES.has(parsed.response_type)) {
        return res.status(502).json({
          error: 'Received an unexpected format from Calm Companion. Please retry.',
        });
      }

      return res.json(parsed);
    } catch (error) {
      console.error('Error in POST /api/routine:', extractSanitizedErrorInfo(error, null));
      if (clientDisconnected || res.writableEnded) {
        return;
      }
      if (serverTimedOut) {
        return res.status(504).json({
          error: 'Calm Companion took too long to respond. Please try again.',
        });
      }
      if (isQuotaExceededError(error)) {
        return res.status(429).json({
          error_type: 'quota_exceeded',
          error: QUOTA_EXCEEDED_MESSAGE,
        });
      }
      return res.status(502).json({
        error:
          'We could not reach Calm Companion right now. Please check your connection and try again.',
      });
    } finally {
      clearRoutineTimeout();
    }
  });

  // POST /api/chat — Streaming SSE conversation with Calm Companion
  app.post('/api/chat', async (req, res) => {
    const requestStartMs = Date.now();
    const body = req.body ?? {};
    const role = body.role === 'staff' ? 'staff' : 'student';
    const sessionId =
      typeof body.sessionId === 'string' && body.sessionId.trim().length <= 128
        ? body.sessionId.trim()
        : null;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];

    console.log(
      `[POST /api/chat] Request received | sessionId=${sessionId ?? 'none'} | role=${role} | rawMessages=${rawMessages.length}`,
    );

    if (!Array.isArray(body.messages) || rawMessages.length === 0) {
      console.error('[POST /api/chat] Validation error: Request body must include a non-empty messages array.');
      return res.status(400).json({
        error: 'Please enter a message before sending.',
      });
    }

    let conversationHistory: Content[];
    try {
      const sanitizedMessages: Content[] = rawMessages
        .filter(
          (m: unknown): m is { role: 'user' | 'assistant'; content: string } =>
            typeof m === 'object' &&
            m !== null &&
            ((m as { role?: unknown }).role === 'user' ||
              (m as { role?: unknown }).role === 'assistant') &&
            typeof (m as { content?: unknown }).content === 'string' &&
            (m as { content: string }).content.trim().length > 0,
        )
        .slice(-MAX_SESSION_MESSAGES)
        .map((m: { role: 'user' | 'assistant'; content: string }) => ({
          role: m.role === 'assistant' ? ('model' as const) : ('user' as const),
          parts: [{ text: m.content.slice(0, 1200) }],
        }));

      const normalizedMessages = normalizeConversationTurns(sanitizedMessages);
      if (normalizedMessages.length === 0) {
        console.error('[POST /api/chat] History preparation error: Normalized history has no user turns.');
        return res.status(400).json({
          error: 'Please enter a message before sending.',
        });
      }

      conversationHistory = buildHistoryForCurrentRequest(sessionId, normalizedMessages);
      console.log(
        '[POST /api/chat] Conversation history structure:',
        JSON.stringify(
          conversationHistory.map((turn, idx) => ({
            index: idx,
            role: turn.role,
            parts: (turn.parts ?? []).map((part) => ({
              keys: Object.keys(part),
              textType: typeof part.text,
              textLength: typeof part.text === 'string' ? part.text.length : 0,
            })),
          })),
          null,
          2,
        ),
      );
    } catch (historyErr) {
      console.error('[POST /api/chat] History preparation exception:', extractSanitizedErrorInfo(historyErr, 500));
      return res.status(500).json({
        error: 'Could not prepare conversation history. Please try again.',
      });
    }

    // Evaluate crisis keywords strictly on the CURRENT user message only (never merged/prior history)
    const lastRawMsg = rawMessages[rawMessages.length - 1] as
      | { role?: unknown; content?: unknown }
      | undefined;
    const currentUserMessage =
      lastRawMsg?.role === 'user' && typeof lastRawMsg.content === 'string'
        ? lastRawMsg.content
        : '';

    const matchedChatCrisisKeyword = findMatchedCrisisKeyword(currentUserMessage);
    if (matchedChatCrisisKeyword) {
      console.warn(
        `[POST /api/chat] Crisis pre-check matched before Gemini call: "${matchedChatCrisisKeyword}"`,
      );
    }

    const ai = getGeminiClient();
    if (!ai) {
      console.error('[POST /api/chat] Configuration error: GEMINI_API_KEY is missing or unset.');
      return res.status(503).json({
        error:
          'Calm Companion is not connected to an AI key yet. Please configure GEMINI_API_KEY in Settings > Secrets and try again.',
      });
    }

    // Unbuffered SSE headers (no compression middleware applies to this route)
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('Content-Encoding', 'identity');
    res.flushHeaders?.();

    const flushResponse = () => {
      (res as unknown as { flush?: () => void }).flush?.();
    };

    // Send initial SSE comment to establish unbuffered stream immediately
    res.write(': connected\n\n');
    flushResponse();

    const streamAbortController = new AbortController();
    let clientDisconnected = false;
    let firstChunkReceived = false;
    let firstChunkTimedOut = false;

    // Watch res 'close' (not req 'close', which fires as soon as the POST body is read)
    res.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        streamAbortController.abort();
        console.log(`[POST /api/chat] Client disconnected after ${Date.now() - requestStartMs}ms`);
      }
    });

    let firstChunkTimer: ReturnType<typeof setTimeout> | null = null;
    const clearFirstChunkTimer = () => {
      if (firstChunkTimer) {
        clearTimeout(firstChunkTimer);
        firstChunkTimer = null;
      }
    };

    const writeSse = (payload: unknown) => {
      if (!clientDisconnected && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
        flushResponse();
      }
    };

    const formatConfigForLog = (model: string, cfg: GenerateContentConfig) => ({
      model,
      turns: conversationHistory.length,
      temperature: cfg.temperature,
      topP: cfg.topP,
      topK: cfg.topK,
      maxOutputTokens: cfg.maxOutputTokens,
      thinkingConfig: cfg.thinkingConfig ?? null,
      safetySettings: cfg.safetySettings,
      systemInstructionChars:
        typeof cfg.systemInstruction === 'string' ? cfg.systemInstruction.length : 0,
    });

    const logFullGeminiError = (label: string, err: unknown) => {
      const info = extractSanitizedErrorInfo(err, null);
      console.error(`${label}:`, JSON.stringify(info, null, 2));
      if (err instanceof Error && err.stack) {
        console.error(`${label} stack:`, sanitizeErrorText(err.stack));
      }
    };

    const dropRejectedSamplingParam = (
      cfg: GenerateContentConfig,
      err: unknown,
    ): { nextConfig: GenerateContentConfig; dropped: string[] } | null => {
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const dropped: string[] = [];
      const nextConfig: GenerateContentConfig = { ...cfg };

      if ((msg.includes('topk') || msg.includes('top_k')) && nextConfig.topK !== undefined) {
        delete nextConfig.topK;
        dropped.push('topK');
      }
      if ((msg.includes('topp') || msg.includes('top_p')) && nextConfig.topP !== undefined) {
        delete nextConfig.topP;
        dropped.push('topP');
      }
      if (msg.includes('temperature') && nextConfig.temperature !== undefined) {
        delete nextConfig.temperature;
        dropped.push('temperature');
      }
      if (msg.includes('thinking') && nextConfig.thinkingConfig !== undefined) {
        delete nextConfig.thinkingConfig;
        dropped.push('thinkingConfig');
      }

      if (dropped.length === 0) {
        return null;
      }
      return { nextConfig, dropped };
    };

    const MAX_GEMINI_REQUESTS = 2;
    let totalGeminiRequests = 0;

    try {
      // Built through the exact same helper function and config as /api/routine
      const baseChatRequest = buildGeminiRequest({
        contents: conversationHistory,
        structuredRoutine: false,
      });
      let activeChatConfig: GenerateContentConfig = { ...baseChatRequest.config };

      let fullReply = '';
      let blockedBySafety = false;
      let shouldFallbackToGenerateContent = false;

      console.log(
        '[POST /api/chat] Gemini stream call started | config:',
        JSON.stringify(formatConfigForLog(baseChatRequest.model, activeChatConfig), null, 2),
      );

      let resolveFirstOutcome!: (outcome: 'chunk' | 'done' | 'error') => void;
      let streamError: unknown = null;
      const firstOutcomePromise = new Promise<'chunk' | 'done' | 'error'>((resolve) => {
        resolveFirstOutcome = resolve;
      });

      const streamTask = (async () => {
        try {
          const runStreamAttempt = async (cfg: GenerateContentConfig) => {
            totalGeminiRequests += 1;
            const stream = await ai.models.generateContentStream({
              model: baseChatRequest.model,
              contents: baseChatRequest.contents,
              config: {
                ...cfg,
                abortSignal: streamAbortController.signal,
              },
            });

            for await (const chunk of stream) {
              if (clientDisconnected || firstChunkTimedOut) break;
              if (isSafetyOrBlockedResponse(chunk)) {
                blockedBySafety = true;
                console.error('[POST /api/chat] Stream chunk blocked by safety or SAFETY finishReason');
                break;
              }
              const text = chunk.text;
              if (text) {
                if (!firstChunkReceived) {
                  firstChunkReceived = true;
                  clearFirstChunkTimer();
                  console.log(
                    `[POST /api/chat] First chunk received | elapsed=${Date.now() - requestStartMs}ms | chars=${text.length}`,
                  );
                  resolveFirstOutcome('chunk');
                }
                fullReply += text;
                writeSse({ text });
              }
            }
          };

          try {
            await runStreamAttempt(activeChatConfig);
          } catch (attemptErr) {
            logFullGeminiError('[POST /api/chat] generateContentStream attempt failed', attemptErr);
            // On 429, never retry, never drop params, never fallback
            if (isQuotaExceededError(attemptErr)) {
              throw attemptErr;
            }
            const selectiveRetry =
              totalGeminiRequests < MAX_GEMINI_REQUESTS &&
              !firstChunkTimedOut &&
              !firstChunkReceived &&
              !clientDisconnected
                ? dropRejectedSamplingParam(activeChatConfig, attemptErr)
                : null;
            if (selectiveRetry) {
              activeChatConfig = selectiveRetry.nextConfig;
              console.warn(
                `[POST /api/chat] Dropped rejected streaming parameter(s) [${selectiveRetry.dropped.join(', ')}] and retrying generateContentStream (request ${totalGeminiRequests + 1}/${MAX_GEMINI_REQUESTS}) | config:`,
                JSON.stringify(formatConfigForLog(baseChatRequest.model, activeChatConfig), null, 2),
              );
              await runStreamAttempt(activeChatConfig);
            } else {
              throw attemptErr;
            }
          }
          resolveFirstOutcome('done');
        } catch (err) {
          streamError = err;
          resolveFirstOutcome('error');
        }
      })();

      const firstChunkTimeoutPromise = new Promise<'timeout'>((resolve) => {
        firstChunkTimer = setTimeout(() => {
          resolve('timeout');
        }, 10_000);
      });

      const raceResult = await Promise.race<'chunk' | 'done' | 'error' | 'timeout'>([
        firstOutcomePromise,
        firstChunkTimeoutPromise,
      ]);

      clearFirstChunkTimer();

      if (raceResult === 'timeout' && !firstChunkReceived && !clientDisconnected) {
        firstChunkTimedOut = true;
        shouldFallbackToGenerateContent = totalGeminiRequests < MAX_GEMINI_REQUESTS;
        console.log(
          '[POST /api/chat] No streaming chunk within 10000ms; aborting stream for non-streaming generateContent fallback',
        );
        streamAbortController.abort();
        streamTask.catch(() => undefined);
      } else {
        await streamTask;
        if (streamError) {
          logFullGeminiError('[POST /api/chat] generateContentStream failed', streamError);
          if (isQuotaExceededError(streamError)) {
            throw streamError;
          }
          if (
            !firstChunkReceived &&
            !clientDisconnected &&
            totalGeminiRequests < MAX_GEMINI_REQUESTS
          ) {
            shouldFallbackToGenerateContent = true;
            console.log(
              '[POST /api/chat] Switching to non-streaming generateContent after streaming failure',
            );
          } else {
            throw streamError;
          }
        } else if (
          !clientDisconnected &&
          !blockedBySafety &&
          fullReply.trim().length === 0 &&
          totalGeminiRequests < MAX_GEMINI_REQUESTS
        ) {
          shouldFallbackToGenerateContent = true;
          console.log(
            '[POST /api/chat] Streaming ended empty; switching to non-streaming generateContent fallback',
          );
        }
      }

      // At most 1 fallback attempt per user action (max 2 requests total)
      if (
        !clientDisconnected &&
        !blockedBySafety &&
        shouldFallbackToGenerateContent &&
        totalGeminiRequests < MAX_GEMINI_REQUESTS
      ) {
        totalGeminiRequests += 1;
        console.log(
          `[POST /api/chat] Gemini non-streaming generateContent fallback started (request ${totalGeminiRequests}/${MAX_GEMINI_REQUESTS}) | config:`,
          JSON.stringify(formatConfigForLog(baseChatRequest.model, activeChatConfig), null, 2),
        );

        const fallbackResponse = await ai.models.generateContent({
          model: baseChatRequest.model,
          contents: baseChatRequest.contents,
          config: activeChatConfig,
        });

        if (isSafetyOrBlockedResponse(fallbackResponse)) {
          blockedBySafety = true;
          console.error('[POST /api/chat] Fallback blocked by safety or SAFETY finishReason');
        } else {
          const fallbackText = fallbackResponse.text?.trim() ?? '';
          if (fallbackText) {
            firstChunkReceived = true;
            fullReply = fallbackText;
            console.log(
              `[POST /api/chat] Fallback response received | elapsed=${Date.now() - requestStartMs}ms | chars=${fallbackText.length}`,
            );
            writeSse({ text: fallbackText });
          }
        }
      }

      let streamEndedErrored = false;

      if (!clientDisconnected) {
        if (blockedBySafety) {
          console.error('[POST /api/chat] Blocked by safety filter or SAFETY finish reason.');
          writeSse({
            showCrisisModal: true,
            reason: 'SAFETY',
          });
        } else if (fullReply.trim().length === 0) {
          console.error('[POST /api/chat] Stream and fallback ended with empty output; triggering crisis modal.');
          writeSse({
            showCrisisModal: true,
            reason: 'EMPTY',
          });
        } else {
          commitCompletedChatTurn(sessionId, conversationHistory, fullReply);
        }

        if (!res.writableEnded) {
          res.write('data: [DONE]\n\n');
          flushResponse();
        }
        console.log(
          `[POST /api/chat] Stream ended | elapsed=${Date.now() - requestStartMs}ms | requests=${totalGeminiRequests} | totalChars=${fullReply.length} | blocked=${blockedBySafety} | errored=${streamEndedErrored}`,
        );
      }
    } catch (error) {
      logFullGeminiError('[POST /api/chat] Error', error);
      if (!clientDisconnected && !res.writableEnded) {
        if (isQuotaExceededError(error)) {
          writeSse({
            error_type: 'quota_exceeded',
            error: QUOTA_EXCEEDED_MESSAGE,
          });
        } else {
          writeSse({
            error: 'Calm Companion had trouble responding. Please try sending your message again.',
          });
        }
        if (!res.writableEnded) {
          res.write('data: [DONE]\n\n');
          flushResponse();
        }
      }
      console.log(
        `[POST /api/chat] Stream ended | elapsed=${Date.now() - requestStartMs}ms | requests=${totalGeminiRequests} | errored=true`,
      );
    } finally {
      clearFirstChunkTimer();
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Psychological Check-up server listening on http://localhost:${PORT}`);
  });
}

startServer();
