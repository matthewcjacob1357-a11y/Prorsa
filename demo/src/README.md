# PRORSA demo source

`Main.dc.html` is the source of the demo (the same file the Claude design canvas uses).
`build.py` turns it into the standalone page at `demo/index.html`, using `runtime.js` as a small renderer.

Rebuild from the repository root:

    python3 demo/src/build.py demo/src/Main.dc.html demo/index.html demo/src/runtime.js

URL options for the built page: `?tour=1` starts the guided tour, `?screen=ws|impact|docs|sites|pts` opens a screen.
All sponsor, study, site and patient data in the demo is fictional.
