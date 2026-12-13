import { useEffect, useId, useRef, useState } from "react";
import { CATEGORY_META } from "../data/categories";
import { placeById } from "../data/places";
import type { ChatMessage, ChatResponse, UserLocation } from "../types";

const STARTERS = [
  "Best seafood near Fort Kochi?",
  "What's open on Sunday?",
  "How does the Water Metro work?",
  "Quick evening food loop from AZZA",
] as const;

interface Turn extends ChatMessage {
  id: number;
  model?: string;
  placeIds?: string[];
}

interface AskKochiProps {
  open: boolean;
  selectedPlaceId: string | null;
  userLocation: UserLocation | null;
  onOpenChange: (open: boolean) => void;
  onSelectPlace: (id: string) => void;
}

export function AskMark() {
  return (
    <svg className="ask-mark" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4 2.8h8.4A2.8 2.8 0 0 1 15.2 5.6v4.3a2.8 2.8 0 0 1-2.8 2.8H8.1l-2.8 2.4v-2.4H4A2.8 2.8 0 0 1 1.2 9.9V5.6A2.8 2.8 0 0 1 4 2.8Z"
      />
      <circle cx="6.1" cy="8" r="0.9" fill="var(--paper)" />
      <circle cx="9" cy="8" r="0.9" fill="var(--paper)" />
      <circle cx="11.9" cy="8" r="0.9" fill="var(--paper)" />
    </svg>
  );
}

function formatIst(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h12",
  }).format(date);
}

function modelLabel(model: string): string {
  const id = model.toLowerCase();
  if (id.includes("nemotron-3-ultra")) return "Nemotron 3 Ultra";
  if (id.includes("nemotron-3.5-lightning")) return "Nemotron 3.5 Lightning";
  const leaf = model.split("/").pop() ?? model;
  return leaf.replace(/:free$/i, "");
}

function chipLabel(name: string): string {
  const stripped = name.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return stripped || name;
}

export function AskKochi({
  open,
  selectedPlaceId,
  userLocation,
  onOpenChange,
  onSelectPlace,
}: AskKochiProps) {
  const titleId = useId();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState("");
  const nextId = useRef(1);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(open);

  useEffect(() => {
    if (!wasOpen.current && open) inputRef.current?.focus();
    if (wasOpen.current && !open) {
      const launcher = document.getElementById("ask-kochi-open");
      const sheet = document.getElementById("ask-kochi-sheet");
      const visible =
        launcher && launcher.getClientRects().length > 0 ? launcher : sheet;
      visible?.focus();
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    const log = logRef.current;
    if (!open || !log) return;
    log.scrollTop = turns.length === 0 && !pending && !error ? 0 : log.scrollHeight;
  }, [open, turns, pending, error]);

  useEffect(() => {
    if (!open) return;
    const root = panelRef.current;
    if (!root) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = [...root.querySelectorAll<HTMLElement>("button, textarea")].filter(
        (element) => !element.hasAttribute("disabled"),
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    root.addEventListener("keydown", onKey);
    return () => root.removeEventListener("keydown", onKey);
  }, [open, turns, pending, error]);

  async function ask(history: ChatMessage[]) {
    setPending(true);
    setError(null);
    setLive("Asking Kochi.");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          selectedPlaceId: selectedPlaceId ?? undefined,
          clientTimeIst: formatIst(new Date()),
          ...(userLocation ? { userLocation } : {}),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | (ChatResponse & { error?: string })
        | { error?: string }
        | null;
      if (!response.ok || !data || !("reply" in data) || typeof data.reply !== "string") {
        const message =
          data && typeof data.error === "string" && data.error.trim()
            ? data.error
            : "The guide could not answer just now. Try again in a moment.";
        setError(message);
        setLive(message);
        return;
      }
      const placeIds = Array.isArray(data.mentionedPlaceIds)
        ? data.mentionedPlaceIds.filter((id): id is string => typeof id === "string" && Boolean(placeById(id)))
        : [];
      const model = typeof data.model === "string" ? data.model : "";
      const answerId = nextId.current++;
      setTurns((current) => [
        ...current,
        { id: answerId, role: "assistant", content: data.reply, model, placeIds },
      ]);
      setLive(data.reply);
    } catch {
      const message = "The connection dropped. Try again.";
      setError(message);
      setLive(message);
    } finally {
      setPending(false);
    }
  }

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    const history: ChatMessage[] = [
      ...turns.map(({ role, content }) => ({ role, content })),
      { role: "user", content: trimmed },
    ];
    const userId = nextId.current++;
    setTurns((current) => [...current, { id: userId, role: "user", content: trimmed }]);
    setDraft("");
    void ask(history);
  }

  function retry() {
    if (pending) return;
    const history = turns.map(({ role, content }) => ({ role, content }));
    if (history.length === 0 || history[history.length - 1]?.role !== "user") return;
    void ask(history);
  }

  return (
    <>
      <button
        type="button"
        id="ask-kochi-open"
        className="ask-launcher"
        aria-expanded={open}
        aria-controls="ask-kochi"
        aria-haspopup="dialog"
        onClick={() => onOpenChange(true)}
      >
        <AskMark />
        <span className="ask-launcher-label">Ask Kochi</span>
      </button>
      <p className="sr-only" aria-live="polite">
        {live}
      </p>
      {open ? (
        <section
          ref={panelRef}
          id="ask-kochi"
          className="ask-panel"
          role="dialog"
          aria-labelledby={titleId}
        >
          <header className="ask-head">
            <div>
              <h2 id={titleId} className="ask-title">
                Ask Kochi
              </h2>
              <p className="ask-kicker">30 stops on this map · scooty weekend</p>
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label="Close Ask Kochi"
              onClick={() => onOpenChange(false)}
            >
              ×
            </button>
          </header>

          <div className="ask-log" ref={logRef}>
            {turns.length === 0 && !pending ? (
              <div className="ask-hello">
                <p>Ask about food, hours, the boat, or a scooty loop from AZZA.</p>
                <ul className="ask-starters">
                  {STARTERS.map((prompt) => (
                    <li key={prompt}>
                      <button type="button" onClick={() => submit(prompt)} disabled={pending}>
                        {prompt}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {turns.map((turn) =>
              turn.role === "user" ? (
                <div key={turn.id} className="ask-row is-user">
                  <p className="ask-bubble">{turn.content}</p>
                </div>
              ) : (
                <div key={turn.id} className="ask-row is-assistant">
                  <div className="ask-answer">
                    <p className="ask-bubble">{turn.content}</p>
                    {turn.model ? (
                      <p className="ask-badge">
                        via <span title={turn.model}>{modelLabel(turn.model)}</span>
                      </p>
                    ) : null}
                    {turn.placeIds && turn.placeIds.length > 0 ? (
                      <div className="ask-chips">
                        {turn.placeIds.map((id) => {
                          const place = placeById(id);
                          if (!place) return null;
                          const meta = CATEGORY_META[place.category];
                          return (
                            <button
                              key={id}
                              type="button"
                              className="ask-chip"
                              onClick={() => onSelectPlace(id)}
                            >
                              <span className="ask-chip-dot" style={{ backgroundColor: meta.color }} />
                              {chipLabel(place.name)}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              ),
            )}

            {pending ? (
              <div className="ask-row is-assistant">
                <p className="ask-typing" role="status">
                  <span />
                  <span />
                  <span />
                  <span className="sr-only">Asking Kochi</span>
                </p>
              </div>
            ) : null}

            {error ? (
              <div className="ask-error" role="alert">
                <p>{error}</p>
                <button type="button" onClick={retry}>
                  Try again
                </button>
              </div>
            ) : null}
          </div>

          <form
            className="ask-composer"
            onSubmit={(event) => {
              event.preventDefault();
              submit(draft);
            }}
          >
            <label className="sr-only" htmlFor="ask-kochi-input">
              Question for Ask Kochi
            </label>
            <textarea
              ref={inputRef}
              id="ask-kochi-input"
              rows={2}
              maxLength={2000}
              value={draft}
              placeholder="Ask about food, hours, the boat…"
              disabled={pending}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submit(draft);
                }
              }}
            />
            <button type="submit" className="ask-send" disabled={pending || draft.trim() === ""}>
              Send
            </button>
          </form>
        </section>
      ) : null}
    </>
  );
}
