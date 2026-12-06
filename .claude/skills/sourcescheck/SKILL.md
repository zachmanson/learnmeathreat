---
name: sourcescheck
description: Sources check for a Learn Me a Threat post. Lists every cited claim with its source, plus uncited claims that need one, as a hand-off file Zach pastes into a Claude project holding the sources. Use when the user asks for a sources check or citation check on a post.
---

# Sources check

Builds a hand-off file. Zach verifies it in a separate Claude project that has the source documents uploaded, so this skill only maps claims to sources. It never edits the post and never judges whether a claim is true.

## Steps

1. **Get the post.** Read `src/content/posts/{name}.md` (accept the name with or without `.md`). If the name is ambiguous or missing, ask. Read `references.bib`.

2. **Map every cite.** For each `\cite{key}`, work out exactly which claims it backs. A cite can cover the whole sentence, part of it, or a run of facts before it; count a claim as cited when a reasonable reader would read the cite as covering it. Split into the smallest checkable claims: one number, date, name, quote, or protocol rule each. Done when every `\cite` in the post appears in the output with at least one claim.

3. **Find uncited claims.** List specific factual claims with no cite that a source should back: dates, numbers, quotes, firsts ("the first transaction"), how a protocol rule works. Skip general knowledge and anything an earlier post in the series explains (check the earlier post before skipping).

4. **Write the file** to `.scratch/sources-check/{name}.md` in the format below. Quote the post's wording exactly. Follow the user's writing rules in all of it: no em dashes.

5. **Report** the file path, the counts of cited and uncited claims, and which cited sources Zach will need to find a copy of to upload (web pages, BIPs, forum posts, books).

## Output format

```
# Sources check: {post title}

You have the cited sources uploaded in this project. Check each claim below against the named source only. For each one give:
- **Verdict:** Supported / Partly supported / Not found in source / Contradicted
- **Evidence:** a short quote from the source, with page, section, or line
- **Note:** only when the post's wording goes beyond the source (wrong scope, wrong variant, stronger than the source says, wrong number or date). The post is written for beginners, so a simplification that leaves out detail is fine; flag it only when it would make the reader believe something false.

For the uncited claims at the end, say whether any uploaded source covers them, and quote it if so.

## Sources
- `Key`: author, title, year, URL (from references.bib)

## Cited claims

### 1. `Key` (section: "{heading}")
**Post says:** "{exact sentence}"
**Claims to check:**
- 1a. {one specific fact}
- 1b. {one specific fact}

## Uncited claims
- U1. (section: "{heading}") "{exact sentence}". Needs a source for: {the specific fact}
```
