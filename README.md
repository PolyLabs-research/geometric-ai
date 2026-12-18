# Geometric AI

**Can three examples teach a translator how two networks represent the same facts?** Two facts, each true or false, give four possible states. We matched the networks’ codes for three states and asked the translator to predict the missing match.

[Latest results](REUSE.md) · [All experiments](EXPERIMENTS.md) · [Architecture](ARCHITECTURE.md) · [Interactive guide](https://polylabs-research.github.io/geometric-ai/) · [Offline guide](https://github.com/PolyLabs-research/geometric-ai/releases/latest/download/geometric-ai.html)

[![Can three matches predict the fourth? An illustration of four states in two learned codes. Six directions of transfer and four hidden states give 24 tests.](figures/fourth-state.svg)](REUSE.md#predicting-a-missing-match)

We trained each network on all four states. In an exploratory test with scrambled starting codes, the translator passed **24/24 tests** when training encouraged both a parallelogram shape and coordinates near the ends of their range. Keeping only the second condition gave **0/24**. Each condition used three networks, six directions of exchange and four choices of which match to hide.

## What changed in the model?

- [Reusing logic results](REUSE.md#what-changed-in-the-decoder) fixed two known failures in the live decoder. All **724 earlier Yes/No decisions** stayed the same. Of those, 692 were right and 32 still used the wrong answer convention.
- [Following later instructions](EXPERIMENTS.md#f5-can-a-later-request-change-the-choice) improved selection from **32/64 to 64/64** on the previous late-reference test. On 512 fresh challenges the model selected the right item 475 times and gave the right binary answer 426 times.
- [Judging evidence](EXPERIMENTS.md#f6-what-does-the-evidence-establish) exposed a trade-off. Two readers detected all 56 controlled conflicts but sometimes confused compatible facts with contradictions. [The factuality checks](EXPERIMENTS.md#b1-where-did-the-attachment-help) found no reduction in hallucinations.

## Logic and instructions inside Gemma

In the initial experiments, we trained small networks inside a frozen Gemma 4 26B A4B decoder. One network combines the parts of a calculation. A separate controller reads the instruction and decides which result to use and how to express it.

[![Two ways of grouping the same words give opposite results. In a replay of the learned rules, the graph solved every grouping on 184 of 184 sensitive sequences and the sequential model on 66.](figures/logic-grouping.svg)](EXPERIMENTS.md#f2-when-do-the-connections-matter)

| What changed? | What we found |
| --- | --- |
| [The brackets](EXPERIMENTS.md#f2-when-do-the-connections-matter) | The graph scored **500/500** on two BIG-Bench Hard tasks. An equally trained sequential model scored **499/500**. Moving the brackets in a separate replay exposed a larger difference, shown above. |
| [The answer convention](EXPERIMENTS.md#f3-can-the-model-reverse-its-answer) | The controller chose the right word on **96/96** reversed prompts when comparing Yes and No. The requested word ranked first across the full vocabulary on **67/96**. |
| [The order of the instructions](EXPERIMENTS.md#f4-which-item-did-the-model-use) | With the unwanted item named first, selection rose from **4/64** to **64/64** on matched questions. When the decisive words came after both references, F4 scored **32/64**. [F5 revisited those cases](EXPERIMENTS.md#f5-can-a-later-request-change-the-choice). |

F1–F5 used controlled formats and supplied structure. We scored next-token choices for the logic questions. Full explanations were outside these tests.

## Visual memory

**How can a learner tell which stamps made a drawing when two sets leave exactly the same ink?** Our visual experiments test how a network builds alternative explanations, decides when to look for another and learns which one to favour.

[**Try the stamp example**](https://polylabs-research.github.io/geometric-ai/#stamps) · [Visual architecture](ARCHITECTURE.md#how-the-visual-learner-chooses-an-explanation) · [Scaling results](EXPERIMENTS.md#s1-one-large-network-or-four-small-ones)

[![Open the stamp experiment. Two sets have identical ink depths. Flipping one clue reverses their odds.](figures/visual-memory.svg)](https://polylabs-research.github.io/geometric-ai/#stamps)

Select **Depth** to compare the drawings square by square. Then flip clue **A**. The preferred explanation changes even though the ink stays the same. The browser calculates the odds for two hand-drawn sets using a supplied rule.

### What the visual learner learned

In the [visual architecture](ARCHITECTURE.md#how-the-visual-learner-chooses-an-explanation), local networks exchange information between painted squares. A global network helps propose a missing set of stamps. A verifier checks the proposal against the evidence. A separate learner uses feedback from its choices to rank the available sets.

| Question | Finding from the simulated drawings |
| --- | --- |
| Can the network fill a gap? | With global guidance it added a valid set in **92.64%** of incomplete cases. When the actual original was missing, it recovered that specific set **17.04%** of the time. |
| Can it adapt when the odds change? | After an unannounced reversal, late expected accuracy reached **70.92%** with continuing feedback and **52.03%** with preferences frozen. |
| Can it learn a relationship between clues? | On reserved drawings and unseen clue patterns, a network with eight raw inputs reached **68.29%** expected accuracy. Individual clue tests reached **61.42%** and supplying all 28 pair tests reached **71.62%**. |

[Can a learner combine three clues?](EXPERIMENTS.md#15-can-an-intermediate-bit-solve-the-three-clue-problem) A two-stage learner and a direct table both recovered the three-clue reversal rule in 96 of 96 runs. Knowing the context still left the learner with a **70.64%** expected chance of choosing the original stamp set. A majority vote exposed a limit of the two-stage design.

[Read the visual results and limitations](EXPERIMENTS.md#experiments-in-visual-memory) for the comparisons, controls and follow-up tests. These studies use a 5 × 5 simulator with known stamp shapes and an exact verifier. The offline guide illustrates the mechanism. The trained visual models and original datasets remain private.

## Earlier experiments in the interactive guide

**Which switch would you read first if you could only read two?** Three switches control a walk through 400 points. Your job is to tell whether the walk visits all 400 before returning home.

[![Open Geometric AI, in moving parts. A 400-point walk, a decision tree with two branches and four predictions on a cube.](figures/geometric-ai.svg)](https://polylabs-research.github.io/geometric-ai/)

1. [Trace the walk](https://polylabs-research.github.io/geometric-ai/#walk). Start with only `s` on. The points form three loops of 213, 117 and 70. Turn on `y` and trace again.
2. [Hide one example at a time](https://polylabs-research.github.io/geometric-ai/#learner). The learner sees switch values and yes-or-no labels. Watch which proposed rules survive as you remove evidence.
3. [Compare four learners](https://polylabs-research.github.io/geometric-ai/#compare). Pick a hidden example to compare the geometric rule, a small neural network, a greedy tree and a nearest-neighbour vote. Train the network again to see which predictions change.
4. [Change the starting corner](https://polylabs-research.github.io/geometric-ai/#quantum). Pause after one reading and count the answers still possible. For `000` the four probabilities are ½, ⅙, ⅙ and ⅙.

### What the walk learner finds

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

The checks use the guide’s own code for the stamp geometry, clue probabilities, walks, hidden examples, reversed matching and cube probabilities. They also check the limits of two-stage rules and recalculate the repair and controller tables from [aggregate counts](counts.json). No packages or build step are required. The guide covers the earlier interactive examples. The Gemma findings above summarise separate evaluations.

## Related research

[PolyLabs Research](https://polylabs-research.net/) · [Open the full interactive guide](https://polylabs-research.github.io/geometric-ai/)

[Geometric computation](https://github.com/PolyLabs-research/geometric-computation) gives the walk construction, proofs and Python checks. [Quantum Geometry](https://github.com/PolyLabs-research/quantum-geometry) explains where the classical cube model agrees with qubit predictions and where the agreement ends.
