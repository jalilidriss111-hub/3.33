#!/bin/bash
# Vendors three@0.160 locally for offline/APK use and rewrites the importmap.
set -e; cd "$(dirname "$0")/.."; mkdir -p lib && npm pack three@0.160.0 --silent && tar xzf three-0.160.0.tgz -C lib && rm three-0.160.0.tgz
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js#./lib/package/build/three.module.js#;s#https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/#./lib/package/examples/jsm/#' index.html
