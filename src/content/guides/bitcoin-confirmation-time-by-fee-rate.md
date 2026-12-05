---
title: "Bitcoin Confirmation Time at 1, 5 and 20 sat/vB Explained"
h1: "How long does a Bitcoin transaction take at 1, 5 and 20 sat/vB?"
description: "Why 20 sat/vB usually confirms in the next block or two, 5 sat/vB depends on the backlog and 1 sat/vB can wait hours, plus why no fee buys a guaranteed time."
kicker: "Confirmation time"
question: "How long does a Bitcoin transaction take at 1, 5 and 20 sat/vB?"
answer: "There is no fixed time. Miners fill blocks with the highest fee rates first, and a block arrives on average every 10 minutes but at random. A rate above today's next-block tier usually confirms within a block or two; 5 sat/vB depends on the backlog; 1 sat/vB may wait hours."
data_asof: "2026-12-05"
published: "2026-12-05"
updated: "2026-12-05"
sources:
  - title: "BIP 141: Segregated Witness (transaction weight and virtual size)"
    url: "https://github.com/bitcoin/bips/blob/master/bip-0141.mediawiki"
  - title: "Bitcoin Developer Guide: Transactions (transaction fees and change)"
    url: "https://developer.bitcoin.org/devguide/transactions.html"
  - title: "Bitcoin Developer Guide: Block Chain (proof of work and difficulty)"
    url: "https://developer.bitcoin.org/devguide/block_chain.html"
  - title: "mempool.space REST API documentation (GET Recommended Fees)"
    url: "https://mempool.space/docs/api/rest"
  - title: "Bitcoin Wiki: Confirmation (confirmation times)"
    url: "https://en.bitcoin.it/wiki/Confirmation"
faq:
  - q: "Does a higher fee rate guarantee a confirmation time?"
    a: "No. A higher rate moves your transaction ahead of lower-paying ones, but blocks are found at random intervals. Even a transaction at the top of the queue waits for the next block, which can come in one minute or, on an unlucky stretch, much longer than ten."
  - q: "Why does the same fee rate confirm fast one day and slowly the next?"
    a: "Because the fee rate only sets your place in line. When many people are sending, the backlog of higher-paying transactions grows and a fixed rate falls further back; when demand drops, the same rate reaches the front sooner."
  - q: "What should I do if my low-fee transaction has not confirmed?"
    a: "You can wait, or raise the effective fee rate. The sender can broadcast a Replace-By-Fee replacement; the recipient can spend the unconfirmed output with a high-fee child (CPFP). Our guide to stuck transactions walks through both."
---

## The short answer: fee rate buys a place in line, not a clock time

A Bitcoin transaction confirms when a miner puts it into a block. Two things decide when that happens: where your transaction sits in the line of waiting transactions, and when the next block is found. The fee rate you pay, measured in satoshis per virtual byte (sat/vB), controls only the first.

The Bitcoin Developer Guide describes how miners fill a block: transactions "are prioritized based on their fee per byte, with higher-paying transactions being added in sequence until all of the available space is filled." Fees per byte, it adds, are set by "current demand for space in mined blocks with fees rising as demand increases." So a fee rate is a bid for block space. Whether 5 sat/vB is a winning bid depends on how many other transactions are bidding more.

That is why this page does not promise "20 sat/vB = 10 minutes." Nobody can promise that. What you can do is compare your rate with the current tiers on the [network log](/) and read the backlog.

## Why size is measured in vB, and what the rate multiplies

Since SegWit, a transaction's size for fee purposes is its virtual size. BIP 141 defines transaction weight as the base size × 3 + the total size, and virtual size as weight ÷ 4, rounded up. Witness data (mostly signatures) therefore counts at a discount, which is why a native SegWit payment is smaller than a legacy one. Our guide to [SegWit and Taproot fees](/guides/segwit-taproot-fees/) covers the per-input numbers.

The fee is simply the rate multiplied by that size. The table uses two example sizes: 141 vB, which is what this site's calculator uses for a native SegWit payment with one input and two outputs, and a larger 250 vB transaction for comparison.

| Fee rate | 141 vB transaction | 250 vB transaction | Typical place in line |
|---|---|---|---|
| 1 sat/vB | 141 sats | 250 sats | Back of the line; waits for quiet periods |
| 5 sat/vB | 705 sats | 1,250 sats | Depends on the backlog that day |
| 20 sat/vB | 2,820 sats | 5,000 sats | Near the front unless demand spikes |

To turn sats into dollars, divide by 100,000,000 and multiply by the bitcoin price you are using. For example, 2,820 sats at a price of P dollars per BTC costs 2,820 × P ÷ 100,000,000 dollars. The [fees explained](/guides/bitcoin-fees-explained/) guide works through a full example.

Notice that the size column matters as much as the rate. Two transactions at 20 sat/vB sit at the same place in line, but the larger one pays more in total. Waiting time depends on the rate; the bill depends on rate × size.

## Blocks arrive every 10 minutes on average, not every 10 minutes

The second half of the answer is the block clock. The Developer Guide explains that every 2,016 blocks the network compares how long they took with an ideal of 1,209,600 seconds (two weeks) and adjusts the difficulty. Two weeks divided by 2,016 blocks is 600 seconds, the familiar 10-minute target. Our [difficulty adjustment](/guides/difficulty-adjustment/) guide explains the retarget in detail.

The target is an average, not a schedule. The Bitcoin Wiki's confirmation page puts it plainly: the block interval "follows a statistical process known as a poisson process", and "at every second a block has the same chance of being found." There are many intervals shorter than 10 minutes and a few much longer ones that pull the average up.

Two practical consequences follow:

- Even a transaction at the very front of the line waits for the next block, and that wait is random. It might be a minute; it might be half an hour.
- The process has no memory. If 15 minutes have passed since the last block, the next one is not "due"; the odds in the next second are the same as always.

## Reading the three tiers on the log

The fee tiers on our network log come from the mempool.space public REST API. Its "GET Recommended Fees" endpoint "returns our currently suggested fees for new transactions" and lists rates such as fastest, half-hour and hour. They are estimates built from the current [mempool](/guides/mempool-explained/), the waiting room of unconfirmed transactions, so they move during the day.

How to use them with the three example rates:

1. **20 sat/vB.** If this is above the fastest tier, your transaction is among the first in line. Expect it in one of the next few blocks, with the block clock's randomness on top.
2. **5 sat/vB.** Compare it with the half-hour and hour tiers. If it sits above them, you are in reasonable shape; if it is below the hour tier, you are betting that demand falls.
3. **1 sat/vB.** This is a bid for leftover space. The Developer Guide warns that a transaction paying only the minimum "should be prepared to wait a long time before there's enough spare space in a block to include it." When the backlog is several blocks deep, that can mean hours, and on busy days longer.

The log's mempool line, shown in blocks of backlog, is the quickest check: the more blocks of higher-paying transactions are ahead, the longer a low rate waits.

## If you guessed too low: RBF and CPFP

A low fee rate is not final. If you sent the transaction, Replace-By-Fee lets you broadcast a version that pays more. If you are receiving it, Child-Pays-For-Parent lets you spend the unconfirmed output with a high-fee transaction so miners take both together. The [stuck transaction guide](/guides/rbf-cpfp-stuck-transaction/) covers the rules and steps for each.

## What no fee can promise

- **No guaranteed time.** Fee rate sets your rank; block timing stays random.
- **Tiers are estimates.** A tier read at noon can be wrong by evening if demand changes.
- **Size changes the bill, not the wait.** Consolidating many inputs makes a transaction larger, so the same rate costs more.
- **Miners choose.** The Developer Guide notes it is "ultimately up to each miner to choose the minimum transaction fee they will accept."

Use the tiers as a guide, pay a rate that matches how soon you need the confirmation, and keep RBF or CPFP in reserve if the market moves against you.
