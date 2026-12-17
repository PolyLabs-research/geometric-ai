# Geometric AI

**Which switch would you read first if you could only read two?** Three switches control a walk through 400 points. Your job is to tell whether the walk visits all 400 before returning home.

[![Open Geometric AI, in moving parts. A 400-point walk, a decision tree with two branches and four predictions on a cube.](figures/geometric-ai.svg)](https://polylabs-research.github.io/geometric-ai/)

[**Open the interactive guide**](https://polylabs-research.github.io/geometric-ai/) · [Download the offline HTML](https://github.com/PolyLabs-research/geometric-ai/releases/download/v0.1.0/geometric-ai.html) · [PolyLabs Research](https://polylabs-research.net/)

## Try the experiments

1. [Trace the walk](https://polylabs-research.github.io/geometric-ai/#walk). Start with only `s` on. The points form three loops of 213, 117 and 70. Turn on `y` and trace again.
2. [Hide one example at a time](https://polylabs-research.github.io/geometric-ai/#learner). The learner sees switch values and yes-or-no labels. Watch which proposed rules survive as you remove evidence.
3. [Compare four learners](https://polylabs-research.github.io/geometric-ai/#compare). Pick a hidden example to compare the geometric rule, a small neural network, a greedy tree and a nearest-neighbour vote. Train the network again to see which predictions change.
4. [Change the starting corner](https://polylabs-research.github.io/geometric-ai/#quantum). Pause after one reading and count the answers still possible. For `000` the four probabilities are ½, ⅙, ⅙ and ⅙.

## What the learner finds

With each input equally likely, reading `s` leaves the odds at 50–50. But it tells you **where to look next**. When `s = 0`, read `x`. When `s = 1`, read `y`. A second reading of 1 means a single loop.

We give the learner the assumption that a two-reading rule exists. It fits a fresh rule for every hidden example. Fixed orders can stop as soon as the answer is certain.

| Walk | Hidden answers recovered | Mean reads, best fixed order | Mean reads, learned rule |
| --- | ---: | ---: | ---: |
| Two branches | 8 of 8 | 2.5 | 2 |
| Three branches | 24 of 24 | 3 | 2 |

The counts measure observations. Training and running the learner take additional work. An ordinary decision tree given the same two-reading constraint can recover the same rule. These small puzzles favour a learner that knows that constraint in advance.

**Try breaking the rule.** In the three-branch walk, select **Reverse three boundary points**. Ten correct answers change while all the switch readings stay the same. The saved rule now gets 14 of 24 right.

## Run it locally

Open [`docs/index.html`](docs/index.html) in a browser with JavaScript enabled. It contains all the code and diagrams and works offline. To check the examples with Node.js, run the following command from the repository root.

```sh
node check.cjs
```

The checks run the guide’s own calculation code for the walks, the hidden examples, the reversed matching and the cube probabilities. No packages or build step are required.

## Related research

[Geometric computation](https://github.com/PolyLabs-research/geometric-computation) gives the walk construction, proofs and Python checks. [Quantum Geometry](https://github.com/PolyLabs-research/quantum-geometry) explains where the classical cube model agrees with qubit predictions and where the agreement ends.
