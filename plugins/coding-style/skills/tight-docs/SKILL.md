---
name: tight-docs
description: How documentation stays tight when every sentence in it is true — READMEs, guides, reference pages and docs sites, in any repo. Use when writing or reviewing documentation, when a page is called too long, or when asked to cut one down. Brevity's test passes every sentence of a factual page; this skill asks whether a fact belongs on this page, for this reader, and rewrites the page from a marked fact list instead of trimming sentences. Aim: a third of the prose, every kept fact one link away.
user-invocable: true
---

> **Three axes.** [[brevity]] asks whether a line informs at all.
> [[no-iteration-narration]] asks whether it describes the final model. This
> skill asks whether a true, informative line belongs _here_. Documentation
> fails the third most often.

# tight-docs

The reader stops halfway because the page answers questions they haven't asked
yet. Shortening words doesn't fix that. Deciding what the page is for does.

## The test

For each fact on a page: **does this reader need it here, to do what they came
for?**

- Yes: **here**. Keep it, in the fewest words that carry it.
- Another reader needs it, or this one later: **elsewhere**. Put it on that
  reader's page and link to it.
- Another page already says it: **repeat**. Link to its home.
- The tool says it when it matters: **tool**. Delete it.
- None of these: **drop**. It has no reader. Delete it, and list it as dropped.

## Layers

A fact lives in the layer whose reader needs it. Layers above link down to it.

| layer                                       | reader                          | holds                                         |
| ------------------------------------------- | ------------------------------- | --------------------------------------------- |
| README, landing page                        | deciding whether to try it      | what it is, why, install, a first run, links  |
| guide                                       | doing one task                  | that task's steps and the choices it meets    |
| reference                                   | looking something up            | every option, case, limit and number          |
| the tool itself (`--help`, errors, prompts) | in the middle of using the tool | flags, valid values, what went wrong, the fix |

An overview states the rule and the reference keeps the cases. "Read-only
unless you allow writes" belongs in the overview; the eight flags that widen it
belong in the reference. **Elsewhere** is often beside, not below: a fact on
the install page about the threat model belongs on the security page.

## What moves out

- **Complete lists.** An overview names the category and at most the two
  commonest members. A list of more than about four items in an overview is a
  reference table in the wrong place.
- **Qualifiers for uncommon cases.** Every "unless", "except", "on Windows" or
  "(also with `--x`)" costs every reader for the sake of a few. Put it where
  those few look.
- **Numbers and limits.** Timeouts, sizes and thresholds go in the reference.
  The overview says which kind of limit exists.
- **The mechanism, on a page about use.** How a header gets injected belongs in
  the architecture page. A guide says what the user sees.
- **What the tool already says.** If the error names the fix, the prompt
  explains the choice or `--help` lists the flags, the docs say only when you'd
  reach for the command.
- **A demo retold.** A screenshot or animation with good alt text needs a
  one-line caption at most, not a paragraph narrating it.

## Rewrite, don't trim

A page's length is mostly its structure, and shortening each sentence keeps
the structure. Rewrite from the facts instead:

1. Write the page's purpose in one sentence: who reads it, to do what, and its
   layer. A reference page keeps its own cases; it loses only facts that belong
   to another page, the tool or nobody.
2. List its facts, one per line, no prose.
3. Mark each with its outcome from [the test](#the-test), naming the page for
   **elsewhere** and **repeat**.
4. Check each mark. Add an **elsewhere** fact to its page if it isn't there
   yet; tightening one page often edits three. Run the command behind a
   **tool** fact and see that it says it.
5. Write the page from the **here** facts alone, in the order the reader needs
   them.
6. Count words before and after (`wc -w`), prose apart from tables of commands.
   Prose still over half its length probably kept **elsewhere** facts.

Example: a README of 2,786 words, every sentence true, went to 320, and every
fact stayed one link away. Part of its fact list:

- the command table: **elsewhere** (a new commands page)
- the supported runtime versions: **repeat** (install details)
- the gate's cap of 1024 connections per env: **elsewhere** (limits)
- the sandbox gets one project and nothing else of yours: **here**

## Sentences

Fix the facts first, then the sentences:

- One claim per sentence. A semicolon chain of three clauses is three sentences
  or a list.
- A parenthesis holds an aside, not a second fact. Nested ones mean the
  sentence carries too much.
- Lead with what the reader does or gets, not with the mechanism.
- Name the subject. A heading, a bullet's bold lead, a table cell and the first
  sentence after a heading, code block or figure start with a noun, never
  "It", "They" or "This". Elsewhere "it" is the last sentence's subject, or
  repeat the noun. The writer has the antecedent in mind; a reader arriving
  from a link or skimming doesn't. "It reads unless you add `write = true`." →
  "The credential reads unless you add `write = true`."
- Software acts; it doesn't perceive. No "sees", "knows" or "wants" for a
  program: "Agents know where they are" → "Agents get a briefing and can ask
  you for access."
- "You" for who acts, not on every object. Once it's clear whose thing it is,
  write "the disk", "the token". Keep "your" where ownership is the point: your
  machine as opposed to the sandbox, your token as opposed to its placeholder.
- A table cell holds a phrase. A cell that needs a sentence wants a paragraph
  somewhere else.
- One example command beats a paragraph describing its flags.

## An overview's voice

An overview says what the reader gets. "Only X" and "never Y" are invariants:
the voice of the threat model and the reference, where each is defended
beside its limits. Lifted into a feature list, they read as a suspect under
guard.

- A heading stands alone in a table of contents and names the outcome, with
  the reader as its subject where a person acts. No "Label: clause".
  "Egress control: it reaches only what you allow" → "You decide what the
  sandbox can reach".
- The restriction is the supporting sentence, not the lead. "Secrets outside:
  your tokens never enter it" → "Use your tokens without handing them over",
  then how.
- An instructions file (CLAUDE.md, AGENTS.md) is shorthand for maintainers.
  Its voice, terse invariants about components, doesn't carry into pages for
  users.
- Wording already in the repo is precedent, not a decision. A correction made
  for accuracy ("can't see your files" → "sees only the project") fixed the
  claim, not the voice; a sentence moved to another layer is rewritten for
  that layer's reader.

Checks a review can run, each hit read and not fixed blindly:

```sh
grep -rnE --include='*.md' '^(#+ |[-*] (\*\*)?|\| )?(It|Its|They|This) ' .
grep -rnE --include='*.md' '^#{1,6} [A-Z][^:=]*: ' .
```

## The ratchet

Docs grow by accretion. Each feature adds a true sentence to every page that
touches its area, and no review removes a true sentence. Stop it while writing:

- A new feature gets one home, usually a guide or the reference, and at most a
  link from above.
- The overview changes when the product's shape changes, not when it gains an
  option.

## Review posture

"Cut this to a third" is a fair review of a page without a single false
sentence. A cut lists where each fact went, dropped ones included, so nothing
disappears silently. A reference page may stay long if it is findable:
headings, tables, an index.
