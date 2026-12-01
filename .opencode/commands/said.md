---
description: Your recent messages, newest first, exactly as said — ready to paste into a new chat
---

Run this and print its output verbatim in a fenced block, with no editing:

    ~/bin/said --md 10

Then add one line under it: newest first; `said 30` gives thirty, `said --all`
includes every project and helper chat.

Do not summarise, reword, reorder or "clean up" the messages. They are the
operator's own words, and the reason for copying them is that the words are
exact. Do not add commentary between the messages.

The page is http://127.0.0.1:4321/said/ and is refreshed with
`~/bin/said --push 30`. The file it writes, `data/said.json`, is gitignored: the
history is personal and never enters the repository.
