---
title: "Quantum Mechanics"
date: 2026-12-26
tags: ["Quantum Computing"]
excerpt: "The parts of quantum mechanics a quantum computer is built on: states, how they change, what happens when you measure them, and why amplitudes can cancel when probabilities can't."
slug: quantum-mechanics
draft: false
---

I'm going to warn you now that this is a long post, and it's a lot denser than anything in the last two sections. I'm going to cover the quantum mechanics you need for the basics of quantum computing, and for Grover's algorithm and Shor's algorithm later on, so that you can eventually understand where the quantum threats to Bitcoin (and perhaps other cryptocurrencies) come from. This isn't a tutorial on quantum mechanics as a whole, and if you're looking for one, there's plenty of material out there. I'm only going to go through the few parts that matter here, but I want to go through them properly, so bear with me.

:::note
**What I'm assuming:** From here on I'm assuming you know first-year (undergrad) linear algebra and complex numbers. For linear algebra, that's vectors, matrices, multiplying them together, transposes, the identity and inverse, linear independence, bases and dimension, the dot product, orthogonality, and length. For complex numbers, that's $x + iy$, the modulus and conjugate, polar form, and $e^{i\theta}$. A first-year course usually does all of the linear algebra with real numbers, and the quantum version needs complex ones, so I'll go through what changes. If any of the rest is rusty, [3Blue1Brown's linear algebra series](https://www.3blue1brown.com/topics/linear-algebra) and [Paul's complex number primer](https://tutorial.math.lamar.edu/Extras/ComplexPrimer/ComplexNumbers.aspx) are good places to brush up.
:::

I'm going to start with an experiment, since it's a lot easier to accept the math once you've seen something that normal probability can't explain.

## One photon and two paths

Light is made of tiny packets of energy called *photons*. There's no such thing as half a photon, so a single photon is the smallest amount of light you can have, and an ordinary lamp gives off an enormous number of them every second. The experiment I'm going to go through sends photons through some mirrors and glass one at a time, and looks at where each one ends up.

The setup uses four kinds of equipment, and I'll go through them in the order a photon runs into them. It starts at a *source*, which is a device that sends out one photon at a time \cite{GRA86}. The photon then hits a *beam splitter*, a piece of glass with a coating that only reflects some of the light that hits it. A beam splitter can't split a photon in half, so if you put a *detector* (a device that clicks whenever a photon hits it) on each side of a beam splitter, only one of them ever clicks, and each one clicks for half the photons. I'll call the route straight through the beam splitter path 0, and the route that bounces off the coating path 1. Each path leads to a normal mirror, and the two mirrors are angled so that both paths meet again at a second beam splitter. Each of the two ways out of the second beam splitter has a detector, and I'll call these detector 0 and detector 1. The whole setup is called a *Mach-Zehnder interferometer*.

::figure[A Mach-Zehnder interferometer. A photon leaves the source, labelled *source*, and the arrows show the directions it can travel in. The thin outlined plates are the two beam splitters, and the thick lines are the two mirrors. The two routes between the beam splitters are labelled *path 0* and *path 1*, and the two boxes labelled *detector 0* and *detector 1* each click when a photon reaches them.]{src="/images/mach-zehnder.svg"}

So which detector clicks? Take a guess before you keep reading. Let's work out what you'd expect first, using normal probability, and then I'll get to what actually happens when you run it.

Since only one detector ever clicks after a beam splitter, the obvious guess is that each beam splitter sends the photon one way or the other at random, so the photon goes along path 0 with probability $\frac{1}{2}$ and along path 1 with probability $\frac{1}{2}$. Either way, it then gets to the second beam splitter, which sends it to detector 1 with probability $\frac{1}{2}$. Adding up both paths, the probability of detector 1 clicking is
$$
\Pr(\text{detector } 1) = \frac{1}{2} \cdot \frac{1}{2} + \frac{1}{2} \cdot \frac{1}{2} = \frac{1}{2},
$$
with the first $\frac{1}{2} \cdot \frac{1}{2}$ being the photons that went along path 0 and the second being the ones that went along path 1. The same works for detector 0, so if you sent a few thousand photons through, you'd expect each detector to click for about half of them.

I picked this experiment because people have actually built it and run it. In a paper from 1986, Philippe Grangier, Gérard Roger, and Alain Aspect in France described sending photons through a Mach-Zehnder interferometer one at a time \cite{GRA86}. They slowly changed the length of one path, which changed how often each detector clicked. At certain settings, almost every photon they detected ended up at the same detector, even though we just worked out that it should be about half of them. In our interferometer, the two paths are the same length, which makes detector 0 the one that gets almost every photon. Detector 1 still gets a tiny fraction of them, since real equipment isn't perfect, but I'll ignore that from here on and say it never clicks.

:::note
The setup itself is a lot older than that. Ludwig Zehnder and Ludwig Mach each published a version of it, in 1891 \cite{Zeh91} and 1892 \cite{Mac92}, and used it with ordinary light, which is a huge number of photons at once. Doing it with one photon at a time is a lot harder. People had been turning light down until it was incredibly dim since the early 1900s \cite{Tay09}, but even a really dim lamp sometimes gives off two photons close together, so you can never be sure you're only looking at one \cite{JWT+05}. Grangier, Roger, and Aspect got around this by using atoms that give off two photons one right after the other, so the first one tells you the second is on its way \cite{GRA86}. (Aspect later shared the 2022 Nobel Prize in Physics, for a different set of quantum experiments.)
:::

What's even weirder is what happens when you block one of the paths, which you can do by putting something in path 1 that absorbs photons, so any photon that bounces off the first beam splitter never makes it to the second one. Normal probability says this should make detector 1 click less often. Blocking path 1 throws away the second $\frac{1}{2} \cdot \frac{1}{2}$ in the equation above and leaves the first one, so detector 1 should go from clicking for half the photons down to a quarter of them. What you actually see is detector 1 going from never clicking to clicking for a quarter of the photons. Half the photons get absorbed, and the other half go along path 0 and get split evenly by the second beam splitter, so taking away one of the ways a photon could get to detector 1 made detector 1 click more often.

People have done this part in a lab too. In 1994, Paul Kwiat, Harald Weinfurter, Thomas Herzog, and Anton Zeilinger blocked one path of a slightly different interferometer with a small mirror that sent the photons to a third detector. About half the photons ended up at that third detector, and the detector that almost never clicked with both paths open now clicked for about a quarter of them \cite{KWZ96}.

::figure[A Mach-Zehnder interferometer (a) with both paths open and (b) with path 1 blocked. In both, the thin outlined plates are the beam splitters, the thick lines are the mirrors, and the arrows show the directions a photon can travel in. In (b), the filled block labelled *absorber* sits in path 1, so path 1 stops there and never reaches the second beam splitter.]{src="/images/mach-zehnder-blocked.svg"}

Putting what normal probability says next to what actually happens, the fraction of photons that reach detector 1 is

| | Both paths open | Path 1 blocked |
|---|---|---|
| Normal probability says | $\frac{1}{2}$ | $\frac{1}{4}$ |
| What happens in the lab | $0$ | $\frac{1}{4}$ |

This should bother you a bit. If a photon goes along path 0, how would it even know that path 1 is blocked? There's no way to get these numbers with normal probability if each photon takes one path and blocking path 1 does nothing to the photons on path 0. That's true even if you let the beam splitters split the photons some other way than half and half. Go back to the equation for detector 1, which has one term for the photons that went along path 0 and one for the photons that went along path 1. Each term is a product of probabilities, so neither of them can be negative, and if detector 1 never clicks with both paths open, both terms have to be 0. However, blocking path 1 only gets rid of the path 1 term, so detector 1 should still never click, and in the lab it clicks for a quarter of the photons.

Quantum mechanics gets around this by giving each path a number called an *amplitude* instead of a probability. To get the probability of a detector clicking, you add up the amplitudes of every path that reaches it, and then take the modulus squared of the total. That might not sound like much of a change, but amplitudes can be any complex number, including negative ones, so the amplitudes from path 0 and path 1 for reaching detector 1 can add up to 0, and then detector 1 never clicks. When path 1 is blocked, there's no path 1 amplitude left to cancel the path 0 one, so detector 1 starts clicking.

Quantum mechanics does this with a few rules called *postulates*, which work like axioms do in math, in that they're the starting point of the theory and aren't derived from anything else. The reason anyone believes them is that every experiment done so far, including this one, matches what they predict. They're written in the language of linear algebra, so we have to leave the photon alone for a while and go through some of that first. We'll come back to it once we have the math to explain it.

## Vector spaces

The postulates of quantum mechanics are stated in terms of something called a Hilbert space, so I'm going to build up to one from scratch. When I first took linear algebra during my undergrad, I never got a formal definition of, or any intuition for, what a vector space or a Hilbert space actually is, and when I eventually did, it all made a lot more sense to me. I'm hoping that defining both from the ground up gives you that same feeling. If it doesn't, you can skim the definitions and still follow the rest of the post, since everything we'll calculate uses lists of complex numbers.

I'll start with vector spaces, and only go as far as quantum computing needs. You can define a vector space over other sets of numbers too, like $\mathbb{R}$, but quantum mechanics uses complex numbers, so I'll define everything over $\mathbb{C}$.

:::definition
**Vector space:** A vector space over $\mathbb{C}$ is a set $V$, whose elements are called *vectors*, along with two functions, *vector addition*,
$$
V \times V \to V, \quad (u, v) \mapsto u + v,
$$
and *scalar multiplication*,
$$
\mathbb{C} \times V \to V, \quad (c, v) \mapsto c v,
$$
such that $V$ with $+$ is a commutative [group](/posts/asymmetric-and-symmetric-cryptography/), meaning it's a group and $u + v = v + u \quad \forall u, v \in V$, and scalar multiplication satisfies
1. **Compatibility:** $c_1 (c_2 v) = (c_1 c_2) v \quad \forall c_1, c_2 \in \mathbb{C}, v \in V$.
2. **Scalar identity:** $1 v = v \quad \forall v \in V$, with $1 \in \mathbb{C}$.
3. **Distributivity:** $c_1 (u + v) = c_1 u + c_1 v$ and $(c_1 + c_2) v = c_1 v + c_2 v \quad \forall c_1, c_2 \in \mathbb{C}, u, v \in V$.

The identity of the group is written $0$ and called the *zero vector*, and the inverse of $v$ is written $-v$.
:::

Nothing in the definition says a vector is a list of numbers, which is probably how you first met vectors. Anything that follows these rules is a vector space, including the set of polynomials with complex coefficients. However, once you pick a basis, every vector can be written in exactly one way as a linear combination of the basis vectors, so you can describe it by its list of coefficients. Adding two vectors adds their coefficients, and scaling a vector scales its coefficients. Every vector space in this series has a finite basis, so I'll just work with lists of complex numbers from here on.

:::notation
For a positive integer $D$, we write $\mathbb{C}^D$ for the set of column vectors with $D$ complex entries, numbered from 0, with vector addition and scalar multiplication done entry by entry,
$$
\begin{pmatrix} u_0 \\ \vdots \\ u_{D-1} \end{pmatrix} + \begin{pmatrix} v_0 \\ \vdots \\ v_{D-1} \end{pmatrix} = \begin{pmatrix} u_0 + v_0 \\ \vdots \\ u_{D-1} + v_{D-1} \end{pmatrix}, \quad c \begin{pmatrix} v_0 \\ \vdots \\ v_{D-1} \end{pmatrix} = \begin{pmatrix} c v_0 \\ \vdots \\ c v_{D-1} \end{pmatrix}.
$$
:::

### Inner products and Hilbert spaces

A vector space on its own has no idea of length or angle. For real vectors, that comes from the dot product, and the dot product of a vector with itself is the sum of the squares of its entries, which is its length squared. If you do the same thing with complex entries, it breaks. For example, take $u = (1, i)$. Then
$$
u_0^2 + u_1^2 = 1 + i^2 = 0,
$$
so a vector that obviously isn't zero would have a length of 0. The fix is to conjugate the entries of one of the two vectors, but I'll do the same thing I did for vector spaces, and give the general definition first, then the version on $\mathbb{C}^D$ that we'll actually use.

:::definition
**Inner product:** An inner product on a vector space $V$ over $\mathbb{C}$ is a function
$$
V \times V \to \mathbb{C}, \quad (u, v) \mapsto \langle u, v \rangle,
$$
satisfying
1. **Conjugate symmetry:** $\langle u, v \rangle = \overline{\langle v, u \rangle} \quad \forall u, v \in V$.
2. **Linearity in the second vector:** $\langle u, c_1 v_1 + c_2 v_2 \rangle = c_1 \langle u, v_1 \rangle + c_2 \langle u, v_2 \rangle \quad \forall u, v_1, v_2 \in V, c_1, c_2 \in \mathbb{C}$.
3. **Positivity:** $\langle v, v \rangle > 0 \quad \forall v \in V$ with $v \neq 0$.

A vector space with an inner product is called an *inner product space*.
:::

Rule 2 only says what happens to scalars in the second vector. For the first vector, rules 1 and 2 together give
$$
\langle c u, v \rangle = \overline{\langle v, c u \rangle} = \overline{c \langle v, u \rangle} = \overline{c} \, \overline{\langle v, u \rangle} = \overline{c} \langle u, v \rangle,
$$
so a scalar comes out of the first vector conjugated.

On $\mathbb{C}^D$, we'll use the *standard inner product*,
$$
\langle u, v \rangle = \sum_{x = 0}^{D - 1} \overline{u_x} \, v_x,
$$
which is the dot product with the first vector's entries conjugated. The inner product of a vector with itself is then
$$
\langle u, u \rangle = \sum_{x = 0}^{D - 1} \overline{u_x} \, u_x = \sum_{x = 0}^{D - 1} |u_x|^2,
$$
which is only 0 when every entry is 0. For $u = (1, i)$, that's $|1|^2 + |i|^2 = 2$. So the length of a vector (also called its *norm*),
$$
\lVert u \rVert = \sqrt{\langle u, u \rangle},
$$
works again. Two vectors are *orthogonal* if their inner product is 0, and a vector with length 1 is called a *unit vector*, same as before. Dividing a vector by its length to get a unit vector is called *normalizing* it. A basis made of unit vectors that are all orthogonal to each other is called an *orthonormal basis*.

:::note
Math books usually make the inner product linear in the first vector and conjugate the second one instead. Physics and quantum computing do it the other way round, and I'll stick with that.
:::

Now that vectors have lengths, the distance between $u$ and $v$ is $\lVert u - v \rVert$, the same as for points in the plane. A Hilbert space is an inner product space with one more rule, which basically says that it doesn't have any holes in it. The rational numbers do have holes. For example, $3, 3.1, 3.14, 3.141, \dots$ get closer and closer to each other, but they're heading towards $\pi$, which isn't rational, so there's a hole right where they're going.

:::definition
**Hilbert space:** An inner product space $V$ is a *Hilbert space* if it is *complete*: every sequence of vectors $v_1, v_2, \dots \in V$ whose terms get arbitrarily close to each other, meaning $\lVert v_j - v_{j'} \rVert \to 0$ as $j, j' \to \infty$, converges to some $v \in V$, meaning $\lVert v_j - v \rVert \to 0$ as $j \to \infty$. A sequence whose terms get arbitrarily close to each other like this is called a *Cauchy sequence*.
:::

$\mathbb{C}^D$ with the standard inner product always satisfies this rule, since the complex numbers don't have any holes and each vector is just $D$ of them. Completeness only makes a difference in infinite dimensions, which we won't need. So whenever I say Hilbert space from here on, you can read it as $\mathbb{C}^D$ with the standard inner product, which I'll just call the inner product. (Yes, that was a lot of definitions just to end up back at lists of complex numbers.)

### Dirac notation

Quantum mechanics has its own way of writing vectors, called *Dirac notation*. It looks a little odd at first, but it makes a lot of the math used in the rest of the series much shorter, so it's worth getting used to. It uses the conjugate transpose, so I'll go through that first.

For a complex matrix $M$, the *conjugate transpose* $M^\dagger$ (read "$M$ dagger") is the transpose of $M$ with every entry conjugated. It's also called the *adjoint* or the *Hermitian conjugate*. Like the normal transpose, it flips the order of a product, so $(M_2 M_1)^\dagger = M_1^\dagger M_2^\dagger$. A column vector is just a matrix with one column, so for $u \in \mathbb{C}^D$, the conjugate transpose is the row vector
$$
u^\dagger = \begin{pmatrix} \overline{u_0} & \cdots & \overline{u_{D-1}} \end{pmatrix}.
$$
Multiplying this by a column vector $v \in \mathbb{C}^D$ gives $\sum_x \overline{u_x} \, v_x$, so the inner product is also a matrix product, $\langle u, v \rangle = u^\dagger v$.

:::notation
For a column vector $\psi \in \mathbb{C}^D$, we write $|\psi\rangle$ (a *ket*) for $\psi$ itself, and $\langle \psi|$ (a *bra*) for its conjugate transpose $|\psi\rangle^\dagger$. For $|\phi\rangle, |\psi\rangle \in \mathbb{C}^D$, we write $\langle \phi | \psi \rangle$ for the inner product $\langle \phi| \, |\psi\rangle$.
:::

The label inside the ket or bra is just a name, and it can be anything. Greek letters like $\psi$ and $\phi$ are the usual labels in quantum mechanics, but you'll also see numbers and words in there. The inner product is a row vector times a column vector, so it's a single number, and the bra and the ket merge into a "bra-ket". (The names come from splitting the word *bracket* in two, with the c getting dropped.)

The basis we'll use the most is what your linear algebra course probably called the standard basis. In quantum computing it's called the *computational basis*, and it's written $|0\rangle, |1\rangle, \dots, |D - 1\rangle$, where $|x\rangle$ is the vector with a 1 in entry $x$ and 0 everywhere else (counting from 0). For $D = 2$, that's
$$
|0\rangle = \begin{pmatrix} 1 \\ 0 \end{pmatrix}, \quad |1\rangle = \begin{pmatrix} 0 \\ 1 \end{pmatrix}.
$$
Be careful here: $|0\rangle$ is not the zero vector. It's a unit vector whose first entry is 1, and the zero vector is just written $0$.

The computational basis is orthonormal, so $\langle x | y \rangle$ is 1 if $x = y$ and 0 otherwise. Any vector can be written as
$$
|\psi\rangle = \sum_{x = 0}^{D - 1} a_x |x\rangle,
$$
where $a_x$ is just entry $x$ of the vector. Taking the inner product of both sides with $|y\rangle$ gets rid of every term except the one with $x = y$, so $a_y = \langle y | \psi \rangle$. This works for any orthonormal basis, not only the computational one.

## Quantum states

That's enough linear algebra to state the first postulate, which says what a quantum system is mathematically at one moment in time.

:::definition
**Postulate 1:** Every isolated physical system has a Hilbert space, called its *state space*. The system is completely described by a unit vector $|\psi\rangle$ in its state space, called its *state* \cite{NiCh10}.
:::

*Isolated* means that the system doesn't interact with anything around it. To be fair, the mirrors and beam splitters do interact with the photon. However, the photon doesn't leave any trace on them that would tell you which path it took, and it turns out that's what matters here, so we can still treat it as isolated while it goes through them. We can't do that with a detector, since a click is exactly that kind of trace.

For the photon in the interferometer, the part we care about is which path it's on, so its state space is $\mathbb{C}^2$. Between the two beam splitters, $|0\rangle$ is the photon being on path 0 and $|1\rangle$ is the photon being on path 1. I'm going to use the same two labels outside the beam splitters too. Before the photon reaches the first beam splitter, $|0\rangle$ means it's coming in from the source, and after the second beam splitter, $|0\rangle$ and $|1\rangle$ mean it's heading to detector 0 or detector 1. A general state of the photon is then
$$
|\psi\rangle = a_0 |0\rangle + a_1 |1\rangle,
$$
with $|a_0|^2 + |a_1|^2 = 1$ so that it's a unit vector. Remember how quantum mechanics gives each path an amplitude instead of a probability? Between the beam splitters, $a_0$ is the amplitude for the photon being on path 0, and $a_1$ is the amplitude for it being on path 1. These are only the amplitudes partway through, though. The second beam splitter still has to act on them before we get the ones for each detector.

:::note
A real photon has a lot more going on than which path it's on, like its color, so its full state space is a lot bigger. However, none of that matters for this experiment, so I can leave it out. Picking out the part of a system you care about like this is completely normal in physics.
:::

A state with more than one nonzero amplitude, like
$$
|+\rangle = \frac{1}{\sqrt{2}} |0\rangle + \frac{1}{\sqrt{2}} |1\rangle,
$$
is called a *superposition* of $|0\rangle$ and $|1\rangle$. ($|+\rangle$ is just a name, like I said above, and it's the standard one for this state.) You'll often hear that a superposition means the photon is "on both paths at once". People still argue about what's really going on there, and I'm not going to get into it, since all we need for the math is the vector.

There's also a version of this state with a minus sign,
$$
|-\rangle = \frac{1}{\sqrt{2}} |0\rangle - \frac{1}{\sqrt{2}} |1\rangle,
$$
and you can check that $\langle + | - \rangle = \frac{1}{2} - \frac{1}{2} = 0$. People get this wrong a lot, but whether a state is a superposition depends on which basis you're using. $|+\rangle$ and $|-\rangle$ are orthogonal unit vectors, so they're also an orthonormal basis of $\mathbb{C}^2$. In that basis, $|+\rangle$ is just one of the basis vectors, and $|0\rangle = \frac{1}{\sqrt{2}}(|+\rangle + |-\rangle)$ is the superposition.

## How a state changes

The photon's state changes when it goes through a beam splitter, and we can write that change as a matrix multiplying the state. In quantum mechanics, a $D \times D$ complex matrix is called an *operator* on $\mathbb{C}^D$, and applying an operator $M$ to a ket is just multiplying, $M|\psi\rangle$.

Doing one operator and then another is a matrix product, but the order is easy to get backwards. If you apply $M_1$ first and then $M_2$, you get $M_2(M_1|\psi\rangle) = M_2 M_1|\psi\rangle$, so the operator that happens first is on the right. The order matters, since $M_2 M_1$ and $M_1 M_2$ are usually different matrices.

Remember that a state always has to be a unit vector, so the operators we care about are the ones that keep lengths the same.

:::definition
**Unitary operator:** An operator $U$ on $\mathbb{C}^D$ is *unitary* if $U^\dagger U = \mathbb{I}$, where $\mathbb{I}$ is the $D \times D$ identity matrix.
:::

If you apply a unitary $U$ to both $|\phi\rangle$ and $|\psi\rangle$, the bra $\langle \phi|$ turns into $(U|\phi\rangle)^\dagger = \langle \phi | U^\dagger$, so the new inner product is
$$
\langle \phi | U^\dagger U | \psi \rangle = \langle \phi | \mathbb{I} | \psi \rangle = \langle \phi | \psi \rangle,
$$
which is the same as before. Lengths come from inner products, so they stay the same too, and a unit vector goes to a unit vector. You can think of unitaries as the complex version of rotations and reflections. You can also always undo one, since the inverse of $U$ is just $U^\dagger$.

The quickest way to check that a matrix is unitary is usually to look at its columns, since the entries of $U^\dagger U$ are just the inner products of the columns of $U$ with each other. So a square matrix is unitary exactly when its columns are an orthonormal basis. For example, take
$$
H = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 1 \\ 1 & -1 \end{pmatrix},
$$
which is called the *Hadamard operator*. Its columns are $|+\rangle$ and $|-\rangle$, which we already know are an orthonormal basis, so $H$ is unitary.

The second postulate says how a state changes over time while the system is isolated. (People usually say that the state *evolves*.)

:::definition
**Postulate 2:** The state of an isolated system changes by a unitary operator. If the system is in state $|\psi\rangle$ at one time and $|\psi'\rangle$ at a later time, then $|\psi'\rangle = U|\psi\rangle$ for a unitary $U$ that depends only on those two times, and not on $|\psi\rangle$ \cite{NiCh10}.
:::

Why does it have to be unitary? The state has to be a unit vector before and after, whatever state you started with, and it turns out that the only matrices that send every unit vector to a unit vector are the unitary ones (I won't prove that here). In physics, you'd find $U$ by solving an equation for whatever is acting on the system (the Schrödinger equation), but for quantum computing we only care about $U$ itself.

Since $U$ is a matrix, it's linear, so if you know what it does to each basis vector, you know what it does to every superposition of them. Also, since you can always undo $U$, an isolated system never loses any information about the state it started in.

For the interferometer, each beam splitter is a unitary on $\mathbb{C}^2$, and I'll use $H$ for both of them. I didn't just pick $H$ because it gives the right answer. A beam splitter sends half the photons each way, so all of its entries need to have the same modulus, and its columns have to be orthogonal, which can't happen if every entry is positive. $H$ is about the simplest matrix that does both, and the orthogonal columns are where its minus sign comes from. A photon coming in from the source is in state $|0\rangle$, and it comes out of the first beam splitter in state $H|0\rangle = |+\rangle$ (the first column of $H$), so it has amplitude $\frac{1}{\sqrt{2}}$ for each path.

:::note
The matrix for a real beam splitter depends on how it was built, and it often has complex entries. As long as you set the path lengths to match, you get the same clicks at the detectors, so I went with $H$ to keep the numbers real.
:::

## Measurement

Every change in postulate 2 can be undone, but there's no way to un-click a detector once a photon has hit it. So a detector clicking can't be a unitary, and it needs a postulate of its own.

:::definition
**Postulate 3 (measurement):** Measuring a system in state $|\psi\rangle \in \mathbb{C}^D$ in the computational basis is the destructive mapping
$$
\mathbb{C}^D \to \{0, 1, \dots, D - 1\}, \quad |\psi\rangle = \sum_{x = 0}^{D - 1} \langle x | \psi \rangle |x\rangle \mapsto x,
$$
where the label $x$ is random, and each $x$ is the outcome with probability $|\langle x | \psi \rangle|^2$. *Destructive* means that the state is gone afterwards, and the label is all you get back.
:::

We already saw that $\langle x | \psi \rangle$ is just the amplitude $a_x$, so the probability of each label is the modulus squared of its amplitude. This is called the *Born rule*. The probabilities also always add up to 1, which they'd better, since
$$
\sum_{x = 0}^{D - 1} |a_x|^2 = \langle \psi | \psi \rangle = 1.
$$
This is the reason a state has to be a unit vector.

The detectors in the interferometer work like this. A photon that hits a detector gets used up, and all you find out is which detector clicked.

:::note
Not everyone defines measurement this way. A lot of books, including the one I've been citing, say that the system is still there after the measurement, and that its state has *collapsed* to $|x\rangle$ \cite{NiCh10}. The probabilities are the same either way, so I went with the simpler one.
:::

A measurement only ever gives you one label, so you can't look at a quantum state and read off its amplitudes. You can't measure the same system again to find out more either, since the first measurement destroyed its state. If you wanted to estimate $|a_x|^2$, you'd have to prepare a lot of systems in the same state, measure each of them, and count how often you get $x$.

### Global and relative phase

There's one more thing that comes out of the Born rule, and we'll need it in a second for the interferometer. Say you multiply a whole state by $e^{i\theta}$, which is called a *global phase*. Every amplitude $a_x$ turns into $e^{i\theta} a_x$, and $|e^{i\theta} a_x|^2 = |a_x|^2$, so every outcome has the same probability as before. Applying a unitary before you measure doesn't help either, since $U(e^{i\theta}|\psi\rangle) = e^{i\theta} U|\psi\rangle$ still has the same factor in front. Since no measurement can tell $|\psi\rangle$ and $e^{i\theta}|\psi\rangle$ apart, we treat them as the same state.

If you only multiply some of the amplitudes by $e^{i\theta}$, that's called a *relative phase*, and you can end up with a different state. For example, $|-\rangle$ is $|+\rangle$ with its $|1\rangle$ amplitude multiplied by $-1 = e^{i\pi}$. If you measure either one in the computational basis, you get 0 or 1 with probability $\frac{1}{2}$ each, so you can't tell them apart that way. However, $H|+\rangle = |0\rangle$ and $H|-\rangle = |1\rangle$, so if you apply $H$ (basically, send the photon through another beam splitter) and then measure, you find out which one you had every time.

## Back to the interferometer

Okay, now we can finally go back to the photon. It comes in from the source in state $|0\rangle$, and the first beam splitter turns that into
$$
H|0\rangle = \frac{1}{\sqrt{2}} \left( |0\rangle + |1\rangle \right).
$$
There's also the trip between the two beam splitters. Nothing there can move the photon from one path to the other, so all that can happen to each amplitude is that it gets multiplied by some number. The change has to be unitary, so that number has modulus 1, which makes it $e^{i\theta}$ for some $\theta$ that depends on how far the photon travels. The two paths are the same length and have one mirror each, so both amplitudes get the same factor, which makes it a global phase, and I can leave it out. (If you make one path a bit longer, you get a relative phase instead, which is why the lengths mattered in the experiment.) The second beam splitter applies $H$ again, and since $H$ is linear, it acts on each path separately,
$$
\begin{aligned}
H \left( \frac{1}{\sqrt{2}} \left( |0\rangle + |1\rangle \right) \right) &= \frac{1}{\sqrt{2}} \left( H|0\rangle + H|1\rangle \right) \\[0.5em]
&= \frac{1}{2} \left( |0\rangle + |1\rangle \right) + \frac{1}{2} \left( |0\rangle - |1\rangle \right) \\[0.5em]
&= |0\rangle.
\end{aligned}
$$
The two detectors measure in the computational basis, with outcome 0 being a click at detector 0 and outcome 1 being a click at detector 1. So detector 0 clicks with probability $|1|^2 = 1$ and detector 1 never clicks, which is what the experiment shows.

So where did the $|1\rangle$ go? If you look at the second line of that equation, path 0 contributes $+\frac{1}{2}$ to the amplitude of $|1\rangle$ and path 1 contributes $-\frac{1}{2}$, so they cancel. For $|0\rangle$, both paths contribute $+\frac{1}{2}$, so they add up to 1. Amplitudes adding up or cancelling like this is called *interference*.

What about when path 1 is blocked? The absorber basically works like a detector sitting on path 1. The amplitude for path 1 is $\frac{1}{\sqrt{2}}$, so half of the photons get absorbed. If a photon doesn't get absorbed, you know it's on path 0, so its state is now $|0\rangle$, and the second beam splitter turns that into
$$
H|0\rangle = \frac{1}{\sqrt{2}} |0\rangle + \frac{1}{\sqrt{2}} |1\rangle.
$$
There's nothing coming from path 1 to cancel the $|1\rangle$ anymore, so each detector clicks for half of the photons that make it this far. That's a quarter of all the photons you sent in, which matches the experiment.

The experiment also shows that a superposition isn't the same as the photon being on one path and you just not knowing which. If the photon just picked one path at random and you didn't know which, you'd add up the probabilities for each path, and with both paths open you'd get the $\frac{1}{2}$ for detector 1 that we worked out at the start. With a superposition, you add up the amplitudes first and only then take the modulus squared, so the two paths get a chance to cancel.

## Systems with more than one part

So far the photon is the only system, but a quantum computer is made of a lot of small systems working together. The last postulate says how to combine them, and for that we need one more operation.

For $|u\rangle \in \mathbb{C}^{D_1}$ and $|v\rangle \in \mathbb{C}^{D_2}$, the *tensor product* $|u\rangle \otimes |v\rangle$ is the vector in $\mathbb{C}^{D_1 D_2}$ you get by multiplying each entry of $|u\rangle$ by all of $|v\rangle$ and stacking the results. For two vectors in $\mathbb{C}^2$, that's
$$
\begin{pmatrix} u_0 \\ u_1 \end{pmatrix} \otimes \begin{pmatrix} v_0 \\ v_1 \end{pmatrix} = \begin{pmatrix} u_0 v_0 \\ u_0 v_1 \\ u_1 v_0 \\ u_1 v_1 \end{pmatrix}.
$$
It's linear in each of the two vectors separately. If you take the tensor product of every computational basis vector of $\mathbb{C}^{D_1}$ with every one of $\mathbb{C}^{D_2}$, you get the computational basis of $\mathbb{C}^{D_1 D_2}$. For example, $|0\rangle \otimes |1\rangle = (0, 1, 0, 0)^T$, which is one of the four computational basis vectors of $\mathbb{C}^4$.

:::notation
We write $|u\rangle|v\rangle$ or $|u, v\rangle$ for $|u\rangle \otimes |v\rangle$, and $\langle u, v|$ for its conjugate transpose. For two Hilbert spaces $\mathscr{H}_1$ and $\mathscr{H}_2$, we write $\mathscr{H}_1 \otimes \mathscr{H}_2$ for the space spanned by every $|u\rangle \otimes |v\rangle$ with $|u\rangle \in \mathscr{H}_1$ and $|v\rangle \in \mathscr{H}_2$. For $\mathscr{H}_1 = \mathbb{C}^{D_1}$ and $\mathscr{H}_2 = \mathbb{C}^{D_2}$, this is $\mathbb{C}^{D_1 D_2}$.
:::

The inner product of two tensor products is the product of the inner products of their parts,
$$
\langle u_1, v_1 | u_2, v_2 \rangle = \langle u_1 | u_2 \rangle \langle v_1 | v_2 \rangle,
$$
so the tensor product of two unit vectors is another unit vector, which we need for it to be a state.

:::definition
**Postulate 4 (composite systems):** The state space of a system made of two parts, with state spaces $\mathscr{H}_1$ and $\mathscr{H}_2$, is $\mathscr{H}_1 \otimes \mathscr{H}_2$. If the first part is in state $|u\rangle$ and the second is in state $|v\rangle$, the state of the whole system is $|u\rangle \otimes |v\rangle$ \cite{NiCh10}.
:::

The same goes for more than two parts, one tensor product after another. Notice that the dimensions multiply, so every part with a 2-dimensional state space doubles the dimension of the whole system. If you have $w$ of these parts, the state space has dimension $2^w$. Its computational basis vectors are $|x_1\rangle|x_2\rangle \cdots |x_w\rangle$, with each $x_j$ being 0 or 1, so a state has $2^w$ amplitudes, one for every $w$-bit string. You can also read the string as a number in binary, which gives you the label we've been using up to now. For example, 101 is 5 in binary, so in $\mathbb{C}^8$,
$$
|1\rangle|0\rangle|1\rangle = |5\rangle.
$$

Operators combine the same way. For operators $M_1$ on $\mathscr{H}_1$ and $M_2$ on $\mathscr{H}_2$, the operator $M_1 \otimes M_2$ on $\mathscr{H}_1 \otimes \mathscr{H}_2$ applies each one to its own part,
$$
(M_1 \otimes M_2) \left( |u\rangle \otimes |v\rangle \right) = M_1|u\rangle \otimes M_2|v\rangle,
$$
and it's linear, so that's enough to say what it does to every state. To get its matrix, you replace every entry of $M_1$ with that entry times the whole matrix $M_2$. If you only want to do something to the first part, you use the identity on the second part. For example, applying $H$ to the first part of a system with two 2-dimensional parts is
$$
H \otimes \mathbb{I} = \frac{1}{\sqrt{2}} \begin{pmatrix} 1 & 0 & 1 & 0 \\ 0 & 1 & 0 & 1 \\ 1 & 0 & -1 & 0 \\ 0 & 1 & 0 & -1 \end{pmatrix}.
$$
The tensor product of two unitaries is also unitary, so this is still a valid way for the state to change.

### Measuring one part of a system

If a system has two parts, you can also measure only one of them. The part you measure gets destroyed like before, but the other part is still there, and the state it's left in can depend on the label you got.

:::definition
**Measuring one part of a system:** Any state $|\psi\rangle \in \mathbb{C}^{D_1} \otimes \mathbb{C}^{D_2}$ of a two-part system can be written as
$$
|\psi\rangle = \sum_{x = 0}^{D_2 - 1} |\phi_x\rangle |x\rangle,
$$
with each $|\phi_x\rangle \in \mathbb{C}^{D_1}$ not necessarily a unit vector. Measuring the second part in the computational basis gives the label $x$ with probability $\lVert |\phi_x\rangle \rVert^2$, and leaves the first part in the state
$$
\frac{|\phi_x\rangle}{\lVert |\phi_x\rangle \rVert}.
$$
Measuring the first part works the same way, with the two parts swapped.
:::

The probability is just the Born rule again, since $\lVert |\phi_x\rangle \rVert^2$ adds up the modulus squared of every amplitude that has $x$ as its second label. Dividing by the length turns what's left back into a unit vector, so that it's a state again.

For example, take a system whose first part has a 4-dimensional state space and whose second part has a 2-dimensional one, in the state
$$
\frac{1}{2} \left( |0\rangle|0\rangle + |1\rangle|1\rangle + |2\rangle|0\rangle + |3\rangle|1\rangle \right).
$$
The second part tells you whether the label of the first part is even (0) or odd (1). Grouping the terms by the second part gives
$$
\frac{1}{2} \left( |0\rangle + |2\rangle \right) |0\rangle + \frac{1}{2} \left( |1\rangle + |3\rangle \right) |1\rangle,
$$
so if you measure the second part, you get 0 with probability
$$
\left\lVert \frac{1}{2} \left( |0\rangle + |2\rangle \right) \right\rVert^2 = \frac{1}{4} + \frac{1}{4} = \frac{1}{2},
$$
and the first part is left in the state
$$
\frac{1}{\sqrt{2}} \left( |0\rangle + |2\rangle \right).
$$
This is still a superposition, but only of the even labels. If you got 1 instead, you'd be left with the odd ones.

### Entanglement

Not every state of a composite system can be written as a tensor product of states of its parts.

:::definition
**Entanglement:** A state of a composite system $\mathscr{H}_1 \otimes \mathscr{H}_2$ is a *product state* if it can be written as $|u\rangle \otimes |v\rangle$ for some $|u\rangle \in \mathscr{H}_1$ and $|v\rangle \in \mathscr{H}_2$. Otherwise it is *entangled*.
:::

For example,
$$
\frac{1}{\sqrt{2}} \left( |0, 0\rangle + |1, 1\rangle \right)
$$
is entangled. If it were $(u_0|0\rangle + u_1|1\rangle) \otimes (v_0|0\rangle + v_1|1\rangle)$, the amplitudes of $|0, 0\rangle$ and $|1, 1\rangle$ would be $u_0 v_0$ and $u_1 v_1$, which are both $\frac{1}{\sqrt{2}}$, so none of $u_0, u_1, v_0, v_1$ could be 0. However, the amplitude of $|0, 1\rangle$ is $u_0 v_1 = 0$, so one of them has to be. That means you can't describe this system by giving a state vector for each part, only by giving one for the whole system.

You can also see that the two parts are entangled by measuring one of them. If you measure the first part of this state and get 0, the second part is left in the state $|0\rangle$, so you know that measuring it will give 0 as well. If you get 1 instead, the second part is left in the state $|1\rangle$. With a product state $|u\rangle \otimes |v\rangle$, the second part is left in the state $|v\rangle$ no matter what you get for the first part.

Entanglement leads to a lot of strange physics, but the part that matters for us is how many numbers it takes to write a state down. If a system has $w$ parts that each have a 2-dimensional state space, and its state is just a tensor product of one state per part, it's described by $w$ vectors of 2 complex numbers each, so $2w$ numbers in total, while an entangled state can need all $2^w$ amplitudes. For $w = 300$, that's the difference between 600 numbers and about $2 \times 10^{90}$ of them, and there are only around $10^{80}$ atoms in the observable universe, so good luck writing them all down.

The parts can be a little entangled without it getting that bad. If you can split them into groups of 3 at every step, say, with no entanglement between the groups, each group only needs $2^3 = 8$ amplitudes, and a normal computer can keep track of that without much work. So if a quantum computer (with no errors) is going to do something exponentially faster than a normal one, it has to entangle more and more of its parts together as the problem gets bigger \cite{JoLi03}. Once it does, nobody knows a way for a normal computer to keep up in general.

:::note
Having $2^w$ amplitudes doesn't mean you can read $2^w$ numbers out of the state. If you measure all $w$ parts in the computational basis, you get one $w$-bit string and nothing else, the same as with any other measurement.
:::

So, back to the photon from the start: how can opening a second path stop detector 1 from clicking? If each photon just took one path and the other path made no difference to it, that couldn't happen, since probabilities are never negative, and a second path could only make detector 1 click more often. Amplitudes can cancel each other out, though, and the rest of the math in this post is there to keep track of them.
