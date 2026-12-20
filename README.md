# docs-editor-source

Corresponding source for the document editor image used by Memoris Clinical.

The image is a modified version of [ONLYOFFICE Docs](https://github.com/ONLYOFFICE/DocumentServer),
originally developed by Ascensio System SIA. It is licensed under the GNU AGPL v3 with additional
terms; see [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). This project is not affiliated with or
endorsed by Ascensio System SIA. The licence grants no trademark rights.

## What changes

The name, logos, About panel and desktop Word input handling are modified.
See [MODIFICATIONS.md](MODIFICATIONS.md). Server and converter are unchanged.

When both editors are present, Enter can acquire a paragraph lock asynchronously.
The SDK can reject the next typed character before that request completes.
The patch retries only rejected plain keyboard input from that editor after its
own lock is granted. The retry goes through normal document checks and undo.
It does not buffer paste, composition or shortcuts. It abandons the retry on
focus change, navigation, lock denial or timeout. It never sends or logs text.
Run `node --test tests/input.test.cjs` to check the guard.

## Build

```bash
docker build --build-arg SOURCE_URL=<this repository URL> --build-arg MODIFICATION_DATE=<YYYY-MM-DD> -t docs-editor .
```

The Dockerfile starts from the upstream image pinned by digest in [UPSTREAM.md](UPSTREAM.md), then
`branding/apply.py` applies each change as an exact match with an expected count. If upstream moved
the text, the build fails instead of shipping a partial change. `branding/check-notices.py` then fails
the build if a required licence file or notice is missing.

`editor/apply.py` patches two call sites in the pinned desktop Word SDK and
refreshes its gzip copy. Recheck both anchors and rerun the two-editor input
test on every upstream update. The first editor and a second instance must
share a test document. Press Enter and immediately type a unique line in each,
close both, and check the saved file contains both complete lines exactly once.

The upstream source for the pinned build is at the tags listed in [UPSTREAM.md](UPSTREAM.md).
