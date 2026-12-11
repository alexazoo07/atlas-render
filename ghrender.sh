#!/bin/bash
# Uso: ghrender.sh COMP TOTAL_FRAMES AUDIO.wav SALIDA.mp4 [JOBS]
# Sube el código, lanza el render en GitHub Actions, descarga, descifra, une con el audio y pasa el control de calidad.
set -e
COMP=$1; TOTAL=$2; AUDIO=$3; OUT=$4; JOBS=${5:-18}
REPO=alexazoo07/atlas-render; R=/home/claude/atlas-render; M=/home/claude/atlas-render
TAG=${COMP}-$(date +%m%d-%H%M)
# 1) sincroniza el motor y los datos
cd $R; git add src public/hw/icons render_pub.pem dir_burn.py ghrender.sh ghfetch.sh hwstill.sh; git reset -q public/hw/*.wav 2>/dev/null || true; git -c user.name=atlas -c user.email=atlas@users.noreply.github.com commit -qm "render $TAG" || true; git push -q origin HEAD:main
# 2) lanza
gh api -X POST repos/$REPO/actions/workflows/render.yml/dispatches -f ref=main -f inputs[comp]=$COMP -f inputs[frames]=$TOTAL -f inputs[jobs]=$JOBS -f inputs[tag]=$TAG
sleep 10; RUN=$(gh api "repos/$REPO/actions/workflows/render.yml/runs?per_page=1" --jq '.workflow_runs[0].id'); echo "RUN $RUN"; echo $RUN > $M/out/ghrun.txt
echo "$RUN $TOTAL $AUDIO $OUT $JOBS $TAG" > $M/out/ghrun_args.txt
