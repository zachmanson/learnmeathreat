---
title: "Qubits and Quantum Circuits"
date: 2026-12-27
tags: ["Quantum Computing"]
excerpt: "How to get a quantum computer to run an ordinary function: qubits, gates, circuits, what to do with leftover qubits, and a first small algorithm that beats a normal computer."
slug: qubits-and-quantum-circuits
draft: false
---

When I went through [quantum mechanics](/posts/quantum-mechanics/), I said that a quantum computer is made of a lot of small systems working together. I never said what those small systems actually are, though, or how you'd use them to compute anything. The only real system we've looked at so far is one photon going through a couple of beam splitters, and that's a long way from a computer.

So in this post, I'm going to go through what a quantum computer stores its information in, and how you change that information. Then I want to answer a pretty basic question: if you have an ordinary function $f$, the kind a normal computer runs all the time, how do you get a quantum computer to run it? (In quantum computing, a normal computer is called a *classical* computer, so that's what I'll call it from here on.)

You'd think running $f$ would be the easy part, but there's a catch. Until you measure a quantum system, its state only changes by [unitary operators](/posts/quantum-mechanics/), and every unitary is reversible, meaning you can always get back the state you started with by applying its inverse. A lot of what a classical computer does isn't reversible. For example, if I add two numbers together and tell you that I got 7, you have no way of knowing which two numbers I started with. It could've been 6 and 1, 5 and 2, -2746 and 2753, or any of infinitely many other pairs. If a unitary took in two numbers and left you with only their sum, you'd be able to get both numbers back from the 7, and you can't. So we need a way to run $f$ that's reversible even when $f$ itself isn't. Once we have one, I'll use it in a small algorithm that needs to run $f$ fewer times than a classical computer would.

## Qubits

A classical computer stores everything in bits, where each bit is either 0 or 1. The quantum analogue of a bit is called a *qubit*, and since it's a quantum system, [postulate 1](/posts/quantum-mechanics/) says it has a state space, and its state is a unit vector in that space. How big does that space need to be? A bit has two possible values, so measuring a qubit should have two possible outcomes, 0 and 1. A measurement has one possible outcome for each computational basis vector, so we want a state space with two of them, $|0\rangle$ and $|1\rangle$, and that's $\mathbb{C}^2$.

:::definition
**Qubit:** A *qubit* is a quantum system with state space $\mathbb{C}^2$.
:::

So the state of a qubit is
$$
|\psi\rangle = a_0|0\rangle + a_1|1\rangle,
$$
with $|a_0|^2 + |a_1|^2 = 1$. A bit has to be 0 or 1, but a qubit can be in the state $|0\rangle$, the state $|1\rangle$, or any superposition of the two. You never get to see $a_0$ and $a_1$, though. If you measure a qubit, all you get is one bit, which is 0 with probability $|a_0|^2$ and 1 with probability $|a_1|^2$.

We've actually already worked with a qubit. In the [Mach-Zehnder interferometer](/posts/quantum-mechanics/), the photon could be on path 0, on path 1, or in a superposition of the two, and we described that with a unit vector in $\mathbb{C}^2$. So the path of the photon is a qubit, and each beam splitter was a unitary acting on it.

The path of a photon isn't the only thing you can use, though. You can build a qubit out of anything that has two states you can control, like a single atom that can have one of two energies, a single electron (which acts like a tiny magnet that can point up or down), or a tiny electrical circuit kept cold enough that it conducts without any resistance. If you've ever heard of *trapped ions*, *quantum dots*, or *superconducting qubits*, those are examples of these three, in that order. There are quite a few other ways to do it, each with its own upsides and downsides, and nobody knows yet which one is the best.

What all of these implementations have in common is that they make mistakes. Remember that [postulate 1](/posts/quantum-mechanics/) is about an *isolated* system. In reality, no qubit is perfectly isolated, since it's always interacting a little with whatever is around it, which slowly ruins its state. Every operation you do on a qubit also has some chance of going wrong, and how big that chance is depends on the operation and on what the qubit is made of.

The way around this is to use a lot of unreliable qubits together to act as one reliable qubit, and you can do something similar with ordinary bits. If you store three copies of a bit and one of them gets flipped by accident, the other two still agree with each other, so you can tell which one is wrong and flip it back. It's more complicated with qubits, but you're still spreading the information over a lot of them, constantly checking for errors, and fixing the ones you find. The unreliable qubits are called *physical qubits*, and the reliable one they make up is called a *logical qubit*. The catch is that every physical qubit you add is one more thing that can go wrong. If the physical qubits make mistakes too often, the errors pile up faster than you can fix them, and the logical qubit ends up worse than the physical qubits it's made of.

One way to tell if a logical qubit is any good is to look at its *lifetime*, which is roughly how long it can hold a state before errors ruin it, and the longer that is, the more time you have to compute something. In 2024, Google made a logical qubit out of 101 physical qubits, and it had a lifetime of about 291 microseconds, compared to about 119 microseconds for the best of the physical qubits it was made of \cite{Goo25}.

Looking at the qubits directly would be a measurement, and that would destroy the state you're trying to protect. There are ways to check for errors without measuring that state, but I'm not going to go into how they work. All of that checking and fixing takes a lot of extra qubits and operations, so a real quantum computer has to be a lot bigger than you'd think from looking at an algorithm on paper. The algorithms themselves work the same way though, so from here on, whenever I say qubit, I mean a logical qubit, and I'll pretend that it never makes a mistake.

Even a qubit that never makes a mistake isn't much use on its own, the same way you can't do much with one bit, so a quantum computer uses a lot of them together. A group of qubits that you treat as one system is called a *register*. For example, a register of two qubits has state space $\mathbb{C}^2 \otimes \mathbb{C}^2 = \mathbb{C}^4$, and its computational basis is
$$
|0\rangle|0\rangle, \quad |0\rangle|1\rangle, \quad |1\rangle|0\rangle, \quad |1\rangle|1\rangle,
$$
with one basis vector for each 2-bit string. We're going to be taking a lot of tensor products of the same thing with itself, so I'm going to introduce some notation to shorten that before going past two qubits.

:::notation
For a positive integer $n$ and a vector or an operator $M$, we write $M^{\otimes n}$ for the tensor product of $n$ copies of $M$, and similarly $(\mathbb{C}^2)^{\otimes n}$ for the tensor product of $n$ copies of the space $\mathbb{C}^2$. For a bitstring $x = x_1 x_2 \cdots x_n \in \{0, 1\}^n$, we write $|x\rangle$ for $|x_1\rangle|x_2\rangle \cdots |x_n\rangle$.
:::

For example, $|101\rangle$ is short for $|1\rangle|0\rangle|1\rangle$, and $|0\rangle^{\otimes 3}$ is $|000\rangle$.

:::definition
**Register:** A *register* of $n$ qubits is the composite system made of $n$ qubits, with state space $(\mathbb{C}^2)^{\otimes n} = \mathbb{C}^{2^n}$ and computational basis $\{|x\rangle : x \in \{0, 1\}^n\}$.
:::

The state of a register has one amplitude for every $n$-bit string,
$$
|\psi\rangle = \sum_{x \in \{0, 1\}^n} a_x |x\rangle,
$$
with the $|a_x|^2$ adding up to 1. Measuring works the same way as it does for one qubit. If you measure the whole register, you get one $n$-bit string, and each $x$ comes up with probability $|a_x|^2$.

## Gates and circuits

A classical computer works by applying logic gates, like NOT and AND, to a few bits at a time. A quantum computer works in basically the same way, except its gates act on qubits.

NOT and AND take in bits and give you bits back. However, the state of a register is a vector, meaning a gate on qubits has to take in a vector and give you another vector back. Applying a gate changes the state of the register, and we know from [postulate 2](/posts/quantum-mechanics/) that the state of an isolated system only ever changes by a unitary operator, so in other words, every gate has to be unitary.

:::definition
**Quantum gate:** A *quantum gate* on $n$ qubits is a unitary operator on $\mathbb{C}^{2^n}$.
:::

That means any unitary on $n$ qubits counts as a gate, no matter how complicated it is. However, a real quantum computer can only do a few simple gates directly, usually on one or two qubits, so if you want to do anything more complicated, you have to build it out of those.

:::definition
**Quantum circuit:** A *quantum circuit* on a register is a finite sequence of quantum gates, each of them applied to some of the qubits in the register, with the identity applied to the rest.
:::

For example, if you have a register of two qubits and you only apply a gate $U$ to the first one, the operator on the whole register is $U \otimes \mathbb{I}$.

Three of the most common gates on one qubit are
$$
X = \begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}, \quad Z = \begin{pmatrix} 1 & 0 \\ 0 & -1 \end{pmatrix}, \quad H = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix}.
$$

$X$ swaps $|0\rangle$ and $|1\rangle$, so it's basically NOT for a qubit. $Z$ does nothing to $|0\rangle$ and multiplies $|1\rangle$ by $-1$. There's no version of $Z$ for a classical bit, since a bit doesn't have any amplitudes to put a minus sign on. If the qubit is in a superposition, that minus sign is a [relative phase](/posts/quantum-mechanics/), so for example $Z|+\rangle = |-\rangle$. We've actually already used $H$, since it's the Hadamard operator from the beam splitters. When you use it as a gate, it's called the *Hadamard gate*, and it turns $|0\rangle$ into $|+\rangle$ and $|1\rangle$ into $|-\rangle$.

A really common thing to do with $H$ is to apply it to every qubit of a register that starts out as all zeros. For two qubits, each $|0\rangle$ turns into $|+\rangle$, so you get
$$
\begin{aligned}
H^{\otimes 2} |00\rangle &= |+\rangle|+\rangle \\[0.5em]
&= \frac{1}{\sqrt{2}} \left( |0\rangle + |1\rangle \right) \otimes \frac{1}{\sqrt{2}} \left( |0\rangle + |1\rangle \right) \\[0.5em]
&= \frac{1}{2} \left( |00\rangle + |01\rangle + |10\rangle + |11\rangle \right).
\end{aligned}
$$

The same thing happens with $n$ qubits. Multiplying out all $n$ brackets gives you every $n$-bit string exactly once, and the $n$ factors of $\frac{1}{\sqrt{2}}$ multiply to $\frac{1}{\sqrt{2^n}}$, so
$$
H^{\otimes n} |0\rangle^{\otimes n} = \frac{1}{\sqrt{2^n}} \sum_{x \in \{0, 1\}^n} |x\rangle.
$$
So with only $n$ Hadamard gates, you get a superposition of all $2^n$ bitstrings, each with the same amplitude.

A superposition of $2^n$ bitstrings might look like it's [entangled](/posts/quantum-mechanics/), but it isn't. We made it by putting each qubit in the state $|+\rangle$, so every qubit still has a state of its own, and that makes it a product state. If the qubits never get entangled, a classical computer can keep track of each one separately without much work, so we're going to need entanglement to get a big speedup.

You can also never entangle anything with only $X$, $Z$, and $H$, because each of them acts on one qubit. If you have two qubits in a product state $|u\rangle|v\rangle$, and you apply a gate $U_1$ to the first one and a gate $U_2$ to the second, you get
$$
(U_1 \otimes U_2)|u\rangle|v\rangle = U_1|u\rangle \otimes U_2|v\rangle,
$$
which is another product state. You can keep applying gates like this for as long as you want, and you'll get a product state every time, so we need at least one gate that acts on two qubits together. The usual one is called *CNOT*, and it's based on XOR.

:::notation
For two bits $a, b \in \{0, 1\}$, we write $a \oplus b$ (read "$a$ XOR $b$") for the bit that is 0 if $a = b$ and 1 if $a \neq b$. For two bitstrings $a, b \in \{0, 1\}^n$, we write $a \oplus b$ for the bitstring in $\{0, 1\}^n$ you get by doing this to each pair of bits in the same position.
:::

For example, $1100 \oplus 1010 = 0110$. If you XOR a bit with 0, it stays the same, and if you XOR it with 1, it flips. Also, $b \oplus b = 0$ for any bit $b$, so if you XOR $a$ with $b$ twice, you get $a$ back,
$$
(a \oplus b) \oplus b = a \oplus (b \oplus b) = a \oplus 0 = a.
$$

:::definition
**CNOT gate:** The *controlled-NOT gate*, or *CNOT*, is the quantum gate on two qubits given by
$$
|x\rangle|y\rangle \mapsto |x\rangle|y \oplus x\rangle
$$
for $x, y \in \{0, 1\}$. The first qubit is called the *control* and the second is called the *target*.
:::

If the control $x$ is 0, then $y \oplus 0 = y$, so nothing happens. If $x$ is 1, then $y \oplus 1$ is the opposite of $y$, so the target gets flipped. Written out for all four cases, that's
$$
\begin{aligned}
|0\rangle|0\rangle &\mapsto |0\rangle|0\rangle, & |0\rangle|1\rangle &\mapsto |0\rangle|1\rangle, \\[0.5em]
|1\rangle|0\rangle &\mapsto |1\rangle|1\rangle, & |1\rangle|1\rangle &\mapsto |1\rangle|0\rangle.
\end{aligned}
$$
These four inputs are the computational basis vectors for two qubits (people usually call these *basis states*). Knowing what CNOT does to them is enough to know what it does to any other state too, since every state of two qubits is a superposition of those four, and a gate is linear, so it acts on each term separately,
$$
\sum_{x, y \in \{0, 1\}} a_{xy} |x\rangle|y\rangle \mapsto \sum_{x, y \in \{0, 1\}} a_{xy} |x\rangle|y \oplus x\rangle.
$$

The matrix for CNOT is
$$
\operatorname{CNOT} = \begin{pmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \\ 0 & 0 & 1 & 0 \end{pmatrix}.
$$
Each column is what one of the basis states gets sent to, in the same order as I listed them above. The columns are still the four computational basis vectors, just in a different order, so they're an orthonormal basis. That's exactly what makes a square matrix [unitary](/posts/quantum-mechanics/), so CNOT really is a gate.

CNOT gets more interesting when the control is in a superposition. Say the control is in the state $|+\rangle$ and the target is in the state $|0\rangle$. In the $|0\rangle|0\rangle$ term, the control is 0, so nothing happens, while in the $|1\rangle|0\rangle$ term, the control is 1, so the target gets flipped. Altogether, CNOT gives
$$
\frac{1}{\sqrt{2}} \left( |0\rangle|0\rangle + |1\rangle|0\rangle \right) \mapsto \frac{1}{\sqrt{2}} \left( |0\rangle|0\rangle + |1\rangle|1\rangle \right).
$$
We started with a product state, and the state we ended up with is the [entangled](/posts/quantum-mechanics/) one we looked at before.

You might've expected this to copy the first qubit onto the second one, since CNOT sends $|0\rangle|0\rangle$ to $|0\rangle|0\rangle$ and $|1\rangle|0\rangle$ to $|1\rangle|1\rangle$. However, if it had copied the state $|+\rangle$, both qubits would now be in the state $|+\rangle$, and together they'd be in the state
$$
|+\rangle|+\rangle = \frac{1}{2} \left( |0\rangle|0\rangle + |0\rangle|1\rangle + |1\rangle|0\rangle + |1\rangle|1\rangle \right).
$$
If you measured both qubits in this state, you'd get each of 00, 01, 10, and 11 a quarter of the time. With the state we actually got, you only ever get 00 or 11, so it can't be the same state. What CNOT copies is the *label*, meaning that in each term of the superposition, the 0 or 1 of the first qubit gets written onto the second qubit.

What we just did was actually a small circuit. If both qubits start out as $|0\rangle$, you apply $H$ to the first one to get $|+\rangle$, and then you apply a CNOT, so altogether it's
$$
\operatorname{CNOT} (H \otimes \mathbb{I}) |0\rangle|0\rangle = \frac{1}{\sqrt{2}} \left( |0\rangle|0\rangle + |1\rangle|1\rangle \right).
$$
Equations like this get hard to read once there are more than a few gates, so people usually draw circuits as diagrams instead. Each qubit gets a horizontal line, with the first qubit at the top, and time goes from left to right. A gate on one qubit is a box with its name in it, and a CNOT is a vertical line with a filled dot on the control and a $\oplus$ on the target. If you measure a qubit at the end, that's drawn as a box with a dial in it, even though a measurement isn't a gate. The gates are in the opposite order from the equation, since the gate that acts first is on the left in a diagram and on the right in an equation.

::figure[A circuit on two qubits. Each horizontal line is a qubit, and both start in the state written on the left. The box is a Hadamard gate on the first qubit, and the vertical line is a CNOT, with a filled dot on its control and a circled plus on its target.]{src="/images/circuit-h-cnot.svg"}

This circuit only uses $H$ and CNOT. If you add one more gate, called the *$T$ gate*,
$$
T = \begin{pmatrix} 1 & 0 \\ 0 & e^{i\pi/4} \end{pmatrix},
$$
those three are enough to approximate any unitary operator on any number of qubits, as closely as you want \cite{NiCh10}. It's a bit like writing down $\pi$ with a finite number of decimal digits, where you can't write it exactly, but you can get as close as you want by using more digits. I'm not going to prove this, because the proof is long and we don't need any of it here. (Some unitaries do come out exactly. For example, applying $T$ four times gives you $Z$, and $HZH = X$, so you can build both of the other gates from earlier out of $H$ and $T$.)

So a quantum computer only needs to be able to do a few kinds of gates, but it might need a ridiculous number of them. There are far more unitaries than there are short circuits, and for most unitaries on $n$ qubits, the number of gates you need grows exponentially with $n$ \cite{NiCh10}. A *quantum algorithm* is basically a circuit that you run and then measure to solve some problem, and the hard part of designing one is finding a unitary that does something useful and doesn't take too many gates.

## Running an ordinary function

The useful thing we want to do is to run an ordinary function $f$. A computer stores everything in bits, so we can think of $f$ as taking in some number of bits $n$ and giving back some number of bits $n'$, or in other words, $f : \{0, 1\}^n \to \{0, 1\}^{n'}$.

There are way too many functions to come up with a quantum circuit for each one separately. However, a classical computer has the same problem, and it gets around it by building every function out of the same few logic gates. So if we can find a quantum version of each of those logic gates, we can take the logic gates a classical computer would use for any $f$, and swap each one for its quantum version.

So which logic gates do we need? It turns out that NOT and AND are enough to build any $f$, as long as you're also allowed to copy bits. For example, say $f$ takes in two bits $x_1$ and $x_2$, and you want it to give

| $x_1$ | $x_2$ | $f(x_1 x_2)$ |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 1 |
| 1 | 0 | 1 |
| 1 | 1 | 0 |

(This is just XOR, but pretend you don't have a gate for it.) There are two inputs where the output should be 1, which are 01 and 10. $(\operatorname{NOT} x_1) \operatorname{AND} x_2$ is 1 when the input is 01, and 0 for the other three inputs, so it checks whether the input is 01. In the same way, $x_1 \operatorname{AND} (\operatorname{NOT} x_2)$ checks whether the input is 10. The output should be 1 if either of those checks is 1, so you combine them with an OR. We only have NOT and AND, but you can make an OR out of those, since
$$
a \operatorname{OR} b = \operatorname{NOT}\left( (\operatorname{NOT} a) \operatorname{AND} (\operatorname{NOT} b) \right).
$$
A logic gate takes in its input bits and only gives you back the output, and both checks need $x_1$ and $x_2$, so you need a copy of each.

You can do the same thing for any other function by making one check for each input where the output should be 1, and then ORing all of the checks together. (If the output is always 0, there's nothing to check, so you can just use $x_1 \operatorname{AND} (\operatorname{NOT} x_1)$, which is always 0.) If $f$ gives back more than one bit, you do this for each output bit separately. This can take a huge number of gates when $n$ is big, and there are usually much shorter ways to build a function, but all we need here is that it's always possible.

So if we can do NOT, AND, and copying with quantum gates, we can run any $f$. NOT is already done, since that's the $X$ gate. Copying is done too, because if the target of a CNOT starts out as $|0\rangle$, it ends up with the same label as the control. AND is where we get stuck, because

| $x_1$ | $x_2$ | $x_1 \operatorname{AND} x_2$ |
|---|---|---|
| 0 | 0 | 0 |
| 0 | 1 | 0 |
| 1 | 0 | 0 |
| 1 | 1 | 1 |

has three different inputs that all give 0, so if all you have is that 0, you can't work out whether it came from 00, 01, or 10. A unitary is always reversible, so there's no quantum gate that takes two qubits and leaves you with only their AND.

The fix is to not throw the inputs away. If you keep $x_1$ and $x_2$ where they are and write their AND onto a third qubit, you still know what the inputs were. You have to be careful about how you write onto that third qubit, though. If you replaced whatever was on it with the answer, its old value would be gone, and that isn't reversible either. (Even if you always start that qubit as $|0\rangle$, a gate has to be reversible for every state you could give it.) CNOT gets around this by XORing the control onto the target instead of replacing the target, and since XORing the same bit on a second time gets you the old value back, nothing gets lost. So the gate we need for AND is one that keeps $x_1$ and $x_2$ and XORs $x_1 \operatorname{AND} x_2$ onto the third qubit, and it's called the *Toffoli gate*.

:::definition
**Toffoli gate:** The *Toffoli gate* is the quantum gate on three qubits given by
$$
|x_1\rangle|x_2\rangle|y\rangle \mapsto |x_1\rangle|x_2\rangle|y \oplus (x_1 \operatorname{AND} x_2)\rangle
$$
for $x_1, x_2, y \in \{0, 1\}$.
:::

This is basically a CNOT with two controls, $x_1$ and $x_2$, and the third qubit only gets flipped if both controls are 1. So if the third qubit starts out as $|0\rangle$, it ends up holding $x_1 \operatorname{AND} x_2$, which is the AND we were missing.

I called this a quantum gate, but it only counts as one if it's unitary, so let's check that. Three qubits have eight basis states, and all the Toffoli gate does is swap $|1\rangle|1\rangle|0\rangle$ with $|1\rangle|1\rangle|1\rangle$ and leave the other six alone. So its matrix is just the $8 \times 8$ identity matrix with the last two columns swapped, and it's unitary for the same reason CNOT is.

Now we have a quantum gate for NOT, AND, and copying, so we can run any $f$ that a classical computer can, as long as we have enough extra qubits that start out as $|0\rangle$ to write things onto. For a complicated $f$, that could be thousands of gates, and we don't want to write all of them out every time we use $f$. So from here on, I'm going to treat all of the gates for $f$ as one big gate, called $Q_f$, which does for $f$ what the Toffoli gate does for AND. (Some of those extra qubits end up holding results you only needed along the way, like the two checks in the XOR example. $Q_f$ only has the input and the output, so the extra qubits have to end up back at $|0\rangle$. That takes about twice as many gates, and I'll go through why it matters and how to do it in the next section.)

:::definition
**Quantum gate for a function:** For a function $f : \{0, 1\}^n \to \{0, 1\}^{n'}$, we write $Q_f$ for the quantum gate on $n + n'$ qubits given by
$$
|x\rangle|y\rangle \mapsto |x\rangle|y \oplus f(x)\rangle
$$
for $x \in \{0, 1\}^n$ and $y \in \{0, 1\}^{n'}$.
:::

The first $n$ qubits hold the input, so I'll call them the input register, and I'll call the other $n'$ qubits the output register. If the output register starts out as all zeros, it ends up holding $f(x)$. For example, take the $f$ we built earlier, which gives 1 for 01 and 10 and gives 0 for 00 and 11. Then $Q_f$ sends $|01\rangle|0\rangle$ to $|01\rangle|1\rangle$ because $f(01) = 1$, and it leaves $|11\rangle|0\rangle$ alone because $f(11) = 0$.

That $f$ isn't reversible, since if all I tell you is that the output was 1, you don't know if the input was 01 or 10. However, $Q_f$ is reversible, because the input is still sitting there in the input register. It's also unitary for the same reason the Toffoli gate is. If you apply $Q_f$ twice, you XOR $f(x)$ on twice and get back to where you started, so every basis state either swaps with one other basis state or stays the same, and the matrix is the identity with some of the columns swapped. For this $f$, it swaps $|01\rangle|0\rangle$ with $|01\rangle|1\rangle$, swaps $|10\rangle|0\rangle$ with $|10\rangle|1\rangle$, and does nothing to the other four.

So far I've only talked about running $f$ on one input at a time, but what happens if the input is in a superposition? Let's stick with the same $f$, and apply $H$ to both input qubits first, so that the input register is in a superposition of all four 2-bit strings. $Q_f$ is linear like any other gate, so it acts on each term separately, and you get
$$
\begin{aligned}
&Q_f \left( \frac{1}{2} \left( |00\rangle + |01\rangle + |10\rangle + |11\rangle \right) |0\rangle \right) \\[0.5em]
&= \frac{1}{2} \left( |00\rangle|0\rangle + |01\rangle|1\rangle + |10\rangle|1\rangle + |11\rangle|0\rangle \right).
\end{aligned}
$$
You only applied $Q_f$ once, and now the state has $f(x)$ in it for all four inputs. You might've heard people say that a quantum computer "tries every answer at once", and this is where that comes from. It's really misleading, though, because you can't read all four of them out. If you measure both registers, you get one random input and the output that goes with it, like 01 and 1, and the rest of the state is gone. You could've done that on a classical computer by picking a random input and running $f$ on it.

So how do you get anything more out of it than that? You have to do something to the amplitudes before you measure. In the [interferometer](/posts/quantum-mechanics/), the photon never got to detector 1, because the amplitudes from the two paths cancelled each other out. A quantum algorithm tries to do the same thing to the answers you don't want.

## What to do with leftover qubits

Getting amplitudes to cancel is a bit fragile, and you can accidentally ruin it just by how you run $f$. Say you want to run
$$
f(x_1 x_2 x_3) = x_1 \operatorname{AND} x_2 \operatorname{AND} x_3.
$$
A Toffoli gate can only AND two bits, so you have to work out $x_1 \operatorname{AND} x_2$ first, and keep the result on an extra qubit until you've combined it with $x_3$. An extra qubit that you only need for an in-between result like this is called an *ancilla* qubit, and it starts out as $|0\rangle$.

Once you have your answer, what do you do with the ancilla? On a classical computer, you'd just forget about it, since an old in-between result doesn't hurt anyone. On a quantum computer, leaving it there can actually give you the wrong answer. I'll show you why with a much smaller circuit than the one for $f$.

Take one qubit that starts out as $|0\rangle$, and apply $H$ to it twice. The first $H$ gives you $|+\rangle$, and we already know that $H|+\rangle = |0\rangle$, so you get 0 every time you measure. This is the interferometer with both paths open, and it only works because the two $|1\rangle$ terms cancel,
$$
H|+\rangle = \frac{1}{2} \left( |0\rangle + |1\rangle + |0\rangle - |1\rangle \right) = |0\rangle.
$$

Now let's do the same thing, except that between the two $H$s, we use a CNOT to copy the qubit's label onto an ancilla, and then leave it there. Going through the circuit one gate at a time, the state is
$$
\begin{aligned}
|0\rangle|0\rangle &\mapsto \frac{1}{\sqrt{2}} \left( |0\rangle|0\rangle + |1\rangle|0\rangle \right) \\[0.5em]
&\mapsto \frac{1}{\sqrt{2}} \left( |0\rangle|0\rangle + |1\rangle|1\rangle \right) \\[0.5em]
&\mapsto \frac{1}{2} \left( |0\rangle|0\rangle + |1\rangle|0\rangle + |0\rangle|1\rangle - |1\rangle|1\rangle \right).
\end{aligned}
$$
The last line comes from applying $H$ to the first qubit only, and the minus sign is there because $H|1\rangle = |-\rangle$. Look at the two terms in that line where the first qubit is 1. One has a plus sign and the other has a minus sign, just like before, so shouldn't they cancel? They would if they were the same basis state, but now the ancilla is there too, and it's 0 in one of them and 1 in the other. $|1\rangle|0\rangle$ and $|1\rangle|1\rangle$ are two different basis states, so each one keeps its own amplitude and nothing cancels. All four terms are still there with probability $\frac{1}{4}$ each, and the first qubit is 0 in only two of them. So instead of getting 0 every time, you get it half of the time.

::figure[Two circuits. Each horizontal line is a qubit starting in the state $|0\rangle$, the boxes marked $H$ are Hadamard gates, and the box with a dial is a measurement. (a) is one qubit with two Hadamard gates. (b) is the same circuit with a CNOT between the Hadamard gates, drawn as a vertical line with a filled dot on its control, the first qubit, and a circled plus on its target, a second qubit.]{src="/images/circuit-leftover.svg"}

For the photon, this would be like having something in the interferometer that remembers which path it took. Nobody even has to look at the ancilla for this to happen, since it's enough that the ancilla is entangled with the first qubit.

The fix is to put the ancilla back to $|0\rangle$ before the second $H$. In this circuit, that's just another CNOT, since XORing the same bit on twice gets you back to 0. Now the ancilla is $|0\rangle$ in both terms, so the amplitudes cancel like they did when there was no ancilla at all.

We can do the same thing for the AND of three bits. Every gate is reversible, so we could run the whole circuit backwards, undoing the gates one at a time starting from the last one. That would get the ancilla back to $|0\rangle$, but it would undo the answer too. So we only undo the part that wrote onto the ancilla, and we wait until the answer is on the output qubit to do it. This is called *uncomputing*. Here's the whole thing, with the output qubit starting out as $|y\rangle$.

:::algorithm[AND of three bits]
Input: $|x_1\rangle|x_2\rangle|x_3\rangle|y\rangle$ for $x_1, x_2, x_3, y \in \{0, 1\}$
Output: $|x_1\rangle|x_2\rangle|x_3\rangle|y \oplus (x_1 \operatorname{AND} x_2 \operatorname{AND} x_3)\rangle$
Procedure:
1. Start an ancilla in the state $|0\rangle$.
2. Apply a Toffoli gate with $x_1$ and $x_2$ as the controls and the ancilla as the target.
3. Apply a Toffoli gate with the ancilla and $x_3$ as the controls and the output qubit as the target.
4. Apply the Toffoli gate from step 2 again.
5. **return** the input qubits and the output qubit.
:::

After step 2, the ancilla holds $x_1 \operatorname{AND} x_2$. Step 3 takes the output qubit from $y$ to $y \oplus f(x)$, and step 4 XORs $x_1 \operatorname{AND} x_2$ onto the ancilla a second time, so the ancilla goes back to $|0\rangle$.

For example, say the input is 111 and the output qubit starts out as $|0\rangle$. Step 2 flips the ancilla to 1, step 3 flips the output qubit to 1, and step 4 flips the ancilla back to 0. Step 4 doesn't touch the output qubit, so the answer is still there. For any input, with the ancilla written between the input and the output, the circuit does
$$
|x\rangle|0\rangle|y\rangle \mapsto |x\rangle|0\rangle|y \oplus f(x)\rangle.
$$
If you ignore the ancilla, that's exactly $Q_f$, and you can ignore it, because it's $|0\rangle$ for every input and isn't entangled with anything. You can even use it again for something else.

::figure[The circuit for $x_1 \operatorname{AND} x_2 \operatorname{AND} x_3$. The horizontal lines are, from top to bottom, the three input qubits, the ancilla, and the output qubit, with their states before the circuit on the left and after it on the right. Each vertical line is a Toffoli gate, with filled dots on its two controls and a circled plus on its target. If a vertical line crosses a qubit without a dot or a circled plus on it, nothing happens to that qubit.]{src="/images/circuit-uncompute.svg"}

This works for any other $f$ too. You run the circuit for $f$ with every result going onto an ancilla, use CNOTs to XOR the answer onto the output register, and then run the circuit for $f$ backwards to clean up the ancillas. That's easy to do, because $X$, CNOT, and Toffoli all undo themselves, so undoing a gate just means applying it again. You don't lose the answer, because the circuit for $f$ never touches the output register. You end up running the circuit for $f$ twice, so it takes twice as many gates as it would without cleaning up, plus one CNOT for each bit of the answer. (For the AND of three bits we got away with fewer, because we wrote the answer straight onto the output qubit.) So if a classical computer can run $f$, a quantum computer can run $Q_f$.

## How much a circuit costs

Just because you can run $Q_f$ doesn't mean it's worth it. All of that cleaning up takes extra gates, so how do you tell if a quantum computer is actually faster at something? You need a way to say how expensive a circuit is, and there are three different things you could count.

:::definition
**Cost of a quantum circuit:** For a quantum circuit that uses the gate $Q_f$ for some function $f$,
1. The *query count* is the number of times $Q_f$ is applied.
2. The *gate count* is the number of gates in the circuit, when every gate comes from some fixed set of gates.
3. The *depth* is the smallest number of steps the circuit can be run in, when gates that act on different qubits are allowed to run in the same step.
:::

The gate count and the depth might sound like the same thing, but they can be very different. If you apply $H$ to each of $n$ qubits, that's $n$ gates, so the gate count is $n$. However, each $H$ is on its own qubit, so none of them have to wait for each other, and you can do them all at the same time, which makes the depth 1. In the circuit for the AND of three bits, all three Toffoli gates use the ancilla, so each one does have to wait for the one before it. If we count a Toffoli gate as one gate, both the gate count and the depth are 3.

I had to say "if we count a Toffoli gate as one gate" because the gate count depends on which gates you allow. If you only allow $H$, $T$, and CNOT, you'd have to build each Toffoli gate out of those, and the usual way of doing that takes more than a dozen gates \cite{NiCh10}.

The query count is the easiest one to compare with a classical computer, since both computers have to run $f$, and you can just ask how many times each of them does it, without needing to know anything about what $f$ is. (For a classical computer, a query is just running $f$ once.) To be fair, a low query count doesn't always mean that an algorithm is fast. Each query is a whole circuit of its own, including all of the cleaning up, so if $f$ is complicated, even a few queries can take a really long time. How long you actually have to wait comes down to the depth.

## Deutsch's algorithm

Finally, we can put all of this together into an algorithm that needs fewer queries than a classical computer. The problem comes from a 1985 paper by David Deutsch \cite{Deu85}, and it's about as small as a problem can be. Someone else picks a function $f : \{0, 1\} \to \{0, 1\}$ and doesn't tell you what it is. On a classical computer, they let you run $f$, and on a quantum computer, they build $Q_f$ for you and let you apply it, but you can't look at the gates inside. Is $f(0)$ equal to $f(1)$?

On a classical computer, you need two queries, because if you run $f$ on 0 and get $f(0) = 1$, you still have no idea if $f(1)$ is 0 or 1, so you have to run $f$ on 1 as well. A quantum computer only needs one query, and the circuit I'm going to go through is a later version by Cleve, Ekert, Macchiavello, and Mosca \cite{CEMM+98}.

The plan is to put the input qubit in a superposition of 0 and 1, and then get the amplitudes to cancel in a way that depends on whether $f(0)$ and $f(1)$ are the same. However, $Q_f$ writes $f(x)$ onto the output qubit as a label, and we just saw with the ancilla that a label on another qubit can stop the amplitudes from cancelling. We can't clean it up either, because then we'd lose $f(x)$. What we'd like instead is for $f(x)$ to show up as a plus or minus sign on the amplitude, since signs are what made the amplitudes cancel in the interferometer.

It turns out you can get that by starting the output qubit in the state $|-\rangle$ instead of $|0\rangle$. $Q_f$ XORs $f(x)$ onto the output qubit, so there are only two things that can happen. If $f(x) = 0$, the output qubit doesn't change. If $f(x) = 1$, the output qubit gets flipped, so $|0\rangle$ turns into $|1\rangle$ and $|1\rangle$ turns into $|0\rangle$, and
$$
|-\rangle = \frac{1}{\sqrt{2}} \left( |0\rangle - |1\rangle \right) \mapsto \frac{1}{\sqrt{2}} \left( |1\rangle - |0\rangle \right) = -|-\rangle.
$$
So flipping $|-\rangle$ gives you $|-\rangle$ back with a minus sign in front. We can write both cases in one line as
$$
Q_f |x\rangle|-\rangle = (-1)^{f(x)} |x\rangle|-\rangle.
$$
The output qubit is in the state $|-\rangle$ whether $f(x)$ is 0 or 1, so it isn't a label anymore, and $f(x)$ is now in the sign. This trick is called *phase kickback*, and it works for any $f$ with one output bit, no matter how many input bits it has.

If you only run this on one input, that sign is a [global phase](/posts/quantum-mechanics/), so no measurement could ever tell you that it's there. With a superposition, though, the $|0\rangle$ term gets the sign for $f(0)$ and the $|1\rangle$ term gets the sign for $f(1)$, and if those two are different, you have a relative phase, which you can measure. That's the whole idea of the algorithm, with the first qubit as the input and the second as the output.

:::algorithm[Deutsch's algorithm]
Input: The gate $Q_f$ for a function $f : \{0, 1\} \to \{0, 1\}$
Output: $b \in \{0, 1\}$, with $b = 0$ if $f(0) = f(1)$ and $b = 1$ if $f(0) \neq f(1)$
Procedure:
1. Start two qubits in the state $|0\rangle|0\rangle$.
2. Apply $H$ to the first qubit.
3. Apply $X$ and then $H$ to the second qubit.
4. Apply $Q_f$ to both qubits.
5. Apply $H$ to the first qubit.
6. Measure the first qubit to get $b$.
7. **return** $b$.
:::

Step 2 puts the first qubit in the state $|+\rangle$. In step 3, $X$ turns $|0\rangle$ into $|1\rangle$, and $H$ turns that into $|-\rangle$. Step 4 is the only query, and right after it, the state is
$$
Q_f |+\rangle|-\rangle = \frac{1}{\sqrt{2}} \left( (-1)^{f(0)} |0\rangle + (-1)^{f(1)} |1\rangle \right) |-\rangle.
$$
Let's go through what the first qubit looks like in each case. If $f(0)$ and $f(1)$ are both 0, both signs are plus, and the first qubit is in the state $|+\rangle$. If they're both 1, both signs are minus, so it's in the state $-|+\rangle$, and that's the same state as $|+\rangle$, since a minus sign on the whole thing is a global phase. If $f(0)$ and $f(1)$ are different, one sign is plus and the other is minus, so the first qubit is in the state $|-\rangle$ or $-|-\rangle$, and those two are the same state as well. So all we have to do is find out if the first qubit is in the state $|+\rangle$ or $|-\rangle$.

If you measured it right away, you'd get 0 or 1 with probability $\frac{1}{2}$ in both cases, which doesn't tell you anything, so that's why step 5 is there. We know that $H|+\rangle = |0\rangle$ and $H|-\rangle = |1\rangle$, so after another $H$, you get 0 if $f(0) = f(1)$ and 1 if $f(0) \neq f(1)$, every single time.

::figure[The circuit for Deutsch's algorithm. The two horizontal lines are qubits that both start in the state $|0\rangle$. The boxes marked $H$ are Hadamard gates, the box marked $X$ is an $X$ gate, the tall box marked $Q_f$ is the gate for $f$ acting on both qubits, and the box with a dial is a measurement of the first qubit.]{src="/images/circuit-deutsch.svg"}

There are only four functions from $\{0, 1\}$ to $\{0, 1\}$, so you can go through all of them and work out what $Q_f$ is for each one.

| $f(0)$ | $f(1)$ | Circuit for $Q_f$ | You measure |
|---|---|---|---|
| 0 | 0 | nothing at all | 0 |
| 1 | 1 | $X$ on the second qubit | 0 |
| 0 | 1 | CNOT | 1 |
| 1 | 0 | CNOT, then $X$ on the second qubit | 1 |

For example, in the third row, $f(x)$ is just $x$, so $Q_f$ sends $|x\rangle|y\rangle$ to $|x\rangle|y \oplus x\rangle$, and that's exactly what a CNOT does. In the last row, $f(x)$ is the opposite of $x$, so you do the same CNOT and then flip the second qubit with an $X$.

If this feels familiar, it's because it's the interferometer again. The two $H$s on the first qubit are the two beam splitters, and $Q_f$ sits in between them and sets the relative phase between the two paths. If $f(0) = f(1)$, the photon always ends up at detector 0, and if they're different, it always ends up at detector 1.

To be fair, nobody is going to build a quantum computer to save one query, and you also don't get to find out what $f(0)$ and $f(1)$ are, only whether they're the same. However, it does show how a quantum computer can beat a classical one at all. You put both inputs into a superposition, turn the values of $f$ into signs, and let the amplitudes cancel, so that what you measure is the one thing you wanted to know.

So how do you get a quantum computer to run an ordinary function? You keep the input around so that nothing gets lost, XOR the answer onto some extra qubits, and clean up any ancillas you used along the way. That gives you $Q_f$, and to get more out of it than you would from running $f$ on a random input, you need the amplitudes to interfere before you measure.
