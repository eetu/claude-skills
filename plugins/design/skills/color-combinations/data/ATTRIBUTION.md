# Data attribution

Data: [The Dictionary of Color Combinations](https://colorcombinations.org/data/)
(colorcombinations.org), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- `palettes.csv` (378 palettes), `colors.csv` (210 named colors), and
  `collections.csv` (71 thematic collections) are the files at
  `https://colorcombinations.org/data/`, unchanged.
- `collection-members.json` is a change: it gathers the member palette slugs of
  each collection from `https://colorcombinations.org/api/collections/<slug>.json`
  into one map.
- 348 of the 378 palettes derive from the
  [`mattdesl/dictionary-of-colour-combinations`](https://github.com/mattdesl/dictionary-of-colour-combinations)
  dataset (MIT, notice below). Original source: Sanzo Wada, _A Dictionary of
  Color Combinations_, 1933 (six volumes); modern reprint by Seigensha Art
  Publishing (2010).
- The remaining 30 palettes are traditional Japanese editorial combinations
  curated by colorcombinations.org under CC BY 4.0.

## mattdesl/dictionary-of-colour-combinations

```text
The MIT License (MIT)
Copyright (c) 2020 Matt DesLauriers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE
OR OTHER DEALINGS IN THE SOFTWARE.
```
