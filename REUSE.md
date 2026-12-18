# Can one learned calculation trust the next?

**18 December 2026** · PolyLabs Research · Studies F7.5–F7.8

[Translation experiment](#predicting-a-missing-match) · [Live model results](#what-changed-in-the-decoder) · [All experiments](EXPERIMENTS.md) · [Geometric AI](README.md)

The original logic layer scored 500/500 on [two short reasoning tasks](EXPERIMENTS.md#f2-when-do-the-connections-matter). Then we gave it 64 true statements joined by AND. It answered correctly when the operations formed a chain and incorrectly when they formed a balanced tree. The words had the same meaning. The order in which the model combined intermediate answers mattered.

We traced the problem to the numbers passed from one operation to the next. We then tested whether independently trained networks could use each other’s numbers.

## F7.5 · Finding the first error

Each operation sends 16 numbers to its parent in a supplied expression tree. Two messages can both stand for True and still differ enough that the next AND treats them differently.

We checked all 81,610 ordered trees of depth at most three built from True, False, AND and OR, counting a single literal as depth zero. In an isolated replay with neutral hints, the final reader made one mistake. Swapping the left and right branches restored the correct answer. At depth four, an intermediate message could itself cross to the wrong side of the line between the True and False reference points.

We tried replacing each intermediate result with the clean code for the value the network had chosen. We also tested a smooth correction towards those same points. Both worked in the isolated calculation. We supplied both corrections. The next question was whether training could make the messages reusable on their own.

## F7.6 · Learning to keep errors within bounds

Give each truth value a reference vector. Around it, allow **each of the 16 coordinates to vary by up to 0.25**. An operation receives two such vectors and must return a vector close to the right reference point.

All three networks trained against bounds on the full input ranges returned outputs within **0.235 per coordinate** of the correct point. We checked all eight ordered cases, four pairs of truth values for each of AND and OR. Training on noisy examples alone also passed the sampled tree tests, but each of those three networks had an allowed input that broke the bound.

The result extends to any finite AND/OR tree under these assumptions. The leaves start in the right ranges. Each operation maps two valid inputs back into the correct range, so the next operation can use the result. The difference between 0.25 and 0.235 allows another 0.015 of disturbance per coordinate after every operation.

This argument applies to the isolated operations with the fitted coefficients in real arithmetic. The full decoder still depends on parsing, selecting the right item, interpreting the instruction and producing the requested word.

## F7.7 · Two facts in one message

Two binary facts give four possible states, labelled `00`, `01`, `10` and `11`. The networks learned to represent all four with the same 16 coordinates. They learned AND and OR on corresponding facts and an operation that crosses them. For example, the first output of the crossed operation combines the first fact on the left with the second fact on the right.

Across three fits, a maximum input deviation of 0.40 per coordinate led to a maximum certified output deviation below 0.161. Yet independently trained networks could use different vectors for the same state. In one direction, passing messages directly between networks produced 65 wrong nearest-code decisions in 1,152 checks.

With all four matching pairs supplied, a fitted affine translator, a matrix plus an offset, brought the whole tested output range within 0.169 per coordinate of the receiving network’s codes in all six directions. Could we leave one match out?

## Predicting a missing match

![Two illustrative parallelograms show three known state matches and a hidden fourth match between a sender and receiver.](figures/fourth-state.svg)

In **F7.8**, each network had already trained on all four states. Only the translator had to work from three supplied matches. For each of three networks, we tested transfer to the other two. Hiding each of the four states in turn gave **24 tests across six directions**. These tests reuse the same three trained networks per condition.

The geometric idea is easiest to see in a perfect parallelogram. Travel from the point for `00` to `01`. The same displacement takes `10` to `11`. In symbols,

```text
code(11) = code(10) + code(01) − code(00)
```

A matrix plus an offset preserves this relationship. In learned codes the two displacements can differ. One training penalty reduced that difference. A second encouraged coordinates to sit near either end of their allowed range, leaving more room for error.

### What three matches bought us

The first column of results checks the held-out point against the receiver’s 0.40 tolerance. The other columns require a tighter 0.20 bound on translated outputs, including the sender’s possible errors. Before revealing the fourth match, we used bounds on how far the codes could depart from a parallelogram. After revealing it, we checked against the actual fourth point.

| Training condition | Hidden point within 0.40 | Outputs certified within 0.20 before reveal | After reveal |
| --- | ---: | ---: | ---: |
| Original two-fact training | 0/24 | 0/24 | 0/24 |
| Encourage a parallelogram | 24/24 | 8/24 | 16/24 |
| Prefer the ends of the range | 24/24 | 24/24 | 24/24 |
| Both penalties | 24/24 | 24/24 | 24/24 |
| Scrambled start, prefer the ends only | 0/24 | 0/24 | 0/24 |
| **Scrambled start, both penalties** | **24/24** | **24/24** | **24/24** |

The first two rows were the planned comparison. The first penalty made the missing point predictable, but reduced the room for disturbance in all three fits. The remaining rows were exploratory.

The scrambled starts helped isolate the translator’s contribution. With both penalties, direct transfer met the receiver’s full 0.40 requirement in **0 of 6 directions**. With the translator, all 24 tests met the tighter limit before the fourth match was revealed. The largest measured error on a hidden reference point was below 0.00114 per coordinate. The largest bound including the sender’s output variation was below 0.16067 after reveal.

We supplied the three matches, the form of the translator and the rule for deciding when to request another match. Discovering which states correspond without those examples remains open.

## What changed in the decoder

We put the repaired **one-fact** operations into the Gemma decoder. The two-fact translation experiments above were separate. We kept the parser, instruction readers and final output update fixed.

The repair corrected the balanced 64-leaf case and a second error on a 16-leaf expression. It combined the eight AND/OR cases with six starting cases and eight single-input cases, bringing the count to 22 verified local operations. The depth controls improved from 15/16 to 16/16. We also compared the implementation with a higher-precision reference on 4,118 checks. The largest recorded difference was below 0.00000032.

| Earlier tests repeated after the repair | Binary choices unchanged | Correct Yes/No choices | Correct first token |
| --- | ---: | ---: | ---: |
| Boolean Expressions | 250/250 | 250/250 | 250/250 |
| Web of Lies | 250/250 | 250/250 | 250/250 |
| Two-item instructions | 96/96 | 96/96 | 87/96 |
| Revised or confirmed requests | 128/128 | 96/128 | 96/128 |
| **Total** | **724/724** | **692/724** | **683/724** |

The two known failures were separate from these 724 earlier decisions. All 32 remaining binary errors came from selecting the right item and using the wrong Yes/No convention. In five other cases, a wrong selection and a reversed convention cancelled each other out.

### Could we read the answer directly from Gemma?

A separate linear classifier read Gemma’s internal state at the end of each item without using the expression parser. On the 250 Boolean expressions, it scored 214/250, compared with 198/250 with the logic update disabled and 250/250 with the repaired layer. Giving every expression shape equal weight lowered the classifier’s score from 85.6% to 84.83%.

Capitalising the operators made all 250 expressions fall outside the supplied grammar. On this spelling variant, the classifier scored 220/250 and the ordinary fallback scored 211/250. The classifier corrected 20 errors and introduced 11. A 95% interval resampling whole expression shapes ranged from −1.1 to +8.7 percentage points for the difference. The result leaves the benefit of switching to this fallback uncertain.

The position of an item also mattered. We exchanged the two expressions under each of 48 instructions. The classifier read the same expressions correctly in **70/96** appearances in the first position and **85/96** in the second. These were repeated appearances of 12 distinct expressions. The second position also has the other expression in context, so the experiment cannot separate position from that additional information.
