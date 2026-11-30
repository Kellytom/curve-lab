// The "chosen" mark on the plates page: one POST per click, and the button
// carries the state it just set. No rules live in the .astro file.
//
// The mark is ASCII `**`: a star is a like, `**` is the pick.

type Answer = { curves?: { uid: string }[]; error?: string };

const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("button.chosen"));
const counter = document.getElementById("chosen-count");

function show(button: HTMLButtonElement, chosen: boolean, total: number): void {
  button.setAttribute("aria-pressed", String(chosen));
  button.textContent = chosen ? "[**]" : "[ ]";
  button.title = chosen ? "[**] chosen - click to take the mark off" : "click to mark this curve [**] chosen";
  button.closest("article")?.classList.toggle("chosen", chosen);
  if (counter) counter.textContent = String(total);
}

async function toggle(button: HTMLButtonElement): Promise<void> {
  const uid = button.dataset.uid || "";
  button.disabled = true;
  try {
    const response = await fetch("/api/chosen", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ uid, name: button.dataset.name || "" }),
    });
    const answer = (await response.json()) as Answer;
    if (!response.ok || answer.error) {
      throw new Error(answer.error || `http ${response.status}`);
    }
    const curves = answer.curves || [];
    show(button, curves.some((one) => one.uid === uid), curves.length);
  } catch (error) {
    // A click that did not save must say so on the button, not only in the console.
    button.title = `not saved: ${error instanceof Error ? error.message : String(error)}`;
    const status = document.getElementById("chosen-status");
    if (status) status.textContent = `not saved: ${button.title}`;
  } finally {
    button.disabled = false;
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => void toggle(button));
}
