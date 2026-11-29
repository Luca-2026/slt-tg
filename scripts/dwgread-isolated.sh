#!/bin/sh
# Private Linux host wrapper. Requires LibreDWG at /usr/bin/dwgread and bubblewrap.
# Never place this executable or a configured decoder under the document root.
set -eu
[ "$#" -eq 5 ] && [ "$1" = -O ] && [ "$2" = JSON ] && [ "$3" = -o ] || exit 64
work=$(dirname -- "$5")
case "$work" in /tmp/slt-dwg-*) ;; *) exit 64 ;; esac
[ "$5" = "$work/input.dwg" ] && [ "$4" = "$work/decoded.json" ] || exit 64
[ ! -L "$work" ] && [ ! -L "$5" ] && [ -f "$5" ] || exit 64
[ -x /usr/bin/bwrap ] && [ -x /usr/bin/dwgread ] || exit 69
# CPU, virtual memory, output file size; bwrap closes network and other namespaces.
ulimit -t 20
ulimit -v 524288
ulimit -f 39062
set -- --unshare-all --die-with-parent --new-session --ro-bind /usr /usr
for dir in /lib /lib64; do [ ! -e "$dir" ] || set -- "$@" --ro-bind "$dir" "$dir"; done
[ ! -f /etc/ld.so.cache ] || set -- "$@" --ro-bind /etc/ld.so.cache /etc/ld.so.cache
exec /usr/bin/bwrap "$@" --proc /proc --dev /dev --tmpfs /tmp --bind "$work" "$work" --chdir "$work" --clearenv --setenv PATH /usr/bin:/bin --setenv LANG C /usr/bin/dwgread -O JSON -o "$work/decoded.json" "$work/input.dwg"
