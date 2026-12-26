# DiffStage

[简体中文](README.zh-CN.md)

Turn a Git diff into a captioned walkthrough for a pull request, release note or demo. Select the changes worth showing, change the pacing, and export a video or a self-contained replay. All rendering runs locally.

**[Download the source ZIP](https://github.com/qupengyu0808/diffstage/archive/refs/heads/main.zip)** and open `index.html` after extracting it. You can also open [index.html](index.html) on GitHub and choose **Download raw file**. The editor needs no server, accounts or package installation.

![The editor showing a retry fix with a three-scene storyboard](docs/preview.png)

## Try a patch

1. Open the editor and play the [example](examples/retry.diff). Scrub the timeline or click a scene to preview its changes.
2. Select **Import** and paste the output of `git diff --no-color -U2 HEAD~1 HEAD` from your own repository. You can also drop a UTF-8 patch or an exported JSON project onto the page.
3. Edit the title and scene captions. Reorder scenes with the arrows, hide unrelated changes with the eye button and choose a frame shape.
4. Choose **Export**. Save JSON before leaving if you plan to edit again. The editor keeps work in memory.

| Output | Contents |
| --- | --- |
| MP4 | Silent H.264 at 24 fps, up to 120 seconds. Requires an H.264 WebCodecs encoder. Try current desktop Chrome or Edge. |
| HTML | An offline player with seeking, pause and replay. Includes full text from enabled scenes, even when lines appear shortened. |
| PNG | The current preview frame at full resolution. |
| JSON | The editable project, including hidden scenes. Reopen it with Import. |

**Check the included code before sharing.** Hidden scenes stay out of replays and videos. The editor does not detect or redact secrets.

## Command line

With Node.js 22 or newer, turn a patch into a standalone HTML file without opening the editor. Run from the DiffStage source directory.

```sh
node bin/diffstage.mjs examples/retry.diff --title "Retry changes" > replay.html
git -C ../my-project diff --no-color -U2 --cached | node bin/diffstage.mjs > review.html
```

Use a UTF-8 shell for redirection. On Windows, PowerShell 7.4 or later preserves native program output. Invalid input exits with status 2. The CLI emits HTML. Use the browser editor for MP4 export.

## Scope

- Ordinary unified diffs and Git patches, including quoted UTF-8 paths, renames and binary change summaries. Combined merge diffs and binary payloads are unsupported.
- Up to 100,000 input lines, 4,194,304 UTF-16 code units and 120 scenes. For larger commits, pass file paths to Git or select a smaller range.
- Long hunks split into scenes of at most ten rows. Excess context may be removed. Long lines are shortened for display, with adjacent replacements focused on the first difference where possible.
- Output sizes are 1600 × 900, 1080 × 1080 and 900 × 1600. Fonts and encoding support depend on the device.

## Development

Edit `web/` or `lib/` and run `npm run build` to update the offline file. Run `npm run check` to verify the generated page and execute the tests. There are no third-party runtime dependencies.

[MIT license](LICENSE)
