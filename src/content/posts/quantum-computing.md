---
title: Quantum Computing
date: 2026-12-25
tags: ["Quantum Computing"]
excerpt: "What a quantum computer is and how it works, from the physics up to Grover's and Shor's algorithms, before any of it gets pointed at Bitcoin."
slug: quantum-computing
draft: false
section: true
---

So far we've covered the cryptography Bitcoin relies on and how Bitcoin itself works. Now we can finally get to quantum computers. This section is only about quantum computing, so I won't connect any of it back to Bitcoin here. I'd rather explain how a quantum computer works first, without also trying to explain an attack at the same time.

Like the last two sections, this isn't a full-on course. Quantum computing is a huge field, and most of it has nothing to do with Bitcoin. I'm only going to cover what's needed to understand the two quantum algorithms that matter for cryptography, Grover's algorithm and Shor's algorithm, and why they're faster than the best methods we know of for a normal computer. That means starting from the physics, since a quantum computer doesn't make much sense until you know what makes quantum mechanics different from how things behave in everyday life.

Anyways, here is what this section will cover:

- [Quantum mechanics](/posts/quantum-mechanics/), and the parts of it you need for quantum computing
- [Qubits and quantum circuits](/posts/qubits-and-quantum-circuits/), and how a quantum computer stores and processes information
- [Grover's algorithm](/posts/grovers-algorithm/), and how much faster it searches than a normal computer
- [Shor's algorithm](/posts/shors-algorithm/), and why it breaks asymmetric cryptography
