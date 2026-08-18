#!/bin/sh
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
output_dir="$project_dir/dist"

case "$output_dir" in
  "$project_dir/dist") ;;
  *) echo "Refusing to clean unexpected output directory: $output_dir" >&2; exit 1 ;;
esac

rm -rf -- "$output_dir"
mkdir -p "$output_dir"
cp "$project_dir/index.html" "$output_dir/index.html"
cp "$project_dir/404.html" "$output_dir/404.html"
cp -R "$project_dir/assets" "$output_dir/assets"
cp -R "$project_dir/games" "$output_dir/games"
