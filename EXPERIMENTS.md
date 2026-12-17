# Experiments in visual memory

[Explore the example](https://polylabs-research.github.io/geometric-ai/#stamps) · [See the architecture](ARCHITECTURE.md) · [Back to Geometric AI](README.md)

**17 December 2026** · PolyLabs Research

A single drawing can have many correct reconstructions. We tested whether a learner can add a missing one, decide when another attempt is worthwhile and learn which reconstruction is most likely to be the original.

All the drawings are simulated on a 5 × 5 grid. The learner has a fixed stamp vocabulary, a known renderer and an exact check for new proposals. Results below come from separate experiments with different scoring rules. They describe performance in this simulator.

## 10. Can a network fill a gap in memory?

We compared networks on the same images, initial memories and depth readings. Of 4,800 unseen drawings, 4,771 retained at least one explanation. Among those, 1,892 had a gap and 2,879 already held every compatible set. We tested three fits of each architecture.

A **repair** requires choosing to search and producing a new, valid set in one attempt. The balanced score averages the repair rate on incomplete memories and the stop rate on complete memories, giving each group equal weight.

| Architecture | Gaps repaired | Complete memories left alone | Balanced score |
| --- | ---: | ---: | ---: |
| Shared local update | 89.98% | 91.98% | 90.98% |
| Independent location specialists | 86.31% | 91.65% | 88.98% |
| Hybrid with links reassigned at random | 80.04% | 89.54% | 84.79% |
| Hybrid with geometric links | 90.59% | 90.74% | 90.66% |
| Wider hybrid | 90.75% | 91.17% | 90.96% |
| Hybrid with global guidance | **92.64%** | 90.99% | **91.81%** |

Global guidance improved the balanced score by 1.15 percentage points over the plain hybrid. The paired 99% bootstrap interval was 0.57 to 1.75 points across drawings, conditional on the trained fits. The shared network was best at leaving complete memories alone.

**Did it recover the original?** On the 1,326 drawings where the actual original was missing, the guided hybrid recovered that specific set 17.04% of the time. Many other valid repairs were possible. In a separate exploratory test we deleted one entry from a complete memory. Across 1,883 deletions on 786 drawings, the model stopped before deletion and repaired afterwards in only 18.08% of comparisons, weighting each drawing equally.

## 11. When is another attempt worth making?

We froze the generator and trained a controller to predict whether its next attempt would produce a verified addition. A fresh test left 4,775 nonempty memories. Three fits gave 14,325 opportunities to try.

| Policy | Attempts | Valid additions | Share of available additions |
| --- | ---: | ---: | ---: |
| Always try | 14,325 | 5,394 | 100% |
| Earlier score with a recalibrated threshold | 9,718 | 5,394 | 100% |
| Controller trained on paired memories | 8,780 | 5,380 | 99.74% |

The paired controller skipped 38.71% of attempts and missed 14 obtainable additions. We counted attempts. Runtime also depends on the cost of the controller. When given the same attempt budget, a controller trained on ordinary cases alone kept all 5,394 additions. The comparison gives no clear advantage to paired training on these cases.

## 12. Can the learner adapt when the odds reverse?

For 24 batches, the simulator favoured explanations with one orientation of connections within stamps. For the next 24 it favoured the other. We kept the evidence fixed across paired worlds and gave the learner only the success or failure of each choice. Each batch contained 100 drawings. The underlying generator stayed fixed.

**Expected accuracy** is the simulator's probability that the chosen set was the original, averaged over all drawings. The simulator accounts for compatible sets absent from memory. Only the evaluator knows the probabilities. The learner gets a sampled hit or miss.

| Selector | Last 12 batches before change | First batch after | Last 12 batches after |
| --- | ---: | ---: | ---: |
| Random stored set | 59.74% | 60.46% | 59.83% |
| Geometry preferences frozen at the change | 70.77% | 52.77% | 52.03% |
| Geometry preferences still learning | 70.77% | 52.77% | **70.92%** |

The late gain over freezing was 18.89 percentage points, with a paired 95% simulation interval of 18.70 to 19.08. The corresponding observed hit rates were 70.82% and 52.07%.

On 4,800 further drawings, steering the generator with the adapted preference increased the expected chance of newly finding the original from 4.83% to 7.73%. The fraction of drawings getting **any** valid addition fell from 33.22% to 29.02%.

## 13. Can the learner revise one context without disturbing another?

Two contexts had different preferences. One of eight clues identified the context. In a follow-up with randomly timed changes, a warning could trigger a rebuild from the last two batches of outcomes. We measured the first six batches after each change with a reliable clue.

| Response | Expected accuracy in changed context | Expected accuracy in stable context | Stable choices altered |
| --- | ---: | ---: | ---: |
| Ordinary learning | 63.93% | 69.96% | 118 |
| Rebuild the indicated side | **66.09%** | 69.87% | 114 |
| Rebuild both sides | 66.03% | 69.17% | 3,617 |

The last column compares decisions with a matched world where nothing changed. It covers 29,371 choices with competing sets in the stable context. A changed choice can help, hurt or leave the odds unchanged.

When the clue was wrong 10% of the time, even the targeted response changed 15.05% of stable choices. In a separate three-clue comparison, pooling independently noisy clues reduced that rate from 15.96% to 5.21%. Pooling clues with identical errors changed no decisions.

## 14. Can two individually uninformative clues become useful together?

The source now depends on whether two of eight clues agree. The network receives the eight values without a list of pairs. Each of 32 simulated histories uses three frozen generator fits and 36 batches of 128 drawings. Half of the 256 clue patterns are held out throughout each history. A different pair becomes relevant after batch 12 and the first pair returns after batch 24.

| Learner | Expected accuracy, batches 9–12 | Reserved drawings and unseen patterns after batch 12 |
| --- | ---: | ---: |
| Eight individual clue tests | 60.31% | 61.42% |
| Nonlinear network with raw clues | **67.17%** | **68.29%** |
| All 28 pair tests supplied | 70.36% | 71.62% |

The raw network gained 6.86 percentage points over individual tests in batches 9–12. The paired 95% simulation interval was 6.49 to 7.23 points, resampling whole histories. Observed accuracy was 67.02%. On the reserved test we paired each of 192 fresh drawings per history with every unseen pattern. The supplied pair tests still led.

After the pair changed, expected accuracy for the raw network fell to 60.62% for one batch and recovered to 67.68% over batches 21–24. It reached 67.81% over batches 33–36 after the original pair returned. Recovery alone cannot distinguish relearning from recall.

### Can another learner use a single bit?

In an exploratory follow-up we compressed the network's output to a bit by trying to imitate it. A fresh reader used that bit on a new task involving diagonal and straight connections. After one batch, expected accuracy was 66.49% versus 61.28% for a fresh network when the same pair mattered. With a different pair it was 61.24% versus 61.25%. We chose which stored bit to reuse.

A second exploratory comparison used seven possible summaries per run. The network first trained on eight batches. We then selected a summary by how well it predicted success on four more batches of the frozen network's choices. The imitation method had no access to those extra outcomes.

| Relevant clues | Exact rule among the options | Exact rule chosen by imitation | Exact rule chosen using later outcomes |
| --- | ---: | ---: | ---: |
| Two | 84 of 96 | 9 of 96 | **82 of 96** |
| Three | 0 of 96 | 0 of 96 | **0 of 96** |

Here an exact rule separates the contexts correctly across all 256 patterns, up to the naming of the two groups. The 96 runs share 32 histories. For three clues, the correct rule never appeared among the seven options. The failure therefore began before the final choice.

## 15. Can an intermediate bit solve the three-clue problem?

In the reversal task, turning on any of three relevant clues flips the context. A pair of clues by itself gives no information about the answer. The useful question is whether two settings of that pair have the same effect **for each value of the remaining clue**.

We supplied a two-stage structure. The learner grouped the four settings of a pair into two classes, then combined that single bit with a third clue. Feedback on its own choices helped it choose which clues and groupings to use. We compared this with learning a direct table of all eight settings of three clues.

| Method on the same reversal task | Unseen contexts correct | Exact runs out of 96 | Expected retrieval of the original |
| --- | ---: | ---: | ---: |
| Earlier filter from study 14 | 55.99% | 0 | 61.72% |
| Group without considering later clues | 83.59% | 44 | 67.34% |
| Group by responses to later clues | **100%** | **96** | **70.64%** |
| Direct three-input table | **100%** | **96** | **70.64%** |

There were 32 new histories with three fits each. The training data covered half of all eight-clue patterns, including every setting of the three relevant clues. Both successful methods classified the context perfectly. Retrieving the original remained uncertain because the same evidence can fit many stamp sets and some originals are absent from memory.

**A limit on what one bit can carry.** For majority voting, the first two clues can have zero, one or two switches on. The answer is then always off, equal to the last clue, or always on. Those are three distinct behaviours. A one-bit message can preserve only two. Enumerating all 256 pairs of binary tables gives a ceiling of seven correct answers out of eight. In the simulation the two-stage method reached 82.81% on unseen patterns, compared with 98.83% for a direct table.

**What transferred?** In an exploratory test we replaced one relevant clue and changed the visual preference. After 512 new choices, saving multiple intermediate rules that agreed on the old task produced 253 exact rules in 288 related tests. Saving just one winner produced 88. Reconstructing alternatives from a direct table did at least as well, with 256. When all relevant clues changed, reusing the old alternatives hurt expected retrieval, scoring 61.07% against 68.48% for fresh direct learning.

**Which observation is worth asking for?** We then held one clue fixed throughout practice. Two simulated worlds were identical on the entire practice history. When the fixed clue changed, reusing the earlier rules classified 99.48% of unseen patterns correctly in the world where the clue still mattered and 0.52% where it had become irrelevant.

We gave the learner both hypotheses and let it request a single outcome from 128 fresh drawings. Choosing the case where the predictions differed most gave a 78.38% expected chance of distinguishing the worlds, compared with 64.26% for a random eligible check. Expected later retrieval rose from 64.91% to 67.62%. This test charged only for the single answer. The hypotheses and the candidate list were supplied.

## What readers can check

Run `node check.cjs` from the repository root. It checks the [interactive examples](https://polylabs-research.github.io/geometric-ai/#stamps), enumerates every pair of two-input tables for study 15 and recomputes selected percentages from the [aggregate counts](counts.json). The browser illustration supplies its two sets and clue rule. The checks do not retrain the networks or regenerate the simulation histories. The reported intervals are conditional on these simulated tasks and fits.
