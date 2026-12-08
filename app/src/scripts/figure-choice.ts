// app/src/scripts/figure-choice.ts — ten stars, none, and the ** chosen mark on a
// figure that is not a catalogue curve.
//
// The server has already written the stored value into the host element's data
// attributes, so the row opens on what the database holds. A click posts one field
// (the rating, or the pick) and the row says "saved", or reverts and says why not.
//
// The operator, 2026-12-08: "easiest would be to add a star 1-10 and chosen button
// to the existing pages i think..."

interface State {
  stars: number;
  chosen: boolean;
}

const REGISTRY_UID = /^c-\d{4}[a-z]?$/;

const post = async (body: Record<string, unknown>): Promise<void> => {
  // a catalogue curve already has a Note: the plates' stars and pick live there, so a
  // rating on another page is the same record, not a second one
  const uid = String(body.id || "");
  const registry = REGISTRY_UID.test(uid);
  const payload = registry
    ? {
        curves: [
          {
            uid,
            ...(body.stars !== undefined ? { importance: body.stars } : {}),
            ...(body.chosen !== undefined ? { chosen: body.chosen } : {}),
          },
        ],
      }
    : { figures: [body] };
  const response = await fetch(registry ? "/api/curve-notes" : "/api/figure-notes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error || `HTTP ${response.status}`);
  }
};

/** the row's repaint, so a fetch can fill a saved value after the first paint */
type Fill = (note: { stars?: number; chosen?: boolean }) => void;

function build(host: HTMLElement): Fill {
  const id = host.dataset.id || "";
  const page = host.dataset.page || "";
  const title = host.dataset.title || id;
  const source = host.dataset.source || undefined;
  let state: State = {
    stars: Number(host.dataset.stars || 0),
    chosen: host.dataset.chosen === "1",
  };

  const row = document.createElement("div");
  row.className = "choice-row";

  const stars = document.createElement("span");
  stars.className = "choice-stars";
  stars.setAttribute("role", "group");
  stars.setAttribute("aria-label", "rating, one to ten");

  const starButtons: HTMLButtonElement[] = [];
  for (let n = 1; n <= 10; n++) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-star";
    button.dataset.star = String(n);
    button.setAttribute("aria-label", `${n} of 10`);
    button.title = `${n} of 10`;
    starButtons.push(button);
    stars.append(button);
  }

  const none = document.createElement("button");
  none.type = "button";
  none.className = "choice-none";
  none.textContent = "none";
  none.title = "no rating";

  const chosen = document.createElement("button");
  chosen.type = "button";
  chosen.className = "choice-chosen";
  chosen.textContent = "** chosen";
  chosen.title = "the pick, not the like";
  chosen.setAttribute("aria-pressed", "false");

  const status = document.createElement("span");
  status.className = "choice-status";
  status.setAttribute("role", "status");

  row.append(stars, none, chosen, status);
  host.append(row);

  const paint = (): void => {
    starButtons.forEach((button, index) => {
      const on = index + 1 <= state.stars;
      button.textContent = on ? "★" : "☆";
      button.classList.toggle("on", on);
    });
    none.classList.toggle("on", state.stars === 0);
    chosen.classList.toggle("on", state.chosen);
    chosen.setAttribute("aria-pressed", String(state.chosen));
    host.dataset.stars = String(state.stars);
    host.dataset.chosen = state.chosen ? "1" : "0";
  };

  const busy = (on: boolean): void => {
    for (const button of [...starButtons, none, chosen]) button.disabled = on;
  };

  const save = async (change: Partial<State>): Promise<void> => {
    const before = { ...state };
    state = { ...state, ...change };
    paint();
    status.textContent = "saving…";
    status.className = "choice-status saving";
    busy(true);
    try {
      await post({ id, page, title, ...(source ? { source } : {}), ...change });
      status.textContent = "saved";
      status.className = "choice-status saved";
    } catch (error) {
      state = before;
      paint();
      status.textContent = `not saved: ${(error as Error).message}`;
      status.className = "choice-status failed";
    } finally {
      busy(false);
    }
  };

  starButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      const n = index + 1;
      void save({ stars: state.stars === n ? 0 : n });
    });
  });
  none.addEventListener("click", () => void save({ stars: 0 }));
  chosen.addEventListener("click", () => void save({ chosen: !state.chosen }));

  paint();

  return (note) => {
    state = { stars: note.stars ?? 0, chosen: note.chosen === true };
    paint();
  };
}

const fills: Array<{ id: string; fill: Fill }> = [];
let cache: Map<string, { stars: number; chosen: boolean }> | null = null;

const apply = (id: string, fill: Fill): void => {
  if (!cache) {
    fills.push({ id, fill });
    return;
  }
  const note = cache.get(id);
  if (note) fill(note);
};

/** Mount the row on one host. A page that builds cards after load calls this per card. */
export function mountFigureChoice(host: HTMLElement): void {
  apply(host.dataset.id || "", build(host));
}

for (const host of Array.from(document.querySelectorAll<HTMLElement>("[data-figure-note]"))) {
  mountFigureChoice(host);
}

// A page that draws a hundred panels cannot read a row for each on the server, so
// the unfilled hosts are filled from one read of both tables. A host the server
// already filled is left alone: its value is the same row.
if (fills.length) {
  const figureRead = fetch("/api/figure-notes")
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  const curveRead = fetch("/api/curve-notes")
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
  void Promise.all([figureRead, curveRead]).then(([figures, curves]) => {
    const byId = new Map<string, { stars: number; chosen: boolean }>();
    for (const f of (figures as { figures?: Array<{ id: string; stars: number; chosen: boolean }> } | null)?.figures ?? []) {
      byId.set(f.id, { stars: f.stars, chosen: f.chosen });
    }
    for (const c of (curves as { curves?: Array<{ uid: string; importance?: number; chosen?: boolean }> } | null)?.curves ?? []) {
      byId.set(c.uid, { stars: c.importance ?? 0, chosen: c.chosen === true });
    }
    cache = byId;
    const waiting = fills.splice(0);
    for (const { id, fill } of waiting) {
      const note = byId.get(id);
      if (note) fill(note);
    }
  });
}
