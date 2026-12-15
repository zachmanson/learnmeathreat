---
name: sourcescheck
description: Sources check for a Learn Me a Threat post. Checks every cited claim against the text of its source, looking up public sources (BIPs, forum posts, open books, code, transactions) directly, and writes a hand-off file only for sources that aren't public, for Zach's Claude project. Use when the user asks for a sources check or citation check on a post.
---

# Sources check

Checks that each cite in a post really backs the claim next to it. Claude checks every source it can read in full for free. Zach checks the rest in a separate Claude project that has the PDFs uploaded (textbooks, paywalled papers). This skill never edits the post: it reports fixes and Zach decides.

## Steps

1. **Get the post.** Read `src/content/posts/{name}.md` (accept the name with or without `.md`). If the name is ambiguous or missing, ask. Read `references.bib`.

2. **Map every cite.** For each `\cite{key}`, work out exactly which claims it backs. A cite can cover the whole sentence, part of it, or a run of facts before it; count a claim as cited when a reasonable reader would read the cite as covering it. Split into the smallest checkable claims: one number, date, name, quote, or protocol rule each. Done when every `\cite` in the post appears in the output with at least one claim.

3. **Find uncited claims.** List specific factual claims with no cite that a source should back: dates, numbers, quotes, firsts ("the first transaction"), how a protocol rule works. Skip general knowledge and anything an earlier post in the series explains (check the earlier post before skipping).

4. **Fetch the sources.** Download the full original text of every cited source that is legally free to read, into the scratchpad.
   - BIPs: `https://raw.githubusercontent.com/bitcoin/bips/master/bip-NNNN.mediawiki`
   - *Mastering Bitcoin*: `bitcoinbook/bitcoinbook` on GitHub, on the branch of the cited edition (2nd: `second_edition_print_1`, `second_edition_print3`)
   - Bitcoin Core code: `bitcoin/bitcoin` on GitHub
   - Real transactions: `https://mempool.space/api/tx/{txid}`
   - Papers: the author's copy, ePrint, or arXiv. Check that it's the cited version.

   A source goes to the hand-off file instead when it is paywalled, a textbook with no legal free copy, or fails to download. Never use pirated copies, and never stand in a summary or search snippet for the source.

5. **Check the public ones.** Give every claim a verdict: Supported / Partly supported / Not found in source / Contradicted.
   - The verdict comes only from the cited source's text, with a short exact quote and where it is. Never fill a gap from memory or from another source.
   - "Not found" needs a search of the whole source, not one section.
   - Keep two questions apart: does the cited source say it, and is it true? If the cited source fails but another public source backs the claim, the verdict stays as it is, and the fix names the better source with its own quote.
   - The posts are written for beginners. A simplification that leaves out detail is fine; note it only when it would make the reader believe something false.
   - For uncited claims, say which source backs each one, quoted the same way, or that none was found.

6. **Write the files.** No em dashes. Quote the post's wording exactly.
   - `.scratch/sources-check/{name}.md`: results, problems first.
   - `.scratch/sources-check/{name}-handoff.md`: only when some sources aren't public. Same claim list, for those sources only, opening with the instructions below.

7. **Report** the problems and the fix proposed for each, the verdict counts, and which PDFs (if any) Zach needs to upload. Ask before changing the post or `references.bib`.

## Results format

```
# Sources check: {post title}

Checked {date}. Sources read: {key, exact URL or branch}

## Needs fixing
### {n}. `Key` (section: "{heading}"): {verdict}
**Post says:** "{exact sentence}"
**Source says:** "{exact quote}" ({where})
**Fix:** {reword, change the cite, or add a cite}

## Cited claims
| # | Cite, section | Claim | Verdict | Evidence |

## Uncited claims
| # | Section | Claim | Source that backs it, with quote |
```

## Hand-off instructions

```
# Sources check hand-off: {post title}

You have the cited sources uploaded in this project. Check each claim below against the named source only. For each one give:
- **Verdict:** Supported / Partly supported / Not found in source / Contradicted
- **Evidence:** a short quote from the source, with page, section, or line
- **Note:** only when the post's wording goes beyond the source. The post is written for beginners, so a simplification that leaves out detail is fine; flag it only when it would make the reader believe something false.

## Sources
- `Key`: author, title, edition, year

## Cited claims
### 1. `Key` (section: "{heading}")
**Post says:** "{exact sentence}"
**Claims to check:**
- 1a. {one specific fact}
```
