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

# Serialize builds so two publishers cannot move a site into each other's dist/.
lock_dir="$project_dir/.dist-build.lock"
if ! mkdir -- "$lock_dir" 2>/dev/null; then
  echo "Build lock exists: $lock_dir (wait for the running build to finish)" >&2
  exit 1
fi

# Finish all compression before replacing the last successful build.
build_dir=
cleanup() {
  if [ -n "$build_dir" ]; then
    if [ -e "$build_dir/previous" ] && [ ! -e "$output_dir" ]; then
      if ! mv -- "$build_dir/previous" "$output_dir"; then
        echo "Could not restore dist; previous release retained at $build_dir/previous" >&2
        rmdir -- "$lock_dir"
        return 1
      fi
    fi
    rm -rf -- "$build_dir"
  fi
  rmdir -- "$lock_dir"
}
trap cleanup 0
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
build_dir=$(mktemp -d "$project_dir/.dist-build.XXXXXX")
site_dir="$build_dir/site"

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
  "$bin_dir/esbuild" "$source_file" --minify --log-level=warning --outfile="$destination_file"
}

minify_js() {
  source_file=$1
  destination_file=$2
  "$bin_dir/esbuild" "$source_file" --minify --log-level=warning --outfile="$destination_file"
}

mkdir -p "$site_dir"
minify_html "$project_dir/index.html" "$site_dir/index.html"
minify_html "$project_dir/404.html" "$site_dir/404.html"

mkdir -p "$site_dir/assets/css" "$site_dir/assets/js" "$site_dir/games"
for source_file in "$project_dir/assets/css/"*.css; do
  minify_css "$source_file" "$site_dir/assets/css/$(basename "$source_file")"
done
for source_file in "$project_dir/assets/js/"*.js; do
  minify_js "$source_file" "$site_dir/assets/js/$(basename "$source_file")"
done
cp "$project_dir/assets/icon.svg" "$site_dir/assets/icon.svg"

for source_file in "$project_dir/games/"*.html; do
  minify_html "$source_file" "$site_dir/games/$(basename "$source_file")"
done

if [ -e "$output_dir" ]; then
  mv -- "$output_dir" "$build_dir/previous"
fi
mv -- "$site_dir" "$output_dir"
