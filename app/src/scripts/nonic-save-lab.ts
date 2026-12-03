/**
 * "Save as new curve" on /nonic-lab/.
 *
 * The operator, 2026-12-01: "a name box and Save as new on /nonic-lab/", to the
 * standard in `state/DESK-STANDARD-int.md`: a real free default, the server's
 * refusal shown beside the button, and the new uid said out loud so a slow save
 * never looks like no save.
 *
 * The page does not write the database. It posts the ten points (pad pixels, y up)
 * and the typed name to `/api/nonic-lab`, which plans the record, mints the uid and
 * writes once.
 */
(() => {
  const nameBox = document.getElementById("ql-save-name") as HTMLInputElement | null;
  const button = document.getElementById("ql-save-new") as HTMLButtonElement | null;
  const status = document.getElementById("ql-save-lab-status");
  const jsonBox = document.getElementById("ql-json") as HTMLTextAreaElement | null;
  if (!nameBox || !button || !status) return;

  let points: Array<[number, number]> | null = null;
  let suggested = "";

  window.addEventListener("nonic:show", (event) => {
    const detail = (event as CustomEvent<Array<[number, number]>>).detail;
    if (!Array.isArray(detail) || detail.length !== 10) return;
    points = detail.map(([x, y]) => [x, y]);
  });

  /** The curve being edited: its uid and name, read from the save file beside the box. */
  const base = (): { uid: string; name: string } => {
    const text = jsonBox?.value || "";
    const uid = /"uid":\s*"([^"]+)"/.exec(text)?.[1] || "";
    const name = /"name":\s*"([^"]+)"/.exec(text)?.[1] || "draft";
    return { uid, name };
  };

  // a free default, filled whenever the curve on the pad changes
  const suggest = (): void => {
    const { name } = base();
    const next = `${name}-nonic`.replace(/[^a-z0-9.-]+/gi, "-").toLowerCase();
    if (!nameBox.value || nameBox.value === suggested) {
      nameBox.value = next;
      suggested = next;
    }
  };
  window.setInterval(suggest, 1200);
  suggest();

  button.addEventListener("click", async () => {
    const { uid, name } = base();
    if (!points) {
      status.textContent = "no curve on the pad yet";
      return;
    }
    const typed = nameBox.value.trim();
    if (!typed) {
      status.textContent = "type a name for the new curve";
      nameBox.focus();
      return;
    }
    button.disabled = true;
    status.textContent = "saving…";
    try {
      const response = await fetch("/api/nonic-lab", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ points, name: typed, base: uid, baseName: name }),
      });
      const body = (await response.json()) as { uid?: string; name?: string; error?: string };
      if (!response.ok || !body.uid) {
        status.textContent = body.error || `not saved (${response.status})`;
        return;
      }
      status.textContent = `saved ${body.uid} (${body.name})`;
      // the new record goes straight into the Saved list, so a page reload is not needed
      const select = document.getElementById("ql-chosen") as HTMLSelectElement | null;
      const group = document.getElementById("ql-chosen-saved");
      if (select && group && body.uid) {
        const option = document.createElement("option");
        option.value = `uid:${body.uid}`;
        option.textContent = `${body.uid} · ${body.name}`;
        group.append(option);
        select.value = option.value;
      }
      const link = document.createElement("a");
      link.href = `/plates/?uid=${body.uid}`;
      link.textContent = " see it on /plates";
      status.append(link);
    } catch (error) {
      status.textContent = `not saved: ${String((error as Error).message || error)}`;
    } finally {
      button.disabled = false;
    }
  });
})();
