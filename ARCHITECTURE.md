# Geometric AI architecture

[Read the experiments](EXPERIMENTS.md) · [Visual memory](#how-the-visual-learner-chooses-an-explanation) · [Back to Geometric AI](README.md)

## How the language model uses a calculation

Consider a true statement. The result of the calculation is the same whether the user wants “Yes” or “No” to mean true. The instruction determines which word to favour. That distinction led us to separate the calculation from the choice of how to use it.

We kept the weights of **Gemma 4 26B A4B** fixed. A newly trained component reads internal representations during the same forward pass and adds a vector to the hidden state at the last prompt position. Gemma’s existing output layer then ranks the vocabulary. The grid and logic components have different weights and handle different inputs.

| Experiment | What we supplied | What the new component learned |
| --- | --- | --- |
| [F1 · Grid](EXPERIMENTS.md#f1-what-counts-as-a-neighbour) | A 5 × 5 text layout and links between edge neighbours | Use the question and local messages to detect contact between copies of a digit |
| [F2 · Logic](EXPERIMENTS.md#f2-when-do-the-connections-matter) | A grammar, dependencies between parts of an expression and references between speakers | Combine messages into a result from examples labelled only at the final answer |
| [F3 · Controller](EXPERIMENTS.md#f3-can-the-model-reverse-its-answer) | Instruction boundaries, possible actions and labels for when to intervene | Select a calculation and map its result to the requested answer convention |
| [F4 · Item selection](EXPERIMENTS.md#f4-which-item-did-the-model-use) | The positions of “first” and “second”, punctuation boundaries and labelled choices | Compare the surrounding words to identify the requested item |
| [F5 · Later references](EXPERIMENTS.md#f5-can-a-later-request-change-the-choice) | The order of the item names and F4’s scores for phrases | Look across the instruction for words that confirm or change a choice |
| [F7.6–F7.8 · Logic repair](REUSE.md#what-changed-in-the-decoder) | Reference vectors and permitted input ranges | Return an intermediate result the next operation can use |

### From neighbouring squares to linked statements

The grid layer has **43,224 trainable parameters**. It combines a representation of the question with messages from adjacent cells. A recurrent network reads the whole grid and sends guidance back to each location. After two rounds it produces the update for Gemma.

The logic layer has **38,844 trainable parameters**. For a Boolean expression, the supplied grammar tells each operation which two values to combine. For a story, the links connect each claim to the speaker it refers to. A shared network combines the incoming messages. A recurrent network reads the final result and prepares the update after the last transformer block.

The sequential comparison receives the same symbols in the same processing order, with the same number of trainable parameters. It can use the two preceding states. The graph can use the two states that belong to the operation, even when they occurred farther apart. [The grouping test](EXPERIMENTS.md#f2-when-do-the-connections-matter) separates these two ways of passing information.

### Choosing which answer to give

F3 freezes the logic layer and adds an **8,719-parameter controller**. It reads the instruction to choose which of two results to use, whether to reverse the convention and whether to intervene at all. The test records which item it chose. Two items can have the same truth value, so a correct final answer can conceal a selection error.

F4 freezes the logic layer and the F3 controller. It replaces the item choice when the instruction names both items. It averages contextual features around each reference and applies the same learned score to both. A later version uses a supplied fallback when the two references share a punctuation span. It then compares the features at the two reference words themselves.

This fallback has a timing limit. Each word’s representation can incorporate earlier words. When the decisive information comes after both references, the two representations cannot include it. A diagnostic that supplied links to the later words tested whether the information was available elsewhere.

### Reading later instructions

F5 uses two learned attention queries with 1,540 weights between them. One query follows the item mentioned earlier in the introduction and one follows the item mentioned later. Each can look across the whole instruction. The controller combines the weights it gives each word with the earlier selector’s score for the surrounding phrase, then maps the two preferences back to the named items. We supplied the item markers and their order.

Only selection changes. The logic computation and the F3 decision about what Yes and No mean stay frozen. This is why the [revision tests](EXPERIMENTS.md#f5-can-a-later-request-change-the-choice) can show a correct change of target and a wrong final word on the same example.

### Separating support from contradiction

F6 and F7 are separate experiments on stored representations from frozen Gemma. F6 fits two readers, one for evidence supporting the claim and one for evidence contradicting it. A supplied decision rule combines their signs into four outcomes. We trained with labels for the whole set of evidence.

F7 tests when a fact contradicts a claim **under a particular rule**. One reader sees the claim and rule. Another sees the claim and observed fact. A learned interaction allows a change in the rule to reverse the effect of a fixed fact. [The comparison with a joint reader](EXPERIMENTS.md#f7-can-two-statements-both-be-true) shows when this split helps and where it fails.

### Making intermediate results reusable

The original logic network could put two internally different messages on the True side of its final decision and still combine them incorrectly at the next step. The revised operations learn to return each 16-coordinate message close enough to its reference point that a subsequent operation can use it.

The repaired decoder uses the **one-fact** operations for literals, unary steps, binary steps and the corresponding story calculations. The parser, item selector, answer convention and final update stay in place. The [two-fact translation study](REUSE.md#predicting-a-missing-match) separately tests how to connect independently learned codes. It uses a fitted affine map and supplied matches between states.

## How the visual learner chooses an explanation

Three overlapping stamps leave a single patch of ink. A learner can check whether a proposed set would make that patch. Working out which set **actually made it** is harder. The same patch can have several histories, even when the learner knows the ink depth everywhere.

[![Two ways to make the same T. Each colour is one stamp. A split square has two layers.](figures/visual-memory.svg)](https://polylabs-research.github.io/geometric-ai/#stamps)

The illustration uses two hand-drawn examples. The research model works with a bank of possible explanations and can try to construct another. The experiments change one part of that process at a time.

### From the picture to a choice

![Six stages from the evidence to a decision. The local and global networks exchange messages before the controller decides whether to try a new set.](figures/architecture.svg)

This diagram connects the studies. Study 10 compares generators, study 11 tests when to run one, and the later experiments mainly change how the learner ranks stored sets. We froze the earlier networks for those comparisons.

### 1. Keep explanations consistent with the evidence

The simulator supplies 571 ways to place a stamp of five edge-connected squares on a 5 × 5 board. A candidate explanation consists of three distinct placements, in any order. A renderer checks that their union exactly covers the ink.

The learner starts with up to eight candidate sets. A sensor can count layers at up to two painted squares. Each reading removes conflicting sets. The first answer can change which square the learner inspects next. A surviving set is possible, but it may have little chance of being the original.

### 2. Exchange information between squares

Each inked square has a 16-component local state. Its inputs include the observed depth if known, the depths predicted by memory, nearby ink and the part of the new proposal already built. Two squares have a stronger connection when more plausible individual stamps cover both. Each receiving square normalises its incoming weights.

The hybrid uses one shared update rule with a learned rank-two adjustment for each board position. A global network, called the master in the experiments, reads the mean and maximum local states and six scene measurements. It maintains 12 recurrent values and sends gains and offsets back to the local networks. Two rounds of communication precede each stamp choice. The partially built set persists across choices.

### 3. Decide whether to try, then verify

The generator learned from complete lists of compatible solutions during practice. It can propose three placements, one at a time. A separate controller estimates whether attempting a proposal will add anything useful. It receives the generator's pooled features, global state and earlier score for starting a search.

| Component | Structure | Trainable parameters |
| --- | --- | ---: |
| Hybrid generator with global guidance | Local updates, global state and stamp scoring | 5,403 |
| Study 11 controller | 51 inputs → 32 → 16 → 1, with SiLU activations | 2,209 |
| Study 14 clue network and preferences | 8 inputs → 24 → 1, plus two 14-element vectors | 269 |

The controller learns from verification outcomes. The verifier itself is a supplied rule. It checks legality, exact ink, measured depths and whether the set is new. Failed proposals leave memory unchanged. The component counts refer to separate experiments and training stages.

### 4. Learn which set to favour

Two different groupings can predict identical depths. To preserve the distinction, each set gets 14 counts of pairs of squares **within the same stamp**, grouped by absolute row and column separation. The learner centres these counts across the available sets and caps the length of each resulting vector at three. Call the vector for one set **x**.

In the two-clue experiment, eight signed inputs **z** pass through a small network to produce a single value **g**. The learner ranks candidates using two learned preference vectors **a** and **b**.

```text
q = z W + h
g = tanh(SiLU(q) · v + c)
score(x) = x · (a + g b)
```

The highest score wins. During practice the learner receives a hit or miss for its chosen set after each batch. With at least two candidates, it predicts success as `sigmoid(score(x) − log(number of candidates − 1))`. It updates the preferences and clue network using the last six batches of eligible choices. A singleton forces the only available choice. An empty memory scores a miss. Neither case trains the readout.

### 5. Combine clues in two stages

Study 15 keeps the visual model fixed and changes how the learner represents context. The first table maps a pair of clues to a single bit. The second takes only that bit and one more clue. Its output selects between two learned preferences for ranking stamp sets.

For example, suppose every active clue reverses the preference. The first table can record whether A and B differ. The second can reverse that bit if C is on. Neither the first bit alone nor C alone predicts the answer when the inputs are balanced.

The experiment supplies all 28 possible first pairs and six possible next clues per pair. The learner compares how each pair setting relates to success under different values of the other clues. It groups settings with similar effects using eight batches of experience, then selects a candidate by its predictions on four further batches. A separate comparison learns a direct three-input table. [Study 15](EXPERIMENTS.md#15-can-an-intermediate-bit-solve-the-three-clue-problem) tests which rules fit through that one-bit connection.

### What the browser calculates

The [interactive T](https://polylabs-research.github.io/geometric-ai/#stamps) illustrates the **simulator's odds**. It counts horizontal and vertical neighbours within each stamp. The first set has six of each. The second has six horizontal and eight vertical pairs. If the two clues match, the weight is 3 raised to the horizontal count minus the vertical count. The weights are 1 and 1/9. Dividing by their sum gives 90% and 10%. Flipping either clue reverses the preference.

The browser restricts the illustration to two sets and supplies the clue rule. In the study, the simulator distributes probability across **all** compatible originals, including any missing from memory. The learner sees only outcomes for its own choices. [The results](EXPERIMENTS.md#experiments-in-visual-memory) show how well it learned that relationship and when it failed.
