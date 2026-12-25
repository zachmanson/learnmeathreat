---
title: Proof-of-Work and Mining
date: 2026-09-30
tags: ["Bitcoin"]
excerpt: "How Bitcoin decides who gets to add the next block without anyone in charge, and why people spend so much computation trying to be the one who does."
slug: proof-of-work
draft: false
---

So far we've seen what's inside a block, and how each block points back to the one before it to make up the [blockchain](/posts/blocks-and-the-blockchain/). What I haven't really talked about is where new blocks come from. I told you that one gets added about every 10 minutes, and I asked you to trust me that finding a block hash with enough zeros is really hard. I never said who's out there finding them, why it has to be so hard, or why anyone would bother adding blocks to the blockchain in the first place.

The point of this post is to answer those three questions. Before I get to any of them though, I want to go back to how nodes keep track of the blockchain, since that's where the reason for all of this comes from.

Every node keeps its own copy of the blockchain and checks every new block itself, so nobody has to trust anyone else. However, there's a problem with this that I skipped over. Say you're selling your car again, and two new blocks show up at around the same time. One has the buyer's payment to you in it, while the other has a transaction that sends the same bitcoin back to the buyer instead. Each block is valid on its own, but they both have the same `hashPrevBlock`, so only one of them can come next. Putting the transaction that sends the bitcoin back in a later block wouldn't work either, since it spends the same bitcoin as the buyer's payment, which would make it a [double spend](/posts/utxos/).

Nodes can also receive the two blocks in different orders. If half the nodes add the buyer's payment to their copy of the blockchain and the other half add the block that sends the bitcoin back, then half of the network thinks you got paid while the other half doesn't.

In other words, nodes don't just need to check blocks; they also need to agree on which block comes next. Getting everyone to agree on the same blockchain is called *consensus*, and the hard part for Bitcoin is that this needs to be achieved without any central authority. The way Bitcoin does it is with a mechanism called *Proof-of-Work*, but I think it makes a lot more sense once you've seen what goes wrong without it.

## Anyone can build a block

So who is this "whoever builds the block" I kept bringing up when I went through blocks? It can be anyone running a node. Say that's you. Your [mempool](/posts/transactions/) is full of transactions that haven't been recorded yet, so you pick some of them (usually the ones with the highest fees per virtual byte, since the fees go to whoever records them), build a Merkle tree over them, and fill in a header. The Merkle root goes in `hashMerkleRoot`, the block hash of the most recent block goes in `hashPrevBlock`, and so on. I'll call this a *candidate block*, since it isn't part of the blockchain yet and might never be.

Every other node in the network can be doing the same thing at the same time, and it's very likely that their candidate blocks won't match yours. Mempools don't have to be synchronized across the network, and everyone picks their own transactions to include in their candidate blocks. However, all of these candidate blocks point back to the most recent block in the blockchain, meaning that at most one of them can be appended next.

Let's temporarily ignore the rule about a block hash needing to start with a lot of zeros. Without it, building a candidate block is basically free, since hashing a few thousand transactions takes a computer a fraction of a second. There are thousands of nodes, so there could be thousands of valid blocks every second, all trying to be the next one appended to the blockchain. The two blocks from your car sale would be happening constantly, and nodes would have a really hard time agreeing on anything.

## Who gets to add the next block?

So how do you get from thousands of candidate blocks down to one? The easy fix would be to put someone in charge of choosing. This is what a bank does, but then everyone has to trust whoever is in charge, and that person could leave your transactions out of every block. Avoiding that is basically the reason Bitcoin exists.

The next idea is to have the nodes vote. The problem here is that nobody checks who you are when you start running a node, so one person could run a million fake nodes on a single computer and win every vote. This is called a *Sybil attack* \cite{Dou02}.

Satoshi's idea was to tie the choice to computation instead \cite{Nak08}. Before nodes will accept your candidate block, it has to come with the solution to a puzzle, and the only way to solve the puzzle is to keep guessing until you get lucky. For block 970,800, it took about 570 sextillion guesses on average. Whoever solves the puzzle for their candidate block first sends it out, and the other nodes check it and add it to their copies of the blockchain. A Sybil attack doesn't help you here, since a million fake nodes on one computer still only make as many guesses as that one computer can.

The set of rules that nodes follow to reach consensus is called a *consensus mechanism*, and Satoshi's is called Proof-of-Work. To make this a bit more rigorous, I'll define it formally.

:::definition
**Proof-of-Work:** Proof-of-Work is a consensus mechanism with two rules:\
a node only accepts a block that comes with the solution to a puzzle that can only be solved by guessing; and\
a node that has to choose between different blockchains chooses the one whose puzzles take the most guesses on average, added up over all of its blocks.
:::

This post is mostly about the first rule, and you've actually already seen the puzzle. It's the rule I just told you to ignore, that a block hash has to start with a lot of zeros. Each guess means changing something in your candidate block's header, like `nNonce`, and hashing the header again to see if you got enough of them. You're stuck guessing because the outputs of $\operatorname{SHA-256}$ are [unpredictable](/posts/hash-functions/), so the only way to find out what a header hashes to is to hash it.

:::note
Satoshi didn't invent this kind of puzzle. The Bitcoin paper says it uses "a proof-of-work system similar to Adam Back's Hashcash" \cite{Nak08}. Back proposed Hashcash in 1997 to cut down on spam email \cite{Bac02}. The idea was that before sending an email, your computer would find a hash that started with a certain number of zero bits, and whoever received the email could check it with a single hash. That's nothing for one email, but it adds up fast for someone sending millions of them. Spam is basically the same problem as a Sybil attack, since it's one person acting like lots of different senders.
:::

The puzzle is also what makes old blocks hard to change. Remember that to swap out a payment in block 970,700, you'd have to rebuild that block and every block after it. If blocks were free to build, that would take a fraction of a second. With Proof-of-Work, every one of those rebuilt blocks needs its own solution.

To be fair, the puzzle doesn't settle everything. Two people can still solve it at roughly the same time, and then the network is back to having two blocks to choose from. The second rule can't pick between them right away either. The two blocks have the same target, so both blockchains took the same number of hashes on average. It's only settled once someone adds another block to one of them, and until then each node builds on whichever block it got first but holds on to the other one too. However, solving the puzzle takes so many hashes that this only happens once in a while, instead of thousands of times a second.

## How many zeros is enough?

"A lot of zeros" is a bit vague, so I'm going to make this more exact. Recall that one of the six fields in a [block header](/posts/blocks-and-the-blockchain/) is `nBits`, which encodes a 256-bit number called the target. I'll write the target as $\tau$. A block hash is also 256 bits, so you can read it as a number too, and the actual rule is that this number can't be above $\tau$.

I'll call this rule the PoW condition, and formally it looks like this.

:::definition
**PoW condition:** A block header satisfies the Proof-of-Work (PoW) condition if
$$
\operatorname{SHA-256}^2(\operatorname{bytes}(\text{header})) \leq \tau,
$$
where the hash is read as a 256-bit number (with its bytes reversed, the same way block hashes are printed), and $\tau$ is the 256-bit target encoded in the header's `nBits`. A block header that satisfies this condition is called a *proof-of-work*.
:::

:::note
The names here are a bit confusing. I'll write Proof-of-Work with capitals for the consensus mechanism, and proof-of-work in lowercase for a single solution to the puzzle.
:::

It's called a proof because of how unlikely you are to find a header like that without doing the work. You could get lucky with the very first header you hash, but for block 970,800 the chance of that was about 1 in 570 sextillion. So a header that satisfies the PoW condition serves as proof that the computation was done to find it. Checking that proof is the easy part, since it only takes one $\operatorname{SHA-256}^2$ of the header.

However, a proof-of-work alone does not make a block valid. The block still has to pass all the other [checks a node runs](/posts/blocks-and-the-blockchain/), so if there's a double spend in it, every node rejects it and all of those hashes were for nothing.

You might be wondering how `nBits` can hold a 256-bit number when it's only 32 bits itself. It works a lot like scientific notation, where you only write down the first few digits of a number and how big it is. The first byte of `nBits` says how many bytes long $\tau$ is, counting from the first of the other three bytes. Those three bytes are the first three bytes of $\tau$, and every byte after them is zero \cite{Ant17}. This saves 28 bytes in every header compared to storing all of $\tau$.

So why make $\tau$ 256 bits at all? It gets compared to a block hash, which is 256 bits, so nodes have to expand `nBits` back into a full 256-bit number first. This does mean that $\tau$ can only be a number that fits in `nBits`, so it can't be just any 256-bit number. The steps between those numbers are tiny though. For block 970,800, the next biggest target that fits is only about 0.0007% bigger.

For block 970,800, `nBits` is `0x17021ef0`. The first byte is `17`, which is 23 in decimal, so $\tau$ is 23 bytes long and starts with the bytes `021ef0`. Here's $\tau$ written out with all 64 hex digits, above the block hash.

```
target:     000000000000000000021ef00000000000000000000000000000000000000000
block hash: 0000000000000000000106f49c5bcac1c4d1641bac9574b7a7caa2c74b61dd34
```

The target starts with 19 zeros, so any hash that isn't above it has to start with at least 19 zeros too. This is where all those zeros come from.

## Finding a proof-of-work

So how do you find a header that satisfies the PoW condition? You build a candidate block, hash its header, and then compare that hash to $\tau$. If the hash is too high, you change something in the header and try again. This is where `nNonce` comes in. Its purpose is to be an arbitrary number that you can change as much as you want while you search, without touching anything else in the block.

:::note
We've seen the word "nonce" before, for the number $k$ in a [digital signature](/posts/digital-signatures/), but the two are used very differently. $k$ has to be secret and different for every signature, or anyone can work out your private key. `nNonce` is public, every node reads it, and two blocks can have the same one.
:::

Remember that the outputs of $\operatorname{SHA-256}$ are [uniformly distributed](/posts/hash-functions/), so each header you try is equally likely to hash to any 256-bit number. Changing even one bit of the header also gives you a completely different hash, so a hash that's too high doesn't tell you anything about which header will work.

Here's what this looks like for block 970,800, whose `nNonce` was 2,950,587,237. I took its header and hashed it again with the `nNonce` one lower and one higher, with everything else in the block header the same.

| `nNonce` | Block hash |
|---|---|
| 2,950,587,236 | `6eb2f57196b8790d…cf26d62e` |
| 2,950,587,237 | `0000000000000000000106f4…4b61dd34` |
| 2,950,587,238 | `545a6985eff31bce…c50132d8` |

The two hashes on either side look nothing like the one that worked, so even being one away from a working `nNonce` gives you no hint that you're close.

Hashing header after header like this is what people mean when they talk about *mining*. A computer builds a candidate block and goes through one `nNonce` after another until it finds a proof-of-work, or until someone else finds one first. If someone else does, its candidate block doesn't point back to the most recent block anymore, so it has to build a new one and start over. Formally, we can define mining like this.

:::definition
**Mining:** Mining is the process of building candidate blocks and searching for one whose header satisfies the PoW condition. A *miner* is anyone who does this.
:::

This is close to finding a [preimage](/posts/hash-functions/), but it's a lot easier. For a preimage, you need an input that hashes to one exact output, but for mining, any output from 0 up to $\tau$ is valid. A bigger $\tau$ means more outputs count, so $\tau$ is what sets how hard it is to find a proof-of-work.

## What's in it for the miner?

Mining requires a lot of computation, which costs money. We can't trust that people will keep extending the blockchain forever out of everyone's good will, so why would anyone do it? The answer is that whoever mines a block is rewarded.

When I went through [what a node checks](/posts/blocks-and-the-blockchain/), I mentioned that there are some extra rules for the block's first transaction. Those rules say that the first transaction (so the leftmost leaf of its Merkle tree) has to be of a special kind.

:::definition
**Coinbase transaction:** A coinbase transaction is the first transaction in a block. It has the same form as any other [Bitcoin transaction](/posts/transactions/), except that it has exactly one input, which doesn't spend a UTXO. In that input,\
the `txid` is 256 zero bits;\
`vout` is `0xffffffff`; and\
the `scriptSig` is between 2 and 100 bytes of any data the miner wants.
:::

The input doesn't spend a UTXO, so there's no locking script for its `scriptSig` to unlock. Nodes never run it as a script, which is why it can hold whatever the miner likes.

Every block has exactly one coinbase transaction, and it's the only kind of transaction that can create new bitcoin \cite{Ant17}. Remember the pane of glass I used for [UTXOs](/posts/utxos/)? I said that the only time new glass is added is when new bitcoins are created, and this is where that happens. The coinbase transaction's outputs can add up to at most
$$
\text{a fixed amount of newly minted bitcoin} + \text{the block's transaction fees}.
$$
The miner writes this transaction themselves, so they lock the new bitcoin and the fees to their own keys. If they try to pay themselves even 1 [satoshi](/posts/utxos/) more than they're allowed to, every node rejects the entire block.

There's one more rule about the `scriptSig`, which is that since March 2013 it has to start with the block's height \cite{And12b}. Block 970,800's coinbase transaction has a `scriptSig` that starts with the byte `03`, which says the next 3 bytes are one piece of data, the same way a script marks data. Those bytes are `30d00e`, which is 970,800 in hex (`0ed030`) with its bytes reversed. Further along in the same `scriptSig`, some of the bytes, read as text, spell out `MARA Made in USA 🇺🇸`. MARA is the company that mined this block, and since the rest of the `scriptSig` can be anything, they put their name in it. The newspaper headline in the [genesis block](/posts/blocks-and-the-blockchain/) is in its coinbase transaction's `scriptSig` too. Block 970,800's coinbase transaction has two outputs,

| `vout` | Amount (satoshis) | Locking script |
|---|---|---|
| 0 | 313,848,792 | [P2SH](/posts/locking-scripts/) |
| 1 | 0 | a locking script holding a hash of the witness tree's root |

Output 1 is the one I mentioned when I went through how a block [covers its witnesses](/posts/blocks-and-the-blockchain/). It's worth 0 satoshis, so there's nothing in it to spend, and it's only there to hold the hash. Output 0 is MARA getting paid. Every fee in the block adds up to 1,348,792 satoshis, including the 678 from the [example transaction](/posts/transactions/), and the other 312,500,000 satoshis (3.125 bitcoin) didn't exist before this block.

The fees are also why transactions that pay more per virtual byte get recorded first. A miner can only fit 4 million weight units in a block, so they fill their blocks with whatever pays them the most.

You might be wondering what stops someone from stealing a solved block. When MARA sends out block 970,800, couldn't another miner swap in their own coinbase transaction and claim the money? The answer is they can't, since changing the coinbase transaction changes its `txid`, which changes the Merkle root, which changes the block's header. The new header's hash would be some random number that's almost certainly above $\tau$, so they'd have to start hashing again from scratch.

:::note
Why does the height have to be in the `scriptSig`? In November 2010, two pairs of blocks ended up with coinbase transactions that were exactly the same, byte for byte, so they had the same `txid`. Before the height rule, nothing stopped a miner from writing the same `scriptSig` and paying the same amount to the same public key in two different blocks. When I said [every `txid` is unique](/posts/transactions/), my reason was that two identical transactions would spend the same UTXOs. This doesn't work for coinbase transactions, since they don't spend any UTXOs. Duplicate `txid`s caused real problems for nodes \cite{Wui12}. For example, a node finds a UTXO by its `txid` and `vout`, so when the second copy of each coinbase transaction was added, its output replaced the first copy's in the UTXO set, and the first copy's bitcoin can never be spent \cite{Bit26d}. Putting the height at the start of the `scriptSig` makes every new coinbase transaction unique \cite{And12b}.
:::

## Bitcoin is scarce

The amount of new bitcoin minted in each block isn't up to the miner. The amount started at 50 bitcoin per block in 2009, and it's cut in half every 210,000 blocks. At 10 minutes per block, that's 2.1 million minutes, or about four years. Each of these cuts is called a *halving*, and there have been four so far, bringing it from 50 bitcoin down to the 3.125 in block 970,800. The next halving is at block 1,050,000, which should be sometime in 2028.

If you add up all of the new bitcoin there will ever be, you get
$$
210{,}000 \sum_{i=0}^{\infty} \frac{50}{2^i} = 210{,}000 \times 50 \left(1 + \frac{1}{2} + \frac{1}{4} + \cdots\right) = 210{,}000 \times 50 \times 2 = 21{,}000{,}000,
$$
where $i$ is the number of halvings so far.

This is where the famous 21 million bitcoin limit comes from. The real limit is actually slightly lower, at 20,999,999.9769 bitcoin. Remember that a UTXO's amount is a whole number of [satoshis](/posts/utxos/), so whenever halving the new bitcoin per block would leave half a satoshi, the half gets dropped. The first time that happens is at block 2,100,000, where 4,882,812.5 satoshis gets rounded down to 4,882,812. Eventually the new bitcoin per block gets down to 1 satoshi, and half of 1 satoshi rounds down to nothing. That should happen around the year 2140, and from then on miners will only earn transaction fees \cite{AnHa23}.

Most of the new bitcoin will be mined long before then, though. Each halving cuts what's left to mine in half, so 99% of it will have been mined by around 2035, and the last 1% takes about another hundred years.

::figure[The total of every block's newly minted bitcoin, from the genesis block in 2009 to 2045. The dotted vertical lines are the halvings, which is where the line bends. The dashed line is 21 million, and the dot is block 970,800. Times up to December 2026 are real block times, and after that they assume one block every 10 minutes.]{src="/images/bitcoin-supply.svg"}

## How many hashes does it take?

Earlier I said that block 970,800 took about 570 sextillion hashes on average. Now that we know its target, we can work out where that number comes from. Its target starts with the bytes `021ef0`, followed by 20 zero bytes (160 bits). Since $\texttt{0x021ef0} = 138{,}992$, the target is
$$
\tau = 138{,}992 \times 2^{160}.
$$

An output of $\operatorname{SHA-256}^2$ is equally likely to be any of the $2^{256}$ possible 256-bit numbers, and only $\tau + 1$ of them are low enough to satisfy the PoW condition (the $+1$ comes from the fact that 0 counts too). The chance that a single hash satisfies the PoW condition is then
$$
\frac{\tau + 1}{2^{256}} \approx \frac{138{,}992}{2^{96}} \approx 1.75 \times 10^{-24},
$$
meaning on average it takes
$$
\frac{2^{256}}{\tau + 1} \approx 5.7 \times 10^{23}
$$
hashes to find a proof-of-work at block 970,800's target.

I said before that getting 19 zeros at the start of a hash happens about once every $7.6 \times 10^{22}$ hashes, which is about 7.5 times fewer than this. That's because 19 zeros isn't always enough. The target for block 970,800 is 19 zeros followed by a 2, so a hash with 19 zeros followed by a 9 would still be above $\tau$.

The number of hashes is only an average. Every hash has the same chance of being low enough no matter what came before it, so a miner could get lucky and find a proof-of-work with their first hash. At the same time, an unlucky miner could compute a sextillion hashes that are all too high and be no closer to finding one than when they started. This is why blocks don't show up exactly every 10 minutes. Sometimes two come a few seconds apart, and about 1 in 400 takes more than an hour.

## Keeping blocks 10 minutes apart

When Bitcoin started, finding a proof-of-work took about 4.3 billion hashes on average. For block 970,800 it was about 130 trillion times more than that. If the target had stayed the same since Bitcoin started, then as more miners joined the network with faster computers, blocks would have been mined more and more often.

::figure[The average number of hashes needed to find a proof-of-work, $2^{256} / (\tau + 1)$, at every target from the genesis block to December 2026, on a logarithmic scale. Each flat step is one target, which holds until the next change. The line starts at about 4.3 billion in 2009, and the dot is block 970,800, at about $5.7 \times 10^{23}$. Targets are from [mempool.space](https://mempool.space/graphs/mining/hashrate-difficulty).]{src="/images/expected-hashes.svg"}

To stop this, the target gets adjusted every 2,016 blocks. Why 2,016 blocks? Remember that a block is mined about every 10 minutes on average, and 2,016 blocks at 10 minutes each is 20,160 minutes, which is exactly two weeks. Every node looks at how long the last 2,016 blocks took to mine, using their `nTime`s, and computes
$$
\tau_{\text{new}} = \tau_{\text{old}} \left( \frac{\text{time the last 2,016 blocks took}}{\text{14 days}} \right).
$$

If the blocks came too fast, they took less than 14 days, so the fraction is less than 1, and the target goes down and a proof-of-work gets harder to find. If the blocks came too slowly, the fraction is more than 1, so the target goes up and a proof-of-work gets easier to find. The result gets rounded down to a number that fits in `nBits`. The target can't change by more than a factor of 4 at once in either direction, which stops it from swinging too wildly in one go \cite{AnHa23}. It also can't go above the target Bitcoin started with \cite{Bit26e}, so a proof-of-work never gets easier to find than it was on the first day \cite{AnHa23}. (Sites like mempool.space show a number called the *difficulty* instead of the target, which is the target Bitcoin started with divided by $\tau$, so it goes up as a proof-of-work gets harder to find.)

For example, the target changed at block 967,680. The 2,016 blocks before it took 13.44 days, which is a little too fast, so the target was multiplied by
$$
\frac{13.44}{14} = 0.96,
$$
decreasing the target's value by 4%.

Nobody has to announce the new target. Every node has the same blocks, so every node can compute what the new target is on its own, and a block with the wrong `nBits` gets rejected. This is the check that I left out when I went through [what a node checks](/posts/blocks-and-the-blockchain/). Without this check, a miner could just give themselves an easy target and mine faster than anybody else.

## What it costs to rewrite old blocks

Let's go back to the person who wants to [swap out their payment](/posts/blocks-and-the-blockchain/) in block 970,700. They'd have to rebuild that block and every block after it, up to block 970,800, which is 101 blocks. Each one of these blocks needs a new proof-of-work. The target was the same for all of them, so on average it would take
$$
101 \times 5.7 \times 10^{23} \approx 5.8 \times 10^{25}
$$
hashes. Every miner in the world together only finds one block about every 10 minutes, so even if they all dropped what they were doing to help, 101 blocks would take about 17 hours.

This isn't the whole reason why old blocks are hard to rewrite. Nodes only switch to a blockchain whose proofs-of-work took more hashes in total, on average, which is the second rule of Proof-of-Work, and the rest of the network would keep adding new blocks to theirs while this person rebuilds the old ones. It does show why waiting for more [confirmations](/posts/blocks-and-the-blockchain/) before handing over your car makes sense, though. Every new block adds another $5.7 \times 10^{23}$ hashes to the work they'd have to do.

## How mining works in practice

So far I've made it sound like a miner just goes through every `nNonce` until one works. That's how mining is usually explained, but `nNonce` runs out long before you'd expect to find a proof-of-work. It's only 32 bits, so it has $2^{32}$ possible values, which is about 4.3 billion. That's the 4.3 billion hashes it took on average when Bitcoin started, but for block 970,800 you'd need about 130 trillion times that many. If you tried every single `nNonce` for one header, your chance of finding a proof-of-work would be about 1 in 130 trillion.

So once you run out of `nNonce`s, you have to change something else in the header. Looking at the header's other fields,\
`hashPrevBlock` has to be the block hash of the block you're building on, so it's fixed;\
`nBits` is fixed too, since every node works it out for itself;\
`nTime` can move a little, but only inside the [window nodes accept](/posts/blocks-and-the-blockchain/);\
`nVersion` has the [16 bits set aside](/posts/blocks-and-the-blockchain/) for whoever builds the block to set freely \cite{Btc18}; and\
`hashMerkleRoot` changes whenever any transaction in the block changes.

The 16 free `nVersion` bits only give you $2^{16} = 65{,}536$ times more headers to try, which still isn't close to enough.

That leaves the Merkle root, and luckily there's one transaction in the block that the miner can change as much as they want, which is the coinbase transaction. Its `scriptSig` can hold anything after the height, up to 100 bytes in total, so miners use some of those bytes as a counter called the *extraNonce*. Adding 1 to the extraNonce changes the coinbase transaction's `txid`, which changes the Merkle root, which changes the header. Now you have a brand new header, and you can go through every `nNonce` again. An extraNonce of 8 bytes gives you $2^{64}$ different Merkle roots, each with its own $2^{32}$ `nNonce`s, which is far more headers than you'd ever need to try.

::figure[What a miner can change while searching for a proof-of-work. The bar along the top is the block header, split into its six fields, with each field's width to scale with its size in bytes (the number under it). Empty fields are fixed. Filled ones are free to change: all of `nNonce`, and the filled half of `nVersion`, which stands for its 16 free bits. The hatching on `nTime` means it can only change inside the window nodes accept, and the dots on `hashMerkleRoot` mean it only changes when a transaction changes. Below the header is a Merkle tree, drawn with 8 leaves to keep it small, whose root is stored in `hashMerkleRoot`. Each leaf is a transaction's `txid`, and the leftmost one, also dotted, is the `txid` of the coinbase transaction at the bottom left. That transaction's `scriptSig` holds the height, the extraNonce (filled), and any other data. The thick lines and large dots are the hashes that change when the extraNonce changes, and the faint part of the tree stays the same.]{src="/images/mining-search-space.svg"}

You also don't have to rebuild the whole Merkle tree every time. The coinbase transaction is always the first leaf, so only the hashes on the path from that leaf up to the root change. Block 970,800 has 5,303 transactions, so its tree has 13 layers above the leaves, and each new extraNonce means 13 hashes on top of the new `txid` instead of rebuilding the whole tree.

:::note
The extraNonce isn't a real field. Bitcoin's rules don't mention it anywhere, and to a node it's just part of the arbitrary data in the coinbase transaction's `scriptSig`. It's only a name for how miners use those bytes.
:::

To make this a bit more rigorous, I'll state the problem a miner is actually solving formally.

:::definition
**Mining problem:** Given the target $\tau$, the block hash of the most recent block, the coinbase transaction apart from its `scriptSig`, and a list of the other transactions to include, the mining problem is to find a block header that satisfies the PoW condition by choosing\
a coinbase transaction `scriptSig` of at most 100 bytes that starts with the block's height;\
the 16 free bits of `nVersion`;\
an `nTime` inside the window nodes accept; and\
a 32-bit `nNonce`.
:::

The version from the start of this section is the same problem with everything except `nNonce` already chosen, which is why it almost never has a solution.

In Bitcoin's early days, people mined on their normal computers. Today, miners use *application-specific integrated circuits* (ASICs), which are chips built to compute $\operatorname{SHA-256}^2$ and basically nothing else. One ASIC miner you can buy, the Antminer S21, computes 200 trillion hashes per second \cite{Bit26c}. At that speed, the S21 goes through every `nNonce` in about 21 microseconds, so it needs a fresh header (a new extraNonce, or new `nVersion` or `nTime` bits) more than 46,000 times a second.

Even so, one of these machines would take about 90 years on average to mine a block at block 970,800's target. Most people don't want to wait 90 years to maybe get paid, so miners form *mining pools*. Everyone in a pool works on blocks that pay the pool, and when one of them mines a block, the pool splits the money based on how much work each miner did \cite{AnHa23}.

## The first coinbase transactions

I've been keeping track of [where public keys show up](/posts/locking-scripts/), and the coinbase transaction is one more place to look. Output 0 of block 970,800's coinbase transaction has a P2SH locking script, so all you can see is a hash until MARA spends it. The earliest blocks weren't like that. Block 1's coinbase transaction, from January 2009, paid 50 bitcoin to a P2PK locking script, so the whole public key (`0496b538…`) is right there in the output. Back then, the software people mined with always paid the coinbase output to a P2PK locking script \cite{Nak09a}, so the public keys behind those early bitcoins have been out in the open since the day they were mined, whether or not anyone has spent them.

:::note
The genesis block's coinbase transaction also paid 50 bitcoin to a P2PK locking script, but nobody can ever spend them. The genesis block is written directly into Bitcoin's code \cite{AnHa23}, and its output was never added to the UTXO set \cite{Bit26d}.
:::

So, back to the two blocks from the start: which one does everyone add? Usually that question never comes up, since a proof-of-work takes so many hashes that the whole network only finds one about every 10 minutes. Nobody has to pick who gets to add the next block, and a Sybil attack doesn't help anyone. Whoever finds a proof-of-work adds the next block, and they go through all of that trouble because the block pays them.
