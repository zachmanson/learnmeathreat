---
title: Blocks and the Blockchain
date: 2026-09-29
tags: ["Bitcoin"]
excerpt: "What's inside a Bitcoin block, how each block points back to the one before it, and what it actually means for a transaction to be recorded."
slug: blocks-and-the-blockchain
draft: false
---

When I went through [transactions](/posts/transactions/), I kept saying that a transaction gets "recorded" without ever saying what that means. All I've said so far is that transactions get recorded in batches called *blocks*, about one every 10 minutes, and that there's a limit on how much a block can hold. Every time you make a transaction, it sits in mempools all over the network until it's recorded. At some point it has to go from "a transaction nodes have heard about" to "a transaction that's part of the record". So what actually happens between those two?

The point of this post is to fill in that gap. I'm going to go through what a block actually is, what's stored in one, and how blocks are linked together into the record, which is called the blockchain.

## What is a block?

A block has two parts: a header with information about the block itself, and the list of transactions it records. Most of the interesting stuff about blocks is in the header, so I think it's worth defining both formally.

Since a block contains a header, I'll define the header first and then the block, so that neither definition leans on one you haven't seen yet.

:::definition
**Block header:** A block header is an 80-byte 6-tuple comprising\
a 32-bit version number (`nVersion`), whose bits are also used to say whether whoever built the block supports a proposed change to the rules;\
the 256-bit hash of the previous block's header (`hashPrevBlock`);\
the 256-bit [Merkle root](/posts/merkle-trees/) of the transactions listed in the block (`hashMerkleRoot`);\
a 32-bit timestamp (`nTime`), in seconds since January 1, 1970;\
a 32-bit encoding of the target (`nBits`), a 256-bit number that the hash of the header must not be above; and\
an arbitrary 32-bit number (`nNonce`) set by whoever builds the block.
:::

:::definition
**Block:** A Bitcoin block is a 2-tuple comprising\
a block header, and\
a variable-length list of [transactions](/posts/transactions/) whose Merkle root is the header's `hashMerkleRoot`.
:::

::figure[One block, drawn as its two parts with a dashed line between them. The top part, labelled *header*, is split into the header's six fields. The bottom part, labelled *transactions*, is the block's list of transactions, from tx 1 to tx 8, with a Merkle tree built over them. Each dot is the hash of the two nodes joined to it from below, and the box at the top of the tree is the Merkle root, $h_{\text{root}}$. The line from $h_{\text{root}}$ to the `hashMerkleRoot` field shows where the Merkle root is stored.]{src="/images/block-structure.svg"}

I'll go through each field of the header in this post, but only briefly for `nBits` and `nNonce`. Those two are about how whoever records transactions builds a block in the first place, which needs a lot more explaining than fits here.

Like with transactions, I think this is a lot easier to understand once you can see a real one. The obvious block to use is the one that recorded the [example transaction](/posts/transactions/), so that's the one I'll use for the rest of this post. It was made on October 10, 2026, and has 5,303 transactions in it. Its header is

| Field | Value |
|---|---|
| `nVersion` | `0x252b8000` |
| `hashPrevBlock` | `00000000…0a6e5dae` |
| `hashMerkleRoot` | `933ae0d8…f1f33d8d` |
| `nTime` | 1,791,654,788 (17:53:08 UTC on October 10, 2026) |
| `nBits` | `0x17021ef0` |
| `nNonce` | 2,950,587,237 |

If you want to check for yourself, you can look this block up on [mempool.space](https://mempool.space/block/0000000000000000000106f49c5bcac1c4d1641bac9574b7a7caa2c74b61dd34).

:::note
I wrote `nVersion` in hex because as a normal number, 623,607,808, it doesn't look like a version number at all. These days the top 3 bits are always `001`, and the other 29 are used as separate on/off switches instead of as one number. Whoever builds a block can turn one on to say they support a proposed change to Bitcoin's rules. For [SegWit](/posts/transactions/), that switch had to be on in 1,916 out of 2,016 blocks in a row (about two weeks' worth), which is how the 95% support was measured \cite{WTM+15}. A proposal from 2018 sets aside 16 of the 29 as extra bits that whoever builds the block can set freely, the same way as `nNonce` \cite{Btc18}. In the example block, every bit that's on apart from the top 3 is one of those 16.
:::

The header is 80 bytes no matter how many transactions the block holds, so the transactions make up almost all of the block's size. The example block is 1,700,427 bytes, which is over the 1 MB limit from before SegWit, but its [weight](/posts/transactions/) is 3,994,800, just under the 4 million weight unit limit, so this block was pretty much full.

## The block hash

Just like transactions have a `txid`, blocks are identified by a hash, called the *block hash*. It's the header [serialized](/posts/keys-and-addresses/) field by field in the order of the definition, then hashed with $\operatorname{SHA-256}^2$,
$$
\text{block hash} = \operatorname{SHA-256}^2(\operatorname{bytes}(\text{header})).
$$
Only the 80-byte header gets hashed, not the list of transactions. For the example block, the block hash is

```
0000000000000000000106f49c5bcac1c4d1641bac9574b7a7caa2c74b61dd34
```

and like a `txid`, it's printed with its [bytes reversed](/posts/transactions/).

You might have noticed that this hash starts with a lot of zeros (19 of them), and that isn't a coincidence. The outputs of $\operatorname{SHA-256}$ are [uniformly distributed](/posts/hash-functions/), so you'd expect the first hex digit to be 0 only one time in 16. Getting the first 19 digits all 0 by chance happens about once every $16^{19} \approx 7.6 \times 10^{22}$ hashes, which is about 75.6 *sextillion*. A block hash has to start with a large number of zeros, and how many depends on `nBits`. Finding a header whose hash has that many zeros is really hard, but you'll have to trust me on that for now, since how it works needs a post of its own.

So if the transactions aren't hashed into the block hash, what stops someone from swapping one of them out for another?

## The Merkle root

The header can't hold every transaction, since it's only 80 bytes, but it does hold the [Merkle root](/posts/merkle-trees/) of a Merkle tree built over every transaction in the block. The tree's items are the transactions, $\text{tx}_1, \text{tx}_2, \dots$, in the same order as the block's list, so $\text{tx}_1$ is the first transaction in the list, $\text{tx}_2$ is the second, and so on. Bitcoin uses $\operatorname{SHA-256}^2$ as the tree's hash function. Recall that a `txid` is $\operatorname{SHA-256}^2$ of the transaction, so the leaves are just the transactions' `txid`s, and every hash above them is
$$
\operatorname{SHA-256}^2(h_{\text{left}} \| h_{\text{right}}),
$$
with the [last hash in a layer duplicated](/posts/merkle-trees/) whenever a layer has an odd number of them \cite{Ant17}.

Since [changing any item changes the Merkle root](/posts/merkle-trees/), changing any transaction in the block changes `hashMerkleRoot`, which changes the block header, which changes the block hash. Adding, removing, or reordering transactions does the same thing. So putting the Merkle root in the header means the block hash covers every transaction, even though only the header gets hashed.

:::note
You might have noticed a problem with this. Remember that a `txid` leaves out the [witness](/posts/transactions/), so the Merkle root in the header doesn't actually cover any of the signatures. The obvious fix would be to build the tree out of hashes of the whole transactions, witnesses and all. The problem is that this changes how `hashMerkleRoot` gets worked out, so any node that hadn't updated its software would get a different Merkle root for basically every new block and reject it.

What SegWit did instead was add a second Merkle tree, which I'll call the witness tree. It's built the same way, except each leaf is $\operatorname{SHA-256}^2$ of a transaction with its witness included \cite{LLW15}. A hash of the witness tree's root then goes into one of the outputs of the block's first transaction. Whoever builds the block writes that transaction themselves. (That transaction's own leaf in the witness tree is just 256 zero bits, since otherwise its leaf would depend on the hash written inside it.) Since that output is part of the first transaction, it's covered by that transaction's `txid`, which is one of the leaves of the Merkle tree above. So if someone changes a witness, the witness tree's root changes, the first transaction's `txid` changes, and then `hashMerkleRoot` and the block hash change too.
:::

The Merkle tree also lets you prove that one transaction is in the block without sending the whole block. Remember that a [Merkle proof](/posts/merkle-trees/) needs one hash for every layer below the root, which is $\log_2 L$ rounded up for $L$ items. The example block has 5,303 transactions, and $2^{12} = 4{,}096$ is less than that while $2^{13} = 8{,}192$ is more, so a Merkle proof that the example transaction is in the block is 13 hashes, or $13 \times 32 = 416$ bytes. Without a proof, you'd need every transaction's `txid` to rebuild the Merkle root yourself, which is $5{,}303 \times 32 = 169{,}696$ bytes.

So why would you only want to check one transaction? Say you have a wallet on your phone. Downloading and checking every block ever made would take a lot of storage and data, so instead your wallet can keep only the headers. There have been about 971,000 blocks up to the example block, so at 80 bytes each, that's only about 78 MB. To check that a payment to you was recorded, your wallet asks a node for a Merkle proof of that transaction, and checks it against the Merkle root in the header of the block it's in. Satoshi described this in the 2008 paper that first introduced Bitcoin \cite{Nak08}. It only works if your wallet's headers are the same ones every node has, and a fake header is hard to make for the same reason the block hash starts with 19 zeros.

:::note
The duplicated last node actually caused a real bug in Bitcoin. Remember that the three items $\text{tx}_1, \text{tx}_2, \text{tx}_3$ give the same Merkle root as the four items $\text{tx}_1, \text{tx}_2, \text{tx}_3, \text{tx}_3$. Say a valid block has three transactions. Someone could copy its header, change its list of transactions to $\text{tx}_1, \text{tx}_2, \text{tx}_3, \text{tx}_3$, and send that to nodes. The Merkle root still matches, so this fake block has the same block hash as the real one. The fake block is invalid, since it has $\text{tx}_3$ twice, which is a double spend, so nodes rejected it. The problem was that back then, a node remembered every block hash it had rejected and refused anything with that hash from then on. So if a node saw the fake block first, it would also refuse the real block when it arrived, and end up with a different record from every other node \cite{Voi12}. Bitcoin Core fixed this by spotting lists with duplicated transactions at the end and rejecting them without marking the block hash as bad \cite{AnHa23}. The duplication rule itself never changed.
:::

## Chaining blocks together

Every block header contains the block hash of the previous block in `hashPrevBlock`, and this is what chains the blocks together. The example block's `hashPrevBlock` is

```
00000000000000000001b28be32ab93b450fd43b07f8590d80caa7580a6e5dae
```

which is the block hash of the block right before it. That block's header holds the block hash of the one before it, and so on, all the way back to the very first block. This chain of blocks is the record I've been talking about this whole time, and it's called the *blockchain*.

Since the blocks form one chain, each block is also given a number called its *height*, which is how many blocks came before it. The very first block has a height of 0, so the block at height 970,800 is the 970,801st block. The height isn't stored in the header at all, since any node can work it out by counting back along the chain, but it's the usual way to refer to a block. The example block is at height 970,800, so I'll call it "block 970,800" from now on.

::figure[Three blocks in a row, block 970,798, block 970,799, and block 970,800, each drawn as its two parts with a dashed line between them. The top part, labelled *header*, lists the header's six fields. The bottom part, labelled *transactions*, is a Merkle tree over the block's transactions, drawn with only four leaves to keep it small, and the line from its root up to the header is the Merkle root being stored in `hashMerkleRoot`. Each arrow runs from a block's `hashPrevBlock` to the block before it, and the arrow on the far left runs off to the blocks before block 970,798.]{src="/images/block-chain.svg"}

You might be familiar with the old story about the world resting on the back of a massive turtle, which stands on the back of another turtle, which stands on another, and so on, turtles all the way down. Since every block points to the one before it, the blockchain might seem like the same thing, but unlike the turtles, it actually stops at block 0. Block 0 is called the *genesis block*, and it's special because nothing came before it. Satoshi created it on January 3, 2009. There's no previous block for the genesis block to point at, so its `hashPrevBlock` is just 256 zero bits as a placeholder. The genesis block has this text written into it,

```
The Times 03/Jan/2009 Chancellor on brink of second bailout for banks
```

which is a newspaper headline from that day \cite{Ant17}. Nobody could have known that headline before it was printed, so the genesis block couldn't have been made before January 3, 2009, and since every other block chains back to it, none of them could have either.

So what's the point of chaining the blocks together? Say the person who made a payment in block 970,700, which is 100 blocks back, wants to swap it for a transaction that sends the same bitcoin back to themselves. Swapping that transaction changes block 970,700's Merkle root, and so its block hash. Now in their copy of the blockchain, block 970,701's `hashPrevBlock` points at a block that isn't there anymore. To fix that, block 970,701's `hashPrevBlock` would have to change, which changes its block hash and breaks block 970,702, and so on. In other words, you can't change one old block on its own. You'd have to rebuild every block after it too \cite{Nak08}.

This is also why you only need the newest block hash to check everything before it. Say you know block 970,800's block hash, and someone sends you their copy of the blockchain. You can hash each header and check that it matches the next block's `hashPrevBlock` all the way up to block 970,800, and check each block's transactions against its Merkle root. If anything in their copy was changed, one of those checks fails, or their block 970,800 doesn't have the block hash you know.

To be fair, recomputing a hundred block hashes would take a computer a fraction of a second. However, each rebuilt block's hash would also have to start with enough zeros, like block 970,800's 19, so rebuilding a hundred blocks means finding a hundred hashes like that.

The blockchain also puts the blocks in order. Block 970,800 couldn't have been made before block 970,799, since it contains block 970,799's block hash, and nobody could have known that hash in advance.

The chain only gives the order, though, not the time. That's what `nTime` is for. It's set by whoever built the block, and there's no single clock every computer on the network agrees on, so nodes can't check it exactly. Instead, they accept any `nTime` inside a window. It has to be later than the median (the middle value once they're sorted) of the `nTime`s of the 11 blocks before it, and no more than 2 hours ahead of the time on the node checking it \cite{AnHa23}. For block 970,800, that median was 16:54:16 UTC, from block 970,794, and its own `nTime` is 17:53:08 UTC, about an hour later. Using the median means one block with an `nTime` that's way off can't drag the bottom of the window with it, since one value at the far end of the sorted list doesn't change which one is in the middle. It also means a block's `nTime` can be earlier than the block right before it, as long as it's after the median. Block 970,800's `nTime` is 456 seconds after block 970,799's, which is a bit under the usual 10 minutes.

## Getting a block added to the chain

When someone builds a new block, they send it to their peers, the same way a transaction gets broadcast.

When a node receives a new block, it checks it before passing it on, just like with transactions. It checks that\
`hashPrevBlock` is the block hash of the newest block it has;\
`hashMerkleRoot` matches the Merkle root of the block's transactions;\
the block hash starts with enough zeros for its `nBits`;\
`nTime` is inside the window from before;\
every transaction passes the [checks a node runs on a single transaction](/posts/transactions/); and\
the block's weight isn't more than 4 million.

There are a few more rules, like what `nBits` is allowed to be and some extra rules for the block's first transaction, but these are the ones that matter here. If any check fails, the node rejects the whole block. If they all pass, the node adds the block to its copy of the blockchain and updates its [UTXO set](/posts/utxos/). Every UTXO the block's transactions spend gets removed, and every output they create gets added. When I first explained the UTXO set, I said nodes change their UTXO sets as soon as they hear about a transaction, but that was a simplification. A node's UTXO set only changes when a block is added, and until then a transaction just sits in its mempool.

:::note
So what happens if two transactions in the same block spend the same UTXO? Nodes check a block's transactions one at a time, in the order they're listed, and update the UTXO set after each one. Once the first of the two is checked, the UTXO it spends is gone from the set, so the second one fails and the whole block gets rejected. Checking in order also means a transaction can spend an output created by a transaction earlier in the same block, since that output is already in the set by the time it's checked.
:::

Once the block is added, every transaction in it gets removed from the node's [mempool](/posts/transactions/), since it's been recorded now. Any transaction still in the mempool that spends the same UTXO as one in the block gets thrown out too, since it's now a double spend.

Say you're selling your car and the buyer pays you in bitcoin. Once their transaction is in a block, it has one *confirmation*, and every block added after that counts as another. The example transaction got its first confirmation in block 970,800 and its second in block 970,801. Remember that swapping out a transaction in an old block means rebuilding every block after it. So the more confirmations the buyer's payment has, the more blocks they'd have to rebuild to swap it for one paying themselves, which is why people usually wait for a few (6 is a common choice) before handing over the car.

So, back to the question from the start: what does it mean for your transaction to be recorded? It means it's in a block on the blockchain. That block's Merkle root covers your transaction and its block hash covers the Merkle root. The next block's `hashPrevBlock` covers that block hash, and so on up to the newest block. To take your transaction back out, someone would have to rebuild every block from yours onward, and that gets harder with every block that's added.
