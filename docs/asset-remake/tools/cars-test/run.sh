#!/bin/zsh
# All car checks at once, in parallel. Usage: docs/asset-remake/tools/cars-test/run.sh [type ...]   (from the repo root)
# The slow one (tyre clearance) runs one process per group of types. Prints the tail of each check, exits 1 on a failure.
root="$PWD"; old="$root/docs/town-agents/tools/cars-test"; new="$root/docs/asset-remake/tools/cars-test"
out=$(mktemp -d); types=("$@")
[[ ${#types} -eq 0 ]] && types=(compact sedan pickup van sports hatch suv muscle camper roadster rally supercar limo classic gsuv bubble woody surfvan hotrod finback gt)
pids=(); names=()
go() { local n="$1"; shift; ("$@" > "$out/$n" 2>&1; echo $? > "$out/$n.code") & pids+=($!); names+=("$n"); }
for t in smoke hood tow tow2; do go "$t" node "$old/$t.mjs" "$root"; done
n=${#types}; k=$(( (n + 4) / 5 ))
for ((i = 1; i <= n; i += k)); do go "tyres-$i" node "$old/tyre-clearance.mjs" "$root" ${types[@]:$((i-1)):$k}; done
for f in $new/check-*.mjs(N); do go "$(basename $f .mjs)" node "$f" "$root"; done
wait
bad=0
for n in $names; do
  c=$(cat "$out/$n.code"); grep -q "^ERR\|^BAD\|FAIL\|errors [1-9]" "$out/$n" && c=1
  [[ $c -ne 0 ]] && bad=1
  echo "== $n (exit $c)"; if [[ $c -ne 0 ]]; then tail -30 "$out/$n"; else tail -2 "$out/$n"; fi
done
rm -r "$out"; exit $bad
