#!/bin/bash
M=/tmp/claude-0/s/446207330628/scratchpad/motor; cd $M/b; n=$1; shift; node tools/x/sum.mjs $M/out/$n.a.jsonl,$M/out/$n.b.jsonl "$@"
