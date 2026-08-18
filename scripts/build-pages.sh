#!/bin/sh
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
output_dir="$project_dir/dist"
bin_dir="$project_dir/node_modules/.bin"

case "$output_dir" in
  "$project_dir/dist") ;;
  *) echo "Refusing to clean unexpected output directory: $output_dir" >&2; exit 1 ;;
esac

if [ ! -x "$bin_dir/esbuild" ]; then
  echo "Missing local dependency: esbuild (run npm ci)" >&2
  exit 1
fi

if [ ! -x "$bin_dir/html-minifier-terser" ]; then
  echo "Missing local dependency: html-minifier-terser (run npm ci)" >&2
  exit 1
fi

minify_html() {
  source_file=$1
  destination_file=$2

  "$bin_dir/html-minifier-terser" \
    --collapse-whitespace \
    --conservative-collapse \
    --collapse-boolean-attributes \
    --remove-comments \
    --remove-attribute-quotes \
    --remove-redundant-attributes \
    --remove-tag-whitespace \
    --minify-css \
    --minify-js \
    --output "$destination_file" \
    "$source_file"
}

minify_css() {
  source_file=$1
  destination_file=$2
  "$bin_dir/esbuild" "$source_file" --minify --outfile="$destination_file" >/dev/null 2>&1
}

minify_js() {
  source_file=$1
  destination_file=$2
  "$bin_dir/esbuild" "$source_file" --minify --outfile="$destination_file" >/dev/null 2>&1
}

rm -rf -- "$output_dir"
mkdir -p "$output_dir"
minify_html "$project_dir/index.html" "$output_dir/index.html"
minify_html "$project_dir/404.html" "$output_dir/404.html"

mkdir -p "$output_dir/assets/css" "$output_dir/assets/js" "$output_dir/games"
for source_file in "$project_dir/assets/css/"*.css; do
  minify_css "$source_file" "$output_dir/assets/css/$(basename "$source_file")"
done
for source_file in "$project_dir/assets/js/"*.js; do
  minify_js "$source_file" "$output_dir/assets/js/$(basename "$source_file")"
done
cp "$project_dir/assets/icon.svg" "$output_dir/assets/icon.svg"

for source_file in "$project_dir/games/"*.html; do
  minify_html "$source_file" "$output_dir/games/$(basename "$source_file")"
done
