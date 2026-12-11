#!/bin/sh
# Run before committing website changes: makes browsers load the newest CSS/JS.
v=$(date +%s)
sed -i -E "s#(assets/(css|js)/[A-Za-z0-9._-]+\.(css|js))(\?v=[0-9]+)?#\1?v=$v#g" *.html
echo "bumped to v=$v"
