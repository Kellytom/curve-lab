---
description: Copy the last reply as markdown, ready to paste into Sublime
---

`/md` puts the previous reply, as raw markdown, on the clipboard and writes a
copy to `~/notes/replies/`. The operator, 2026-11-30: "set up if possible a way
to copy your response as md so i can paste it in sublime text".

Run it **before** writing your reply, so the previous reply is the one copied:

```sh
~/bin/oc-md
```

Options, when the operator wants them:

```sh
~/bin/oc-md --skip 1     # the reply before the last (skips a "copied" confirmation)
~/bin/oc-md --count 3    # the last three replies, joined
~/bin/oc-md --list       # recent sessions, if the wrong one was picked
~/bin/oc-md --no-copy    # write the file, leave the clipboard alone
```

It prints how many words and where the file is. Reply with that one line and the
path; do not paste the reply back into the chat.

The store has two shapes — older sessions keep the text in the message body,
newer ones in `session_part` — and the script reads both. If it says the session
has no reply, run `--list` and pass `--session <id>`.
