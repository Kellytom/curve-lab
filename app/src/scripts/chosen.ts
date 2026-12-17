// The "chosen" mark on the plates page: one click sets the flag on the curve's
// own Note row, through the same save path as a name or an importance.
//
// The mark is ASCII: `[ ]` empty, `[**]` chosen. A failed save says so on the
// page — a highlight is not a save.

type Answer = { saved?: number; error?: string };

const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("button.chosen-mark"));
const counter = document.getElementById("chosen-count");
const statusLine = document.getElementById("chosen-status");

const say = (text: string, failed = false): void => {
  if (!statusLine) return;
  statusLine.textContent = text;
  statusLine.closest(".plates-count")?.classList.toggle("failed", failed);
};

function show(button: HTMLButtonElement, chosen: boolean, total?: number): void {
  button.setAttribute("aria-pressed", String(chosen));
  button.textContent = chosen ? "[**]" : "[ ]";
  button.title = chosen ? "[**] chosen - click to take the mark off" : "click to mark this curve [**] chosen";
  button.closest("article")?.classList.toggle("chosen", chosen);
  if (counter && typeof total === "number") counter.textContent = String(total);
}

async function save(button: HTMLButtonElement, chosen: boolean): Promise<void> {
  const uid = button.dataset.uid || "";
  const response = await fetch("/api/curve-notes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ curves: [{ uid, chosen }] }),
  });
  const answer = (await response.json().catch(() => ({}))) as Answer;
  if (!response.ok || answer.error) {
    throw new Error(answer.error || `save failed: ${response.status}`);
  }
}

async function toggle(button: HTMLButtonElement): Promise<void> {
  const uid = button.dataset.uid || "";
  const wasChosen = button.getAttribute("aria-pressed") === "true";
  const wanted = !wasChosen;
  button.disabled = true;
  // the button shows the intent at once; the counter waits for the record
  show(button, wanted);
  try {
    await save(button, wanted);
    const count = document.querySelectorAll<HTMLButtonElement>(
      'button.chosen-mark[aria-pressed="true"]',
    ).length;
    show(button, wanted, count);
    say(`${uid} ${wanted ? "marked [**] chosen" : "mark taken off"} — saved on its row`);
  } catch (error) {
    show(button, wasChosen); // put it back: an unsaved mark is not a mark
    say(`not saved: ${error instanceof Error ? error.message : String(error)}`, true);
  } finally {
    button.disabled = false;
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => void toggle(button));
}

export {};
