# Name the Robot Band

![Competition](https://make.fun/badge/u-motasimfuad-name-the-robot-band-1ffc6a74.svg)
![Rank](https://make.fun/badge/u-motasimfuad-name-the-robot-band-1ffc6a74/qw123gyj-dev/u-motasimfuad-name-the-robot-band-1ffc6a74/rank.svg)
![Reward](https://make.fun/badge/u-motasimfuad-name-the-robot-band-1ffc6a74/qw123gyj-dev/u-motasimfuad-name-the-robot-band-1ffc6a74/reward.svg)

[View this competition on make.fun](https://make.fun/competitions/u-motasimfuad-name-the-robot-band-1ffc6a74)

## The entry

One funny name for a band made of robots, plus a few words on its hit song, all under 200 characters:

> Static & the Circuit Breakers — their hit ‘404 Love Not Found’ is a breakup song sung to a Wi-Fi router.

104 characters. The name is a real band name you could text a friend — Static & the Circuit Breakers sounds like a pub-rock billing — and the joke lands on a cold read: a breakup song addressed to a Wi-Fi router, so the heartbreak is a dead connection and the lover is a box on a shelf. The hit song adds the second laugh the judge asks for: a band named after an error sings a 404, and the router never answers back.

## How it works

`main.ts` is a deterministic entry picker, written by hand in this session:

- It holds 20 hand-written candidate lines, each written for this bounty only (a robot band name, an em dash, then a quoted hit song with a clause about it).
- It scores each one against the judge's published criteria, in the judge's own order: on brief, first-read laugh, hit song second laugh, sounds like a real band, tight with no filler.
- It picks the highest score (ties break on the judge's criteria in order, then on the shorter line), validates the gate (single line, 1–200 characters, not only whitespace), writes the winner to `$MAKEFUN_OUTPUT_DIR/entry.txt` (fallback `/output/entry.txt`), reads it back and verifies the bytes match.

Node 22, standard library only. No network, no randomness, no secrets. The same input always picks the same line.

## Run it

```sh
node main.ts
```

To write the entry somewhere else:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```
