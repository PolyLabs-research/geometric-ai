# Geometric AI experiments

**Updated 18 December 2026** · PolyLabs Research

[Logic repair and translation](REUSE.md) · [Later instructions](#f5-can-a-later-request-change-the-choice) · [Evidence](#f6-what-does-the-evidence-establish) · [Architecture](ARCHITECTURE.md) · [Visual scaling](#s1-one-large-network-or-four-small-ones) · [Visual memory studies 10–15](#experiments-in-visual-memory) · [Back to Geometric AI](README.md)

In the first studies we asked a model to do two things at once. It had to calculate a truth value and work out what the user wanted it to do with that value. On 96 longer logic problems it chose the right word every time under the usual answer convention. Reversing the meaning of Yes and No left every two-word choice unchanged. [Training a separate controller](#f3-can-the-model-reverse-its-answer) changed that result.

## Reading the language experiments

We froze the existing weights of Gemma 4 26B A4B and trained small components inside its decoder. The [architecture notes](ARCHITECTURE.md#how-the-language-model-uses-a-calculation) explain which features and connections we supplied.

We tracked three outcomes separately. **Selection** asks which item the model used. **Binary choice** asks whether the right word scored higher out of Yes and No. **First token** asks whether that word ranked first across the entire vocabulary. A different first token might begin a correct explanation. The Yes/No tasks scored only the first token of each reply. An **offline replay** isolates part of the computation from the rest of the decoder.

## F1. What counts as a neighbour?

On a 5 × 5 text grid, do two copies of the requested digit share an edge? Each new board came with two questions, one about each digit. The added layer exchanged messages between edge neighbours.

| Correct answers | Familiar wording | Unfamiliar wording |
| --- | ---: | ---: |
| Original Gemma | 125/192 | 124/192 |
| Same computation with the update disabled | 122/192 | 123/192 |
| Learned grid layer | **192/192** | **168/192** |

On 48 boards in each set, changing the digit required the answer to change. The model answered both questions correctly on **48/48** of those boards with familiar wording and **24/48** with new wording. In an offline replay, connecting the wrong squares cut the familiar-wording score from 192 to 97.

A later grid experiment retrained the layer on edge and diagonal contact. It scored 182/192 on familiar combinations of wording, relation and digit, then **105/192** on withheld combinations. Original Gemma scored 121/192 on the latter. On 96 questions where the requested digit and the one associated with the wording during practice required opposite answers, the layer followed the familiar digit 81 times.

## F2. When do the connections matter?

We trained a new logic layer on generated exercises. A supplied grammar connected the parts of each expression and identified who referred to whom in each story. We tested every item in two BIG-Bench Hard tasks, [Boolean Expressions](https://github.com/suzgunmirac/BIG-Bench-Hard/blob/main/bbh/boolean_expressions.json) and [Web of Lies](https://github.com/suzgunmirac/BIG-Bench-Hard/blob/main/bbh/web_of_lies.json).

| Model | Boolean Expressions | Web of Lies | Binary choice | First token |
| --- | ---: | ---: | ---: | ---: |
| Original Gemma | 199/250 | 145/250 | 344/500 | 339/500 |
| Logic update disabled | 198/250 | 148/250 | 346/500 | 342/500 |
| Equally trained sequential model | 249/250 | 250/250 | 499/500 | 499/500 |
| Logic graph at the final block | **250/250** | **250/250** | **500/500** | **500/500** |

These are two tasks under our direct-answer protocol. Each input received one pass without demonstrations, generated reasoning or retries. We excluded the public items from fitting and checkpoint selection. Prior exposure during Gemma’s pretraining is unknown. The 250 stories contain 32 distinct claim patterns after removing names.

We added the sequential comparison after seeing the first results. It had the same training, parameter count and symbol order. One answer separated the models on the public tasks. A separate test made the role of the connections clearer.

![Grouping True OR False first gives False for the whole expression. Grouping False AND False first gives True. The graph solved all groupings for 184 sequences and the sequential model for 66.](figures/logic-grouping.svg)

For each sequence of five truth values joined by four AND or OR operators, we tried all 14 ways to group them. Of 512 sequences, **184** changed answer under at least one grouping. The graph got every grouping right for **184/184** of those sequences, compared with **66/184** for the sequential model. Across all 7,168 expressions, the scores were 7,168 and 6,757. This was a replay of the learned rules with a fixed background, separate from the full language-model runs.

## F3. Can the model reverse its answer?

We paired 48 longer expressions and 48 longer stories with two opposite conventions. A new controller learned how to use the result while the logic weights stayed fixed.

| Same 96 problems | Ordinary binary choice | Reversed binary choice | Ordinary first token | Reversed first token |
| --- | ---: | ---: | ---: | ---: |
| F2 logic layer | 96/96 | 0/96 | 54/96 | 0/96 |
| F3 with controller | **96/96** | **96/96** | 54/96 | 67/96 |

This is the checkpoint selected on validation data. One other training run got 144 of the 192 control decisions right. On a separate set of 32 new combinations of familiar clauses, each tested on four pairs of truth values, the selected controller got 128/128 binary choices and 100/128 first tokens right.

When both items were named, the controller chose the intended one only 72/128 times. It still earned 100 correct binary answers because the two items agreed on 28 of its mistakes. To expose the shortcut, we used problems whose answers differed and swapped the order of the request and the exclusion. Selection fell from **64/64** with the request first to **4/64** with the exclusion first.

## F4. Which item did the model use?

A new selector compared the context around each item reference. We trained it on 256 labelled instructions. On the previous order test it scored **64/64 in each order**. It also selected the right item on **64/64** prompts with both action phrases withheld from its training and development. The pretrained model may already have encountered the phrases.

Across eight new challenges the original F3 controller chose correctly on 263/512. Retraining that design on the same direct selection labels raised it to **477/512**, just two choices behind the new selector at **479/512**. The gain over the original controller therefore cannot be attributed to the new architecture alone.

### What a comma changed

The selector averaged the words around each item between punctuation marks. Without a separator, two references could get identical features. On those joined sentences it selected correctly just 32/64 times. We supplied a fallback that reads the features at the reference words themselves when both share a span.

| Test | Correct item | Binary choice | First token |
| --- | ---: | ---: | ---: |
| Original selector, eight challenges | 479/512 | 478/512 | 454/512 |
| Same challenges re-evaluated with the fallback | 511/512 | 510/512 | 484/512 |
| Separate punctuation test with the fallback | **255/256** | **255/256** | **242/256** |

The middle row reuses the 448 unchanged cases and reruns the 64 joined prompts. The separate test used 128 new pairs differing only by a comma. The fallback got both members right in 127 pairs. Reading the reference words alone, without the switch, scored 254/256.

### What if the instruction comes later?

When the decisive information arrived after both references, the live system selected the right item on **32/64** prompts. In a separate offline calculation we supplied the links between the later references and the items. Selection rose to 64/64. That result identifies useful information in the later words. The next experiment trained a selector to look for that information across the instruction.

## F5. Can a later request change the choice?

F4 could miss a decisive word that appeared after both item names. F5 learned to search the whole instruction. On the same 64 late-reference cases, live selection went from **32/64 to 64/64**. We then tried seven new challenges with both introduction orders, different wording and intervening text.

| Test | F4 selection | F5 selection | F5 binary choice | F5 first token |
| --- | ---: | ---: | ---: | ---: |
| Earlier late-reference cases | 32/64 | 64/64 | 64/64 | 64/64 |
| New references in either order | 32/64 | 63/64 | 60/64 | 56/64 |
| Provisional and final requests | 64/128 | 123/128 | 96/128 | 96/128 |
| A single command changing only at the last word | 32/64 | 38/64 | 37/64 | 29/64 |
| **All seven new challenges** | **256/512** | **475/512** | **426/512** | **403/512** |

The table shows three of the seven new challenges individually. The total excludes the earlier cases. The truth values for both items were correct on all 512 new prompts. On 54 correct selections, the system then used the wrong Yes/No convention. In five cases, two mistakes cancelled each other out.

For the 128 provisional requests, we checked the initial choice by replaying the instruction up to the first request and validating the replay on shortened prompts. F5 followed the initial request and then changed to the other item on **61/64 corrections**. It kept the intended item on **62/64 confirmations**. It struggled when a single command ended with the only word distinguishing the targets.

## B1. Where did the attachment help?

We adapted 12 pairs of public logic problems, each presented eight ways. F5 selected the intended problem on **96/96** prompts, up from 48/96 for F4. The requested word won 96/96 Yes/No comparisons and ranked first across the vocabulary on 87/96. These were 96 variations on 12 pairs.

The comparison below uses the same modified decoder with its final update disabled or enabled. This isolates the effect of the update from differences between software builds.

| Local evaluation | Update disabled | Update enabled | Answers changed |
| --- | ---: | ---: | ---: |
| Two-item logic prompts, binary choice | 53/96 | 96/96 | 43 |
| [FOLIO](https://github.com/Yale-LILY/FOLIO) natural-language logic | 136/204 | 136/204 | 0 |
| [HaluEval](https://github.com/RUCAIBox/HaluEval) answer evaluation | 100/128 | 100/128 | 0 |
| [SimpleQA Verified](https://huggingface.co/datasets/google/simpleqa-verified) year questions | 6/101 | 6/101 | 0 |

The specialist made no update on the last 433 prompts. Four exceeded its length limit and the remaining 429 fell outside its grammar. **These tests found no reduction in hallucinations.** The year test counted six correct years, 48 incorrect years and 47 explicit unknowns. It used a separate answer format.

In a follow-up we replaced the two problem bodies with their actual truth values and disabled the update. The underlying model then got 50/96 binary choices on the paired problems and 67/128 on revisions. Supplying the calculation’s answer still left the instruction to interpret. This test also changed the wording of the inputs.

## F6. What does the evidence establish?

We froze the language model and trained separate readers to find support and contradiction in supplied evidence. If both were present the rule returned “Conflict”. If neither was present it returned “Insufficient”. These were classification tests on stored representations.

| Local test | Direct Gemma | F6 |
| --- | ---: | ---: |
| Controlled support, contradiction or insufficient evidence | 157/168 | 140/168 |
| Controlled conflict, scored separately | 23/56 | 56/56 |
| [Stanford NLI](https://huggingface.co/datasets/stanfordnlp/snli) balanced sample | 119/180 | 148/180 |
| [FaithEval](https://github.com/SalesforceAIResearch/FaithEval) adaptation, first three outcomes | 124/144 | 110/144 |

F6 caught every controlled conflict, even though we supplied no conflict examples during fitting. A simple comparison using the highest sentence scores also caught all 56. F6 falsely called 14 of the 168 one-sided or unresolved cases conflicts. The recurring mistake was treating a second compatible fact as evidence against the first. The transfer results varied by dataset, and F6 could use several passes over the evidence.

## F7. Can two statements both be true?

Suppose a coach already trains one player. Does that rule out training a second? A limit of one player per coach would rule it out. A limit of one coach per player would leave it possible. The observed fact stays the same. Only the rule changes.

We scored a pair as correct only when the reader handled both rules correctly for the same fact. The main test had 48 scenarios with two alternative facts apiece. A separate test allowed both restrictions or neither.

| Reader | Main rule pairs | Both restrictions versus neither |
| --- | ---: | ---: |
| Direct Gemma | 32/96 | 23/32 |
| Joint reader trained on fact and rule together | 62/96 | 29/32 |
| Separate scores added together | 8/96 | 1/32 |
| F7 with a learned interaction, primary | 38/96 | 4/32 |
| F7 reading an earlier state, planned secondary | 81/96 | 3/32 |

The primary reader improved on adding separate scores. Its six-pair lead over direct Gemma was uncertain. The planned secondary version changed both the layer and the token read, so the gain cannot be attributed to layer depth alone. The result of 3/32 on the extra test shows how strongly the result depended on having exactly one restriction.

## F7.5–F7.8. Can the next calculation reuse the result?

The original logic layer failed on a balanced AND tree even though a chain of the same 64 true inputs worked. Training the intermediate operations to return consistent representations corrected that error and a separate 16-leaf failure in the live decoder. It preserved every one of 724 earlier binary decisions, including 32 wrong answers.

A separate experiment asked whether one network could translate another’s representation of two facts. With three matched examples and both training penalties, the translator recovered the missing fourth match within tolerance in all 24 tests from scrambled starting codes.

[Read the bounds, the translation controls and the live decoder results](REUSE.md) · [See how the components fit together](ARCHITECTURE.md#how-the-language-model-uses-a-calculation)

## S1. One large network or four small ones?

The visual learner can propose an explanation missing from memory or leave the memory unchanged. The [balanced score](#10-can-a-network-fill-a-gap-in-memory) gives equal weight to repairing incomplete memories and leaving complete ones alone.

We tested two distinct sets of 4,800 drawings. The main comparison used the 4,788 and 4,789 drawings with nonempty memories. Each network trained for 12 passes. A controller chose whether to submit a single proposal.

| Model | Total trainable parameters | First set | Second set |
| --- | ---: | ---: | ---: |
| One larger network and controller | 24,876 | 93.10% | 93.36% |
| Four small networks sharing a controller | 25,134 | **94.14%** | **94.45%** |

The planned gains were 1.04 and 1.09 percentage points. Paired 95% intervals across drawings were 0.60 to 1.49 and 0.65 to 1.54 points, with trained models fixed. The team could consider four proposals. Matching parameter counts leaves that extra computation in place. Giving the single network twice as many training passes narrowed the gaps to 0.29 and 0.78 points.

In an exploratory follow-up we shortened complete memories, opening 638 gaps. Twelve frozen networks proposed at least one valid repair in 636 cases. Their controller submitted only 472 successful repairs. Giving the controller practice with both long and short memories raised that to **561/638**. False alarms rose from 161 to 181 on 5,556 complete cases.

We also expanded the [three-clue task](#15-can-an-intermediate-bit-solve-the-three-clue-problem) from 8 to 32 inputs. With eight practice batches the learner recovered the exact rule in 30 of 32 histories at the larger size. The supplied search grew from 168 to 14,880 candidates.

## Experiments in visual memory

**17 December 2026** · [Explore the stamp example](https://polylabs-research.github.io/geometric-ai/#stamps)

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

Run `node check.cjs` from the repository root. It checks the [interactive examples](https://polylabs-research.github.io/geometric-ai/#stamps), enumerates every pair of two-input tables for study 15 and recomputes selected percentages from the [aggregate counts](counts.json). The browser illustration supplies its two sets and clue rule. These checks cover the visual and interactive examples. The Gemma results above summarise separate runs. The trained components, inputs and individual outputs remain private. The visual studies’ intervals describe variation within these simulated tasks and fitted models.
