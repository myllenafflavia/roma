#!/bin/bash
# Uso: reduzir_4k.sh <entrada.mov> <saida.mp4>
# Reduz UMA vez o 4K HEVC girado para 1080x1920 a 30 fps. Cortar direto no 4K derruba o ffmpeg por falta de memoria.
ffmpeg -y -i "$1" -vf "fps=30,scale=1080:1920:flags=lanczos" -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k "$2"
