---
title: Forks
date: 2026-10-02
tags: ["Bitcoin"]
excerpt: "What happens when the network ends up with two different blockchains, how someone with enough hashes could undo a payment, and how Bitcoin's rules get changed without anyone in charge."
slug: forks
draft: true
---

When I went through Proof-of-Work, I admitted that it [doesn't settle everything](/posts/proof-of-work/). Two miners can find a proof-of-work at roughly the same time, in which case the network has two blocks with the same `hashPrevBlock` again. I said the tie gets settled once someone adds another block to one of them, but I didn't say what happens to the other block, or to the transactions in it.

I also left something out when I worked out what it costs to [rewrite old blocks](/posts/proof-of-work/). Rebuilding 101 blocks takes a lot of hashes, but the rest of the network doesn't stop and wait while you do it. So could someone actually pull that off, and how many confirmations should you wait for before you can be sure a payment won't be undone?

Both of these are about the network ending up with more than one blockchain, which is called a *fork*. This word gets used for two different things, though. The first is when every node follows the same rules but nodes end up with different blocks, like when two miners find a proof-of-work at the same time. The second is when people change the rules themselves, so that nodes running different software disagree about which blocks are even valid. I'm going to go through the first kind, then how someone could use it to undo a payment, and then the second kind.

## Two blocks mined at the same time

Say MARA and Foundry, another big mining company, both find a proof-of-work for the block after block 970,800, within a few seconds of each other. Both blocks pass every [check a node runs](/posts/blocks-and-the-blockchain/), and both have block 970,800's block hash in their `hashPrevBlock`. Each block gets passed from peer to peer, and every node checks it before passing it on, so it takes a few seconds to reach every node. That means some nodes get MARA's block first, while others get Foundry's block first.

Two blocks with the same `hashPrevBlock` like this are what I mean by a fork.

:::definition
**Fork:** A fork is two or more blocks with the same `hashPrevBlock`. Each blockchain that contains one of those blocks is called a *branch*.
:::

So what does a node do with two blocks that can't both come next? It [builds on whichever one it got first](/posts/proof-of-work/), adding that block to its copy of the blockchain, but it holds on to the other block in case more blocks get added to that branch first \cite{Nak08}. Miners do the same thing, so some of the network's hashes go into building on MARA's block, while the rest go into building on Foundry's.

Eventually, someone finds a proof-of-work for the block after that. Say that block builds on Foundry's block. Now Foundry's branch has two blocks after block 970,800, while MARA's branch has one. Every block on both branches has the same target, so Foundry's branch took more hashes on average, and by the [second rule of Proof-of-Work](/posts/proof-of-work/) every node on MARA's branch switches over to Foundry's.

::figure[A fork, before and after it's settled. Each box is a block, and each arrow runs from a block's `hashPrevBlock` to the block before it, with the arrow on the far left running off to the blocks before block 970,800. In panel (a), MARA's block and Foundry's block both point back to block 970,800, so they have the same `hashPrevBlock`. In panel (b), the next block points back to Foundry's block, so Foundry's branch has two blocks after block 970,800, and MARA's block, shaded with a dashed outline, is the one nodes on MARA's branch undo.]{src="/images/fork-reorg.svg"}

:::definition
**Reorganization:** A reorganization (or *reorg*) is when a node switches from the branch it's on to a different branch of a fork. The node undoes the blocks on its old branch, from the newest back to the last block both branches share, and then adds the blocks on the new branch.
:::

In this case, switching means undoing MARA's block. Undoing a block means undoing what it did to the [UTXO set](/posts/utxos/). Every UTXO spent by a transaction in MARA's block gets put back into the UTXO set, and every UTXO created by one gets taken out. The inputs in a block only say which UTXOs they spend, not what's in them, so a node can't rebuild those UTXOs from the block alone. Whenever a node adds a block, it also saves a copy of every UTXO the block spends, called the block's *undo data*, and that copy is what it puts back \cite{Bit26i} \cite{Bit26d}. Then the node adds Foundry's block and the block after it, one at a time, the same way it would add any new block.

The block that lost is called a *stale block*. MARA's block is still a perfectly valid block with a proof-of-work, but it isn't part of the blockchain anymore, so its coinbase transaction doesn't pay MARA anything, and all of the hashes MARA put into mining it were for nothing.

:::note
You'll often see stale blocks called *orphan blocks*. Strictly speaking, an orphan block is one whose `hashPrevBlock` points to a block the node hasn't seen yet, so there's no block for it to chain onto. People mix the two up all the time, so don't be surprised if you see either one used for a block that lost a fork.
:::

What happens to the transactions in MARA's block? Most of them were probably in Foundry's block too, since both miners picked from roughly the same mempools. Any that weren't go back into the node's [mempool](/posts/transactions/), so they can be recorded in a later block. The exception is a transaction that spends the same UTXO as a transaction on the new branch. That's a double spend now, so it gets thrown out, the same way it would [if it were still in the mempool when the block arrived](/posts/blocks-and-the-blockchain/).

Undoing MARA's block also means a confirmation can disappear. If the buyer's payment for your car was in MARA's block, it had one confirmation, and after the reorg it has zero until it gets recorded again. Usually it gets recorded again in the very next block, but nothing guarantees it.

Coinbase transactions can't go back into the mempool, since their `scriptSig` starts with that block's height and they claim that block's fees, so they only make sense in that block. When MARA's block went stale, its coinbase transaction's outputs stopped existing. If MARA had already spent those outputs, the transaction that spent them would now be spending UTXOs that don't exist, so it would be thrown out too, along with any transaction that spent that transaction's outputs. That's why there's one more rule about coinbase transactions that I left out before. Their outputs can't be spent until the coinbase transaction has 100 confirmations \cite{Bit26f}. A fork between nodes following the same rules only lasts as long as both branches keep finding a block within a few seconds of each other, so one that lasts 100 blocks basically never happens. By the time anyone can spend the new bitcoin, it's almost certain to stay \cite{AnHa23}.

Forks like this are rare, since a block gets passed around much faster than a new one gets found. In 2012, the median node had a new block within 6.5 seconds, which is tiny compared to the 10 minutes it takes on average to find a proof-of-work, and only about 1.7% of blocks went stale \cite{DeWa13}.

## Chainwork

So far I've made it sound like nodes just follow whichever branch has more blocks. The Bitcoin whitepaper calls it the "longest chain", though Satoshi treats that as the same thing as the branch with the most proof-of-work \cite{Nak08}. What nodes actually compare is the total number of hashes each branch took on average. Recall that finding a proof-of-work for one block at target $\tau$ takes
$$
\frac{2^{256}}{\tau + 1}
$$
hashes on average, so adding that up over every block in a blockchain gives its chainwork.

:::definition
**Chainwork:** The chainwork of a blockchain,
$$
\sum_{i} \left\lfloor \frac{2^{256}}{\tau_i + 1} \right\rfloor,
$$
is the average number of hashes it takes to find a proof-of-work for every block in it, with $\tau_i$ being the target encoded in block $i$'s `nBits`. A node that has to choose between branches follows the one with the most chainwork.
:::

Bitcoin Core computes chainwork with exactly this formula \cite{Bit26g} \cite{Bit26j}. The floor is only there because nodes work with whole numbers, and it makes basically no difference.

For a fork like the one between MARA and Foundry, counting blocks and counting chainwork give the same answer. Both branches start from block 970,800 and are inside the same 2,016-block period, so every block on both branches has the same target, and the branch with more blocks has more chainwork. The two only disagree when the branches cross a [target change](/posts/proof-of-work/). Every node still checks that each block has the right target, but it works that target out from the `nTime`s of the blocks on that block's own branch. Two branches with different blocks can end up with different targets after a change, and then a branch with fewer blocks at a lower target can have more chainwork than a branch with more blocks at a higher one.

If nodes counted blocks instead, someone could take advantage of this. Say they start a branch in secret from a block far in the past, and set their blocks' `nTime`s far apart, while still keeping each one inside the [window nodes accept](/posts/blocks-and-the-blockchain/). At every target change, their branch looks like its blocks came too slowly, so the target goes up and their next blocks get easier to find. Their branch could end up with more blocks than everyone else's while taking far fewer hashes. With chainwork, those easy blocks count for less, so the only way to beat everyone else's branch is to actually do more hashes.

## Racing the rest of the network

Now let's go back to the person who wants to [swap out their payment](/posts/proof-of-work/). Say the buyer is an attacker this time. They pay you for the car, and the moment their payment goes out, they start mining their own branch in secret, building on whatever the newest block is at that moment. In place of their payment to you, the attacker's branch has a transaction that sends the same bitcoin back to the attacker, and they don't send any of the branch's blocks to the network yet.

You wait for some number of confirmations, which I'll call $z$, and then hand over the car. Meanwhile, the attacker keeps mining. If the attacker's secret branch ever gets more chainwork than the branch everyone else is mining on, the attacker publishes it, and every node reorganizes onto it. The transaction that sends the bitcoin back to the attacker is on that branch, so your payment is now a double spend and gets thrown out of every mempool. The attacker ends up with both the car and the bitcoin.

How likely is this to work? Say the attacker has a fraction $\alpha$ of the network's *hashrate*, the number of hashes it computes per second, and everyone else has the other $1 - \alpha$. Every hash has the same chance of satisfying the PoW condition no matter who computes it, so the next block is the attacker's with chance $\alpha$. Satoshi worked out the chance that the attack succeeds in the Bitcoin whitepaper, using a problem from probability called the *gambler's ruin* \cite{Nak08}.

Let $C_z$ be the chance that the attacker ever catches up when they're $z$ blocks behind. To catch up from $z$ blocks behind, the attacker first has to get to $z - 1$ blocks behind, then to $z - 2$, and so on. Each of those steps is the same problem as catching up from 1 block behind, since the chance of each hash working doesn't depend on what came before it, so
$$
C_z = C_1^z.
$$
From 1 block behind, the next block is either the attacker's (with chance $\alpha$), which catches them up, or everyone else's (with chance $1 - \alpha$), which leaves them 2 blocks behind, so
$$
C_1 = \alpha + (1 - \alpha) C_1^2.
$$
Rearranging and factoring gives
$$
(C_1 - 1) \big( (1 - \alpha) C_1 - \alpha \big) = 0,
$$
so $C_1$ is either 1 or $\alpha / (1 - \alpha)$. When $\alpha < 1/2$, everyone else finds blocks faster than the attacker, so the attacker can keep falling further behind and never catch up, which means $C_1$ can't be 1. That leaves
$$
C_z = \left( \frac{\alpha}{1 - \alpha} \right)^z.
$$
When $\alpha \geq 1/2$, $\alpha / (1 - \alpha)$ is at least 1, and a chance can't be more than 1, so $C_1 = 1$, and the attacker catches up eventually no matter how far behind they start.

For an attacker with 10% of the hashrate, $\alpha / (1 - \alpha) = 1/9$, so being 6 blocks behind gives them a chance of $(1/9)^6$, which is about 1 in 530,000. The chance drops by a factor of 9 with every block you wait.

The attacker doesn't actually start 6 blocks behind just because you waited for 6 confirmations, though. They were mining their own branch the whole time you were waiting, so they've probably got a few blocks of their own by then. If they've found $j$ blocks, they're only $z - j$ blocks behind, so Satoshi works out how likely each $j$ is and adds up the chance of catching up from each one.

::figure[The attacker's race, with $z = 6$ and $j = 2$. Each box is a block, and each arrow runs from a block's `hashPrevBlock` to the block before it, with the arrow on the far left running off to earlier blocks. Both branches build on the newest block from when the buyer's payment went out. On everyone else's branch, the first block, labelled *pays you*, holds the buyer's payment to you. The attacker's secret branch is drawn with lighter grey outlines, since none of its blocks have been sent to the network, and its first block, labelled *pays attacker*, holds the transaction that sends the same bitcoin back to the attacker.]{src="/images/fork-race.svg"}

:::note
On average, the attacker finds $\alpha / (1 - \alpha)$ blocks for every block everyone else finds. So while everyone else finds the $z$ blocks you're waiting for, the attacker finds
$$
\mu = \frac{z \alpha}{1 - \alpha}
$$
blocks on average. The actual number is random. Each of the attacker's hashes is a try with the same tiny chance of working, no matter what came before it, and when you count the successes out of a huge number of tries like that, the chance of getting exactly $j$ of them is very close to
$$
\frac{\mu^j e^{-\mu}}{j!},
$$
with $\mu$ being the average number of successes. This is called the *Poisson distribution*, and it's what Satoshi uses for the number of blocks the attacker found.

Having found $j$ blocks, the attacker catches up with chance $C_{z-j}$, and if $j \geq z$ they're already level or ahead, which counts as a win. Multiplying the two and adding up over every $j$ gives the chance that the attacker wins,
$$
\sum_{j=0}^{\infty} \frac{\mu^j e^{-\mu}}{j!} \, C_{z-j}, \quad \text{with } C_{z-j} = 1 \text{ for } j \geq z.
$$
The Bitcoin whitepaper writes this as 1 minus a finite sum, which is the same thing rearranged so it can be computed \cite{Nak08}. Counting a tie as a win is Satoshi being cautious, since in a tie nodes stick with the branch they got first.
:::

Satoshi used this to work out how many confirmations you'd need to wait for before the attacker's chance of undoing your payment drops below 0.1%, which gives this table from the Bitcoin whitepaper \cite{Nak08}.

| $\alpha$ | Confirmations needed ($z$) |
|---|---|
| 10% | 5 |
| 15% | 8 |
| 20% | 11 |
| 25% | 15 |
| 30% | 24 |
| 35% | 41 |
| 40% | 89 |
| 45% | 340 |

Against an attacker with 10% of the hashrate, 4 confirmations still leaves them about a 0.35% chance of undoing your payment, and 5 brings it down to about 0.09%. The common advice is to wait for 6, which leaves them about 0.024%, and the wallet in Satoshi's original software showed a transaction as unconfirmed until it had 6 confirmations \cite{Nak09b}. Against an attacker with 30% of the hashrate, the same 6 confirmations leaves them about a 13% chance, so the number you need climbs quickly as $\alpha$ gets close to 1/2.

## What someone with most of the hashrate can do

Once $\alpha$ goes past 1/2, the attacker has more hashrate than everyone else put together, so they can decide which blocks end up in the blockchain. At that point they're basically the [central authority](/posts/proof-of-work/) that Proof-of-Work was supposed to get rid of. Using a majority of the hashrate like this is called a *51% attack*. Satoshi's table above can't help you here, since with $\alpha > 1/2$ the chance of catching up from any number of blocks behind is $C_1^z = 1$. No matter how many confirmations you wait for, the attacker catches up eventually.

A 51% attack isn't instant, though, since "eventually" can take a while. Every time a block gets found, by the attacker or by everyone else, the attacker moves one block closer (with chance $\alpha$) or one block further behind (with chance $1 - \alpha$), so on average they gain
$$
\alpha - (1 - \alpha) = 2\alpha - 1
$$
blocks for every block found. For an attacker with 51% of the hashrate, that's only 0.02, so catching up from 6 blocks behind takes them 300 blocks on average. The attacker's secret branch and everyone else's branch have the same target, so between them they still find about one block every 10 minutes. I worked out the chances in this table for an attacker who starts 6 blocks behind by tracking, one block at a time, the chance that they're each number of blocks behind.

| $\alpha$ | Average blocks to catch up | Within a day (144 blocks) | Within a week (1,008 blocks) |
|---|---|---|---|
| 51% | 300 | 69% | 93% |
| 55% | 60 | 91% | almost 100% |
| 60% | 30 | 99% | almost 100% |

So even with most of the hashrate, the attacker can get unlucky. With 51%, they're still behind after a day about 31% of the time, and still behind after a week about 7% of the time. If they give up partway, every block they mined in secret pays them nothing, since none of those blocks end up in the blockchain.

A 51% attack also doesn't quite need half of the hashrate, because of stale blocks \cite{DeWa13}. Remember that when two miners find a proof-of-work at about the same time, one of the two blocks goes stale, so the hashes that went into it didn't add anything to the blockchain that won. The fraction of blocks that go stale is called the *stale rate*, which I'll write as $\rho$. The attacker's blocks never go stale, since nobody else is mining on their secret branch, so no other block ever has the same `hashPrevBlock` as one of theirs. Everyone else's blocks do go stale sometimes. Only a fraction $1 - \rho$ of their blocks end up on their branch, so it grows as fast as it would if they had $(1 - \alpha)(1 - \rho)$ of the hashrate and none of their blocks went stale. The attacker catches up eventually whenever their branch grows faster than that, which is when
$$
\alpha > (1 - \alpha)(1 - \rho) \iff \alpha > \frac{1 - \rho}{2 - \rho}.
$$
For a stale rate of 1%, only 49.75% of the hashrate is needed for a 51% attack, and for a stale rate of 10%, only 47.37%.

The stale rate helps the attacker in Satoshi's race too. Remember that $\alpha / (1 - \alpha)$ is how many blocks the attacker finds for every block everyone else finds. With stale blocks, everyone else's branch only grows as if they had $(1 - \alpha)(1 - \rho)$ of the hashrate, so that ratio becomes
$$
\frac{\alpha}{(1 - \alpha)(1 - \rho)},
$$
and every $C_z$ gets bigger. For an attacker with 10% of the hashrate who is 6 blocks behind, a stale rate of 1% raises their chance of catching up from about 1 in 530,000 to about 1 in 500,000, and a stale rate of 10% raises it to about 1 in 280,000. At the 1.7% stale rate from 2012, the attacker's chance only goes up to about 1 in 480,000, so stale blocks barely help them in this race. The stale rate matters more for anything that makes more blocks go stale, like blocks taking longer to reach every node.

Someone deciding which blocks end up in the blockchain sounds like it should be the end of Bitcoin, but there's a lot that an attacker with most of the hashrate still can't do. Every node checks every block itself, and no amount of chainwork can make a node accept a block that breaks the rules. So the attacker can\
reverse their own payments by building a branch where they spend the same bitcoin somewhere else, like with your car;\
leave any transaction they want out of their blocks; and\
refuse to build on anyone else's blocks, so that every block that ends up in the blockchain is theirs, and so are the new bitcoin and fees from every coinbase transaction.

The attacker can't\
spend a UTXO they don't have the private key for, since they'd still need a [signature](/posts/digital-signatures/) that satisfies its locking script;\
pay themselves more than the coinbase transaction allows; or\
change any of the other rules, since a block that breaks one gets rejected by every node no matter how much chainwork is behind it \cite{Nak08}.

Satoshi also argued that someone with more than half of the hashrate would make more money by just mining honestly and collecting the new bitcoin and fees, instead of attacking Bitcoin \cite{Nak08}. If people saw that payments could be undone, they'd trust bitcoin less, and it would probably be worth less, including all of the bitcoin the attacker has.

The members of a [mining pool](/posts/proof-of-work/) only search for a proof-of-work. Whoever runs the pool builds the candidate blocks, picking the transactions and writing the coinbase transaction. In June 2014, a pool called GHash.IO briefly had more than half of the network's hashrate \cite{GaHa14}, so for a short time, whoever ran that one pool could have undone their own payments, left out any transaction, or refused to build on anyone else's blocks. A lot of people worried that GHash.IO would try something like that \cite{GaHa14} \cite{Wil14}. It had reached 42% earlier that year too, in January, and some miners left it for other pools then \cite{Gil14}. In July 2014, GHash.IO promised to keep its share of the hashrate under 40%, and to ask miners to move to other pools if it got close \cite{Hig14}. By then, its share had already dropped to about 31% \cite{Wil14}.

## Changing the rules

At the start, I said the word fork gets used for two different things. So far every fork has been the first kind, between nodes that all follow the same rules. The second kind comes from changing the rules themselves. Remember from the [block size war](/posts/transactions/) that every node checks blocks against the rules in its own software, so if some nodes change their rules and others don't, the two groups can disagree about which blocks are valid at all. There are two ways a change like this can go.

:::definition
**Soft fork:** A soft fork is a change to the rules nodes check blocks against, after which every block that's valid under the new rules is also valid under the old rules.
:::

:::definition
**Hard fork:** A hard fork is a change to the rules nodes check blocks against, after which some block that's valid under the new rules is invalid under the old rules.
:::

A soft fork only tightens the rules, so the only thing it can do is make blocks invalid that used to be valid. A hard fork loosens at least one rule, so some blocks that used to be invalid become valid, and nodes still running the old rules reject them. That's what people mean when they say a hard fork isn't backwards compatible.

You've already seen one soft fork and one hard fork. [SegWit](/posts/transactions/) was a soft fork. A node running old software never sees the witnesses, and every block still looks like it's under the 1 MB limit to it, so it accepts every block the new rules accept. [Bitcoin Cash](/posts/transactions/) came from a hard fork. Its nodes accept blocks up to 8 MB \cite{Bit17}, and an old node rejects any block over 1 MB, no matter how much chainwork is on that block's branch. After the first block over 1 MB, the nodes running Bitcoin Cash's software and the nodes that kept the 1 MB limit were following two different blockchains, and they still are today. Both blockchains share every block up to August 1, 2017 \cite{Bit17}, so they started with the same UTXO set, and the same private keys spend those UTXOs on either one. That means anyone who had bitcoin at the time ended up with the same amount of Bitcoin Cash too.

Why does this difference matter? With a hard fork, every node has to upgrade, or it ends up on a different blockchain from everyone else who did upgrade. With a soft fork, nodes that don't upgrade still follow the same blockchain as everyone else, since every block on it is valid to them too. They just don't check the new rules themselves, so for those rules they're trusting whoever mines the blocks.

A soft fork does need most of the hashrate to come from miners who check the new rules, though. Say only 30% of the hashrate comes from upgraded miners, and a miner who hasn't upgraded mines a block that breaks one of the new rules. Upgraded nodes reject that block, but old nodes and the other 70% of the hashrate build on it, and that branch quickly gets more chainwork. Old nodes follow it, and upgraded nodes are stuck on their own branch, so you get the same split as a hard fork. If most of the hashrate comes from upgraded miners, the opposite happens. A block that breaks the new rules gets built on by a minority, the branch without it gets more chainwork, and old nodes follow that branch too, since every block on it is valid to them. The rule-breaking blocks go stale.

::figure[A soft fork where someone mines a block that breaks one of the new rules. Panel (a) is when only 30% of the hashrate comes from upgraded miners, and panel (b) is when most of it does. Each box is a block, and each arrow runs from a block's `hashPrevBlock` to the block before it, with the arrow on the far left running off to earlier blocks. In both panels, the block with the thicker outline, labelled *breaks a new rule*, starts the top branch, and the bottom branch is the one without it. In panel (a), the top branch gets more chainwork, so old nodes follow it, while upgraded nodes are left on the bottom branch. In panel (b), the bottom branch gets more chainwork and every node follows it, so the block that breaks the new rule, shaded with a dashed outline, goes stale.]{src="/images/soft-fork-hashrate.svg"}

This is why soft forks are switched on by having miners say they support them first. The new software comes with the new rules turned off, and only starts checking them once enough blocks show support. I mentioned [the switches in `nVersion`](/posts/blocks-and-the-blockchain/) when I went through blocks, and SegWit's switch had to be on in 1,916 out of 2,016 blocks, which is 95% \cite{LLW15}. Support gets counted in the same 2,016-block periods that the target changes in. Once one of those periods has enough blocks with the switch on, the change is *locked in*, meaning it's going to switch on no matter what happens after. It switches on one period later, so anyone who hasn't upgraded yet has about two weeks to do it \cite{WTM+15}.

The most recent soft fork (at the time of writing) was Taproot, which added the [Taproot locking scripts](/posts/locking-scripts/). <!-- VERIFY still true as of publishing --> Its switch was bit 2 of `nVersion`, counting from 0 at the rightmost bit, and it needed 90% of the blocks in a period instead of 95% \cite{Bit21}. [Block 687,284](https://mempool.space/block/00000000000000000001fed67d51f261ca3ca19fb281e52c6173f1c5f889c84e), from the period where Taproot got that support, has an `nVersion` of `0x2000e004`. Each hex digit is 4 bits, so the last digit holds bits 0 to 3. That digit is 4, or `0100` in binary, which means bit 2 is on. The `2` at the front is `0010`, which starts with the top 3 bits, `001`, and the `e` is three of the extra bits that whoever builds the block can set freely.

Taproot got enough support in June 2021, which locked it in \cite{Bit21b}, but it didn't switch on one period later like SegWit did. The release of Bitcoin Core that added Taproot also set the earliest block it could switch on at, block 709,632, so that's where it switched on, in November 2021 \cite{Bit21} \cite{WNT20a}.

## Two forks from Bitcoin's history

All of the forks so far have been made-up examples, so I'll finish with two that really happened. Both came from bugs in Bitcoin's early years. In 2010, a bug let someone create billions of bitcoin, and the fix was a soft fork put out within a few hours, which ended in a reorg. In 2013, a new release of Bitcoin Core turned out to be a hard fork without anyone realizing, and the network split in two until enough miners went back to the older release.

### The 184 billion bitcoin bug

On August 15, 2010, someone noticed that block 74,638 had a transaction in it that created about 184 billion bitcoin out of nothing \cite{Bit26h}, which is almost 9,000 times the [21 million bitcoin](/posts/proof-of-work/) there will ever be. The transaction had one input worth 0.5 bitcoin and two outputs worth 92,233,720,368.54275808 bitcoin each \cite{Gar10}, and every node had checked it and accepted it. So how did every node miss that?

Remember that a transaction whose outputs add up to more than its inputs has a negative fee, and [every node rejects it](/posts/transactions/). Nodes did run that check here, but the problem was in how they added amounts up. A [UTXO's amount](/posts/utxos/) is a 64-bit whole number of satoshis, and nodes stored it as a *signed* integer, using a format called *two's complement*. Normally a 64-bit bitstring $b_{63} b_{62} \ldots b_0$ stands for $\sum_{i=0}^{63} b_i 2^i$, but in two's complement the top bit is worth $-2^{63}$ instead of $+2^{63}$, so the bitstring stands for
$$
-b_{63} 2^{63} + \sum_{i=0}^{62} b_i 2^i.
$$
With the top bit off, that's an ordinary number from 0 up to $2^{63} - 1$, which is the biggest amount a node could hold. With the top bit on, it's a negative number, from $-2^{63}$ up to $-1$. To add two amounts, the computer adds the two bitstrings like ordinary binary numbers, and the result gets read in two's complement again.

Each output was worth $2^{63} - 500{,}000$ satoshis, which is `0x7ffffffffff85ee0` in hex. The first hex digit, 7, is `0111` in binary, so the top bit is off and nodes read each output correctly. Adding the two outputs gives $2^{64} - 1{,}000{,}000$, or `0xfffffffffff0bdc0`. That still fits in 64 bits, but the first hex digit is now `f`, or `1111`, so the top bit is on, and nodes read the total as
$$
-2^{63} + (2^{63} - 1{,}000{,}000) = -1{,}000{,}000
$$
satoshis, or $-0.01$ bitcoin. That's less than the 0.5 bitcoin going in, so the check passed. (By the same math, the fee came out to $0.5 - (-0.01) = 0.51$ bitcoin.)

About five hours later, a new release of Bitcoin Core (it was just called Bitcoin back then) came out that rejected transactions like this one \cite{Bit26h}. It only made the rules stricter, so it was a soft fork. Nodes running the new release treated block 74,638 as invalid and undid it, even though that left them on the branch with less chainwork. No amount of chainwork gets a node to accept a block that breaks its rules. Miners running the new release built on the block before 74,638 instead, while miners that hadn't upgraded kept building on top of the bad block.

This is the soft fork case from earlier where most of the hashrate ends up checking the new rules. As more miners upgraded, the new branch grew faster than the old one, and it overtook the old branch at block 74,691 \cite{Bit26h}. Every block on the new branch was valid to old nodes too, so they reorganized onto it without upgrading. That undid block 74,638 on every node, and the 184 billion bitcoin stopped existing.

### The 2013 split

The second fork, in March 2013, was a hard fork that nobody planned. Bitcoin Core had just put out a new release, numbered 0.8, and someone mined a block with more transaction inputs than any block before it \cite{And13}. Nodes running 0.8 accepted the block, but some nodes running older releases rejected it.

So why would two releases of the same software disagree about a block? Every node saves its copy of the blockchain and the UTXO set to disk, and older releases used a separate program for that, which could only make so many changes in one go. Adding this block took more changes than that, so older nodes couldn't add it and treated it as invalid. Release 0.8 had switched to a different program without that limit \cite{And13}. Nobody had ever meant the limit to be one of Bitcoin's rules, but since older nodes rejected any block that went over it, it basically was one. That made 0.8 a hard fork compared to older releases, since it accepted a block they rejected, and nobody noticed until that block showed up.

Miners with about 60% of the hashrate were running 0.8, so the branch with the big block kept getting more chainwork, while older nodes stayed on their own branch without it \cite{And13}. This is the hard fork split from earlier, where nodes that don't upgrade end up on a different blockchain from everyone who did. Ending it meant either getting every older node to upgrade, or getting the branch with the big block to lose, and it went the second way. Whoever ran two mining pools, BTC Guild and Slush, switched their nodes back to release 0.7, which put most of the hashrate on the branch without the big block \cite{And13}. That branch overtook the other one, and since every block on it was also valid to 0.8 nodes, they reorganized onto it.

While the network was split, someone pulled off a large double spend by getting one transaction recorded on one branch, and a different transaction spending the same UTXO recorded on the other. Once every node was on the same branch, the transaction on the losing branch was gone. That's the attack on your car from earlier, except nobody needed any hashrate of their own, since the two branches were already there. I'll note that the write-up of the incident says it was done by someone experimenting to see if it was possible, not to steal anything \cite{And13}.

So, back to the questions from the start. When two blocks show up at once, every node ends up on whichever branch gets the most chainwork, the other block goes stale, and its transactions go back into mempools. Someone can undo a payment by mining a branch in secret, but against an attacker with 10% of the hashrate, waiting for 6 confirmations leaves them about a 0.024% chance. Waiting only stops working once someone has about half of the hashrate, and even then, no amount of hashrate gets a node to accept a block that breaks its rules.

