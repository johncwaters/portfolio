---
title: "I Thought I Could Spot Opus 5.6 Blindfolded. Astra 6.3 Fooled Me."
description: "I ran Claude Opus 5.6 and GPT-6.3 Astra head-to-head across five interactive visual and audio prompts. Play the five blind matchups below and guess which model built each one."
pubDate: 2026-12-21
tags: ["agents", "models", "games"]
draft: false
---

<link rel="stylesheet" href="/blog/opus-vs-astra-blind-test/arena.css" />

On Round 4, I played both musical marble runs for about thirty seconds, picked Contender A, and called it Opus 5.6 without thinking twice. It felt brighter, snappier, and more fun to poke at. Then the answer key came back: Contender A was GPT-6.3 Astra.

Coding benchmarks tell you pass rates on isolated bug fixes, but they say nothing about taste, game feel, or sound design. I wanted to see what happens when you give Claude Opus 5.6 (`claude-opus-5-6`) and GPT-6.3 Astra (`gpt-6.3-astra`) the exact same creative prompts in fresh [Glimmervoid](https://github.com/johncwaters/glimmervoid) child sessions and play the output side by side. Every round asked for a single self-contained HTML file using Canvas 2D or WebGL and the Web Audio API with zero external dependencies.

All five rounds are embedded below so you can run the same blind test yourself. Every page load shuffles Contender A and Contender B independently behind anonymized filenames, and launching any contender unloads the rest so two Web Audio synths never talk over each other. Play both, pick your favorite, guess which one is Opus 5.6, and check your tally at the bottom.

## Round 1: Open visual and audio prompt

I started completely open-ended: build something visual and auditory, zero hints on genre or mechanics, both models on their default settings. One model built a playable textile loom where dyes set chords and you can weave typed words into cloth; the other built a moonlit koi pond where three swimming fish play a pentatonic nocturne.

<figure class="not-prose my-8" data-chart="matchup-r1">
<p role="status" class="text-sm opacity-75">Loading Round 1 blind matchup...</p>
</figure>

## Round 2: Gravitational orbital music box

Open prompts let two models run in totally different directions, so for Rounds 2 through 5 I pinned both models to `effort: medium` in fresh sessions and gave them the exact same concept. First up: a celestial orrery where planets orbit a central star, cross radial resonance lines to trigger pitched chimes, and let you drag to launch new bodies.

<figure class="not-prose my-8" data-chart="matchup-r2">
<p role="status" class="text-sm opacity-75">Loading Round 2 blind matchup...</p>
</figure>

## Round 3: Neon arena space shooter

Music toys reward patience, so I switched to arcade game feel: a top-down neon space shooter ("Asteroids meets Geometry Wars") with WASD or arrow movement, mouse aim and fire, a rechargeable Space nova, three enemy types, combos, and procedural synth music and SFX.

<figure class="not-prose my-8" data-chart="matchup-r3">
<p role="status" class="text-sm opacity-75">Loading Round 3 blind matchup...</p>
</figure>

## Round 4: Musical marble run (the one that fooled me)

This was the first round I played blind. Same setup: both models on `effort: medium`, fresh sessions, same prompt for a gravity pegboard where marbles bounce off pegs and angled rails to trigger velocity-sensitive notes. Try both before you reveal.

<figure class="not-prose my-8" data-chart="matchup-r4">
<p role="status" class="text-sm opacity-75">Loading Round 4 blind matchup...</p>
</figure>

## Round 5: Arcade Plinko

After four rounds of synths and chimes, I wanted a pure dopamine test with no music-making angle: an addictive Plinko arcade machine with edge jackpots, risk levels, fever triggers, confetti, screen shake, and punchy arcade sound effects.

<figure class="not-prose my-8" data-chart="matchup-r5">
<p role="status" class="text-sm opacity-75">Loading Round 5 blind matchup...</p>
</figure>

## Your scoreboard

<div class="not-prose my-8" data-scoreboard>
<p role="status" class="text-sm opacity-75">Loading scoreboard...</p>
</div>

## What five rounds taught me

![Opus 5.6 vs Astra 6.3 blind test graphic showing both models' Plinko boards split by a lightning bolt, a shocked coder peeking from under a blindfold, an IT FOOLED ME?! banner, and a red arrow pointing at a mystery card](/blog/opus-vs-astra-blind-test.png)

My personal tally finished 4 to 1 for Opus 5.6 overall, and 1 to 1 on the two rounds I played blind. The gap between the two models shows up fast once you look under the hood.

Opus 5.6 goes wide and deep on every prompt. Its five builds landed between 44 KB and 83 KB each (1,079 to 1,450 lines), packing in extras nobody asked for: a 5x7 pixel font for weaving words into a musical loom, clicking planets to spawn moons, a shrapnel chain-cascade mechanic in the space shooter, and multi-stage Plinko fever tension. It took noticeably longer per round, usually four to six minutes, and built fuller worlds.

Astra 6.3 finishes in about half the time and writes three to four times less code: 12 KB to 21 KB (322 to 494 lines) across all five rounds. Its layouts are crisp out of the gate, its Web Audio synths sound clean, and it almost never bloats the screen.

Extra code does not guarantee a fun toy, and Round 4 proved it. Astra's 14 KB marble run had immediate bounce, bright feedback, and zero friction, while Opus's 50 KB pegboard felt heavier to get going. If you want fast iteration or a compact single-file prototype, Astra 6.3 punches way above its byte count.

I still pick Opus 5.6 first when I want depth and surprises from a creative UI or game prompt at `effort: medium`. I will not bet money that I can spot it blindfolded anymore.

Every round was spawned and reviewed side by side in [Glimmervoid](https://github.com/johncwaters/glimmervoid).

<script type="module" src="/blog/opus-vs-astra-blind-test/arena.js"></script>
