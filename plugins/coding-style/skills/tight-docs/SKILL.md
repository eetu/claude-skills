---
name: tight-docs
description: How documentation stays short and readable — READMEs, guides, reference pages and docs sites, in any repo. Use when writing, reviewing or cutting docs, when a page is called too long, or when docs read as compressed or voiceless. Decides which facts belong on a page for its reader, moves the rest a link away, and keeps what stays in full sentences.
user-invocable: true
---

> **Three skills, four questions.** [[brevity]] asks whether a line informs at
> all, and [[no-iteration-narration]] whether it describes the final model.
> This skill asks whether a true, informative line belongs _here_, and whether
> the lines that stay read as if a person wrote them. Brevity's "fewer words,
> same information" is for commits, PRs and changelogs. A docs page gets
> shorter by moving facts, not by squeezing the sentences that stay.

# tight-docs

The reader stops halfway because the page answers questions they haven't asked
yet. Shortening words doesn't fix that, but deciding what the page is for does.

## The test

For each fact on a page, ask: **does this reader need it here, to do what they
came for?**

- If yes, it stays **here**, written in full sentences ([Voice](#voice)).
- If another reader needs it, or this one later, it goes **elsewhere**. Put it
  on that reader's page and link to it.
- If another page already says it, it is a **repeat**. Link to its home.
- If the tool says it when it matters, it belongs to the **tool**. Delete it.
- If none of these apply, **drop** it, because it has no reader. Delete it and
  list it as dropped.

## Layers

A fact lives in the layer whose reader needs it, and the layers above link down
to it.

| layer                                       | reader                          | holds                                         |
| ------------------------------------------- | ------------------------------- | --------------------------------------------- |
| README, landing page                        | deciding whether to try it      | what it is, why, install, a first run, links  |
| guide                                       | doing one task                  | that task's steps and the choices it meets    |
| reference                                   | looking something up            | every option, case, limit and number          |
| the tool itself (`--help`, errors, prompts) | in the middle of using the tool | flags, valid values, what went wrong, the fix |

An overview states the rule and the reference keeps the cases. "Read-only
unless you allow writes" belongs in the overview, and the eight flags that widen
it belong in the reference. **Elsewhere** is often beside rather than below, so
a fact on the install page about the threat model belongs on the security page.

## The live demo link

A project that runs in the browser and is deployed somewhere public links to it
right under the README's title, with nothing else on the line:

```md
# dab

**▶ [Live demo](https://eetu.github.io/dab/)**
```

The tagline, badges, screenshots and other ways to try it come after the link.
What the demo can and can't do belongs further down the page. The same URL goes
in the repository's website field (`gh repo edit --homepage <url>`) and under the
title of the npm package's README, if the demo shows that package.

A GitHub Pages site is not always a demo. An iOS app's support page, for example,
doesn't get this link.

## What moves out

- **Complete lists.** An overview names the category and at most the two
  commonest members. A list of more than about four items in an overview is a
  reference table in the wrong place.
- **Qualifiers for uncommon cases.** Every "unless", "except", "on Windows" or
  "(also with `--x`)" costs every reader for the sake of a few. Put it where
  those few look.
- **Numbers and limits.** Timeouts, sizes and thresholds go in the reference,
  and the overview says which kind of limit exists.
- **The mechanism, on a page about use.** How a header gets injected belongs in
  the architecture page, while a guide says what the user sees.
- **What the tool already says.** If the error names the fix, the prompt
  explains the choice or `--help` lists the flags, the docs say only when you'd
  reach for the command.
- **A demo retold.** A screenshot or animation with good alt text needs a
  one-line caption at most, not a paragraph narrating it.

## Rewrite, don't trim

A page's length is mostly its structure, and shortening each sentence keeps the
structure. Rewrite from the facts instead:

1. Write the page's purpose in one sentence that says who reads it, to do what,
   and its layer. A reference page keeps its own cases and loses only the facts
   that belong to another page, the tool or nobody.
2. List its facts, one per line. The list is notes, not prose.
3. Mark each with its outcome from [the test](#the-test), naming the page for
   **elsewhere** and **repeat**.
4. Check each mark. Add an **elsewhere** fact to its page if it isn't there
   yet, which means tightening one page often edits three. Run the command
   behind a **tool** fact and see that it says it.
5. Write the page from the **here** facts alone, in the order the reader needs
   them and in full sentences.
6. Count words before and after (`wc -w`), leaving out tables of commands. If
   the prose is still over half its old length, check the marks again, since it
   probably kept **elsewhere** facts. If the marks are right, so is the length.

Example: a README of 2,786 words, every sentence true, went to 320 because most
of its facts belonged on other pages, and each of them stayed one link away.
Part of its fact list:

- the command table: **elsewhere** (a new commands page)
- the supported runtime versions: **repeat** (install details)
- the gate's cap of 1024 connections per env: **elsewhere** (limits)
- the sandbox gets one project and nothing else of yours: **here**

## Sentences

Fix the facts first, then the sentences.

- One point per sentence. A claim and its reason or condition make one point,
  so join them with "because", "so" or "unless". Three independent clauses
  chained on semicolons are three sentences or a list.
- A parenthesis holds an aside, not a second fact. Nested ones mean the
  sentence carries too much.
- Lead with what the reader does or gets rather than with the mechanism.
- Name the subject. A heading, a bullet's bold lead or a table cell never opens
  with "It", "They" or "This", and neither does the first sentence after a
  heading, code block or figure. That sentence names its subject and is still a
  full sentence, lead-ins to code blocks included. Elsewhere "it" is the last
  sentence's subject, or the noun is repeated. The writer has the antecedent in
  mind, but a reader arriving from a link or skimming doesn't. "It reads unless
  you add `write = true`." → "The credential reads unless you add
  `write = true`."
- Software acts but doesn't perceive, so a program never "sees", "knows" or
  "wants". "Agents know where they are" → "Agents get a briefing and can ask
  you for access."
- Keep "you" for what the reader does (you pull, you approve), and use plain
  nouns for things (the host, the project folder, the SSH agent). "Your" on
  every noun reads as a pitch and blurs who owns what, since a Codespaces token
  is GitHub's and a team's credentials may be the company's. Keep "your" where
  ownership is the point, as with your machine against the sandbox, or your
  token against its placeholder.
- A table cell holds a phrase, and the field's standard terms fit there ("two-way
  bind mount", "rule-based egress control"). A cell that needs a sentence wants
  a paragraph somewhere else.
- One example command beats a paragraph describing its flags.

## Voice

A page cut by facts stays readable. A page cut by squeezing every sentence the
same way reads as text compressed by rule, and no voice comes through. The
sentences that stay should be ones a person would say.

- Prose is made of sentences, each with a subject and a verb, and with the
  articles and connectives a person would use. "Each task in an env of its own:
  envs share no files" → "Give each task a separate env, because envs share no
  files."
- Connectives carry the logic. "Because", "so", "but", "while" and "which" say
  how two facts relate, whereas a colon only says that they do. Use a colon
  where a list or an example follows a complete sentence.
- No device should run through every line. A possessive on every noun, one
  sentence frame ("Past X, Y"), a favourite word ("own") or a colon in every
  sentence is fine once and a tic when it repeats. Swapping it everywhere for
  another device ("your" → "the developer's") keeps the tic, and so does
  rotating synonyms, because a term keeps one name throughout. The tic is
  usually a word that carries nothing, so delete it or restructure the
  sentence.
- Vary the rhythm. A paragraph of short declaratives, all the same length, is
  the same symptom as a paragraph of colons.
- Prefer plain words to coined compressions, which save words by making the
  reader decode them. "Changes judged file by file" → "umpio compares each
  changed file with your copy". "A folder here belongs to one env" → "A folder
  on your machine can belong to only one env." The field's terms belong in
  table cells and in names that readers search for, while a sentence says what
  the thing does.
- Table style stays in tables. Prose that reads as a row of cells ("Docker
  inside: no. Root: sudo.") becomes sentences, or moves into the table.
- A measurement says who or what measured it, how and when ("on an M4 Pro with 5
  CPUs, the faster of two runs, December 2026"). Write "I timed …" only on a
  page with one named author who made the measurement.
- Read it aloud. A sentence nobody would say to a colleague is compressed,
  whatever its word count.

One paragraph, before:

> Each task in an env of its own: envs share no files or network, and runs in
> different envs don't wait on each other. A folder here belongs to one env, so
> envs for tasks side by side clone the repository inside instead, and each task
> pushes its work as a branch.

After:

> To run several tasks at the same time, give each one a separate env. Envs
> share no files or network, and a run in one env never waits for a run in
> another. A folder on your machine can belong to only one env, so for tasks
> side by side the envs clone the repository instead, and each task pushes its
> work as a branch.

## An overview's voice

An overview says what the reader gets. "Only X" and "never Y" are invariants,
which is the voice of the threat model and the reference, where each one is
defended beside its limits. Lifted into a feature list, they read as a suspect
under guard.

- A heading stands alone in a table of contents and names the outcome, never as
  "Label: clause". Where a person acts, the reader can be its subject, as in
  "Egress control: it reaches only what you allow" → "You decide what the
  sandbox can reach". That doesn't mean every heading, and a noun phrase such as
  "What the sandbox can reach" works as well.
- The restriction supports the lead rather than being it. "Secrets outside:
  your tokens never enter it" → "Code inside uses tokens it never holds",
  followed by how.
- An instructions file (CLAUDE.md, AGENTS.md) is shorthand for maintainers. Its
  voice, terse invariants about components, doesn't carry into pages for users.
  Terse still names its subjects, because an agent copies the voice of a file it
  reads every session.
- Wording already in the repo is precedent, not a decision. A correction made
  for accuracy ("can't see your files" → "gets only a copy of the project")
  fixed the claim but not the voice, and a sentence moved to another layer is
  rewritten for that layer's reader.

Checks a review can run, with each hit read and not fixed blindly:

```sh
# a heading, bullet, cell or sentence opening on a pronoun
grep -rnE --include='*.md' '^(#+ |[-*] (\*\*)?|\| )?(It|Its|They|This) ' .
# "Label: clause" headings
grep -rnE --include='*.md' '^#{1,6} [A-Z][^:=]*: ' .
# per page, highest last; weigh each count by the page's length (wc -w)
grep -rcE --include='*.md' '[a-z]: [a-z]' . | sort -t: -k2 -n   # colons joining clauses
grep -rciwE --include='*.md' 'your|own' . | sort -t: -k2 -n     # "your" and "own"
```

## The ratchet

Docs grow by accretion, as changelogs do under [[brevity]]'s ratchet. Each
feature adds a true sentence to every page that touches its area, and no review
removes a true sentence. Stop it while writing:

- A new feature gets one home, usually a guide or the reference, and at most a
  link from above.
- The overview changes when the product's shape changes, not when it gains an
  option.

## Review posture

A page without a single false sentence can still be too long, because its
length comes from facts on the wrong page. A cut lists where each fact went,
dropped ones included, so nothing disappears silently. A reference page may
stay long if it is findable through headings, tables and an index.
